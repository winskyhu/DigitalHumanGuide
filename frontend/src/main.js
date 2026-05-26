/**
 * 展厅数字人讲解员 - 主入口文件（Phase 3更新）
 * 集成交互状态机、音频播放器、WebSocket客户端、触摸交互
 */

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { WalkController } from './walkController.js';
import { InteractionStateMachine, InteractionMode } from './interactionStateMachine.js';
import { AudioPlayer } from './audioPlayer.js';
import { WSClient } from './wsClient.js';
import { TouchInteractionHandler } from './touchInteraction.js';

// ==================== 配置 ====================
const CONFIG = {
    wsUrl: 'ws://127.0.0.1:5001',
    modelPath: 'assets/digital-human.glb',
    tourConfigUrl: 'config/tour_route.json',
    screen: {
        width: window.innerWidth,
        height: window.innerHeight
    }
};

// ==================== 全局实例 ====================
let digitalHumanScene = null;
let walkController = null;
let audioPlayer = null;
let wsClient = null;
let stateMachine = null;
let touchHandler = null;
let tourConfig = null;

// ==================== Three.js 场景 ====================
class DigitalHumanScene {
    constructor(canvas) {
        this.canvas = canvas;
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.model = null;
        this.mixer = null;
        this.animations = {};
        this.clock = new THREE.Clock();
        
        this.init();
    }
    
    init() {
        // 渲染器
        this.renderer = new THREE.WebGLRenderer({
            canvas: this.canvas,
            alpha: true,
            antialias: true,
            powerPreference: 'high-performance'
        });
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.setSize(CONFIG.screen.width, CONFIG.screen.height);
        this.renderer.outputColorSpace = THREE.SRGBColorSpace;
        
        // 相机
        this.camera = new THREE.PerspectiveCamera(
            35,
            CONFIG.screen.width / CONFIG.screen.height,
            0.1,
            100
        );
        this.camera.position.set(0, 1.2, 3);
        this.camera.lookAt(0, 0.8, 0);
        
        // 场景
        this.scene = new THREE.Scene();
        
        // 光照
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
        this.scene.add(ambientLight);
        
        const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
        dirLight.position.set(2, 3, 5);
        this.scene.add(dirLight);
        
        // 加载模型
        this.loadModel();
        
        // 窗口resize
        window.addEventListener('resize', () => this.onResize());
        
        // 开始渲染循环
        this.animate();
    }
    
    loadModel() {
        const loader = new GLTFLoader();
        
        loader.load(
            CONFIG.modelPath,
            (gltf) => {
                this.model = gltf.scene;
                this.animations = {};
                
                if (gltf.animations) {
                    this.mixer = new THREE.AnimationMixer(this.model);
                    gltf.animations.forEach(clip => {
                        this.animations[clip.name] = clip;
                    });
                }
                
                this.model.position.set(-4.5, -0.5, 0);
                this.model.scale.set(0.8, 0.8, 0.8);
                
                this.scene.add(this.model);
                this.playAnimation('idle', true);
                
                console.log('数字人模型加载成功');
                
                // 初始化走动控制器
                if (walkController) {
                    walkController.setAnimationMixer(this.mixer, this.animations);
                }
                
                this.updateHitbox();
            },
            undefined,
            (error) => {
                console.warn('模型加载失败，创建占位符:', error);
                this.createPlaceholder();
            }
        );
    }
    
    createPlaceholder() {
        const geometry = new THREE.CylinderGeometry(0.3, 0.3, 1.5, 16);
        const material = new THREE.MeshStandardMaterial({
            color: 0x4CAF50,
            transparent: true,
            opacity: 0.8
        });
        this.model = new THREE.Mesh(geometry, material);
        this.model.position.set(-4.5, -0.5 + 0.75, 0);
        this.scene.add(this.model);
        
        const headGeometry = new THREE.SphereGeometry(0.25, 16, 16);
        const head = new THREE.Mesh(headGeometry, material);
        head.position.y = 0.9;
        this.model.add(head);
        
        this.updateHitbox();
    }
    
    playAnimation(name, loop = false) {
        if (!this.mixer || !this.animations[name]) return;
        
        const clip = this.animations[name];
        const action = this.mixer.clipAction(clip);
        action.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, 1);
        action.clampWhenFinished = true;
        action.reset();
        action.fadeIn(0.3);
        action.play();
    }
    
    setModelPosition(x, y) {
        if (this.model) {
            this.model.position.x = x;
            this.model.position.y = y;
            this.updateHitbox();
        }
    }
    
    flipModel(direction) {
        if (this.model) {
            this.model.scale.x = direction === 'right' ? 0.8 : -0.8;
        }
    }
    
    updateHitbox() {
        if (!this.model) return;
        
        const hitbox = document.getElementById('avatar-hitbox');
        const screenPos = this.worldToScreen(this.model.position);
        
        hitbox.style.left = `${screenPos.x - 60}px`;
        hitbox.style.top = `${screenPos.y - 100}px`;
        hitbox.style.width = '120px';
        hitbox.style.height = '200px';
    }
    
    worldToScreen(worldPos) {
        const vector = worldPos.clone();
        vector.project(this.camera);
        
        return {
            x: (vector.x * 0.5 + 0.5) * CONFIG.screen.width,
            y: (-vector.y * 0.5 + 0.5) * CONFIG.screen.height
        };
    }
    
    onResize() {
        CONFIG.screen.width = window.innerWidth;
        CONFIG.screen.height = window.innerHeight;
        
        this.camera.aspect = CONFIG.screen.width / CONFIG.screen.height;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(CONFIG.screen.width, CONFIG.screen.height);
    }
    
    animate() {
        requestAnimationFrame(() => this.animate());
        
        const delta = this.clock.getDelta();
        
        if (this.mixer) {
            this.mixer.update(delta);
        }
        
        if (walkController) {
            walkController.update(delta);
            
            // 同步模型位置
            if (walkController.isWalking()) {
                const pos = walkController.getCurrentPosition();
                this.setModelPosition(pos.x, pos.y);
            }
        }
        
        this.renderer.render(this.scene, this.camera);
    }
}

// ==================== 初始化 ====================
async function init() {
    console.log('展厅数字人讲解员系统初始化...');
    
    // 1. 加载巡讲配置
    try {
        const response = await fetch(CONFIG.tourConfigUrl);
        tourConfig = await response.json();
        console.log('巡讲配置加载完成');
    } catch (e) {
        console.warn('巡讲配置加载失败，使用默认配置');
        tourConfig = { tour_route: [] };
    }
    
    // 2. 初始化Three.js场景
    const canvas = document.getElementById('digital-human-canvas');
    digitalHumanScene = new DigitalHumanScene(canvas);
    
    // 3. 初始化音频播放器
    audioPlayer = new AudioPlayer();
    audioPlayer.onEnded = () => {
        console.log('音频播放结束');
    };
    
    // 4. 初始化WebSocket客户端
    wsClient = new WSClient(CONFIG.wsUrl);
    wsClient.connect();
    
    // 5. 初始化走动控制器
    walkController = new WalkController(
        digitalHumanScene.scene,
        digitalHumanScene.camera,
        digitalHumanScene.renderer
    );
    
    // 6. 初始化交互状态机
    stateMachine = new InteractionStateMachine(wsClient, walkController, audioPlayer);
    
    // 状态机回调
    stateMachine.setOnModeChange((data) => {
        console.log(`模式切换: ${data.from} -> ${data.to}`);
        updateModeUI(data.to);
    });
    
    stateMachine.setOnInterrupt((data) => {
        console.log(`打断: ${data.interruptedMode} -> ${data.interrupterMode}`);
    });
    
    stateMachine.setOnTimeout((data) => {
        console.log('超时:', data);
    });
    
    // 7. 初始化触摸交互处理器
    touchHandler = new TouchInteractionHandler(stateMachine, wsClient, tourConfig);
    
    touchHandler.setOnAvatarClick(() => {
        console.log('用户点击数字人');
    });
    
    touchHandler.setOnRegionClick((data) => {
        console.log('用户点击区域:', data.regionId);
    });
    
    // 8. WebSocket消息处理
    wsClient.setOnMessage((msg) => {
        handleWSMessage(msg);
    });
    
    wsClient.setOnConnect(() => {
        console.log('WebSocket连接成功');
        updateConnectionUI(true);
        
        // 启动巡讲
        stateMachine.startTour();
    });
    
    wsClient.setOnDisconnect(() => {
        console.log('WebSocket断开');
        updateConnectionUI(false);
    });
    
    // 9. 初始化UI
    initUI();
    
    console.log('系统初始化完成');
}

// ==================== WebSocket消息处理 ====================
function handleWSMessage(msg) {
    console.log('收到消息:', msg.type);
    
    // 交给状态机处理
    if (stateMachine) {
        stateMachine.handleWSMessage(msg);
    }
    
    // 额外处理
    switch (msg.type) {
        case 'say':
            handleSayMessage(msg);
            break;
        
        case 'walk_to':
            handleWalkMessage(msg);
            break;
        
        case 'tour_status':
            handleTourStatus(msg);
            break;
        
        case 'station_arrived':
            handleStationArrived(msg);
            break;
    }
}

function handleSayMessage(msg) {
    // 显示讲解内容
    showStationCard(msg.text);
    
    // 播放音频
    if (msg.audio_url && audioPlayer) {
        audioPlayer.play(msg.audio_url);
    }
    
    // 播放讲解动画
    if (digitalHumanScene) {
        digitalHumanScene.playAnimation('talk', true);
    }
    
    console.log('播报:', msg.text);
}

function handleWalkMessage(msg) {
    if (walkController) {
        walkController.moveTo(msg.x, msg.y, msg.speed);
    }
    
    // 翻转模型朝向
    if (digitalHumanScene && msg.face_direction) {
        digitalHumanScene.flipModel(msg.face_direction);
    }
    
    stateMachine.startWalking({ id: msg.station_id }, null);
}

function handleTourStatus(msg) {
    updateStatusUI(msg);
}

function handleStationArrived(msg) {
    console.log('到达站点:', msg.station_id);
    
    // 更新站点卡片
    const station = tourConfig?.tour_route?.find(s => s.id === msg.station_id);
    if (station) {
        showStationCard(station.name);
    }
}

// ==================== UI函数 ====================
function initUI() {
    // 语音对话面板关闭按钮
    const voiceCloseBtn = document.getElementById('voice-close-btn');
    if (voiceCloseBtn) {
        voiceCloseBtn.addEventListener('click', () => {
            if (stateMachine) {
                stateMachine.exitChat();
            }
            document.getElementById('voice-panel').classList.remove('active');
        });
    }
    
    updateStatusUI({ current_station: '-', next_station: '-' });
}

function updateModeUI(mode) {
    const modeText = {
        'idle': '空闲',
        'tour': '巡讲中',
        'guide': '讲解中',
        'chat': '对话中',
        'walking': '走动中'
    };
    
    const statusMode = document.getElementById('status-mode');
    if (statusMode) {
        statusMode.textContent = modeText[mode] || mode;
    }
}

function updateStatusUI(status) {
    const statusStation = document.getElementById('status-station');
    const statusNext = document.getElementById('status-next');
    
    if (statusStation) {
        statusStation.textContent = status.current_station || '-';
    }
    
    if (statusNext) {
        statusNext.textContent = status.next_station || '-';
    }
}

function updateConnectionUI(connected) {
    const statusMode = document.getElementById('status-mode');
    if (statusMode) {
        if (!connected) {
            statusMode.textContent = '连接中...';
            statusMode.style.color = '#f44336';
        } else {
            statusMode.style.color = '#4CAF50';
        }
    }
}

function showStationCard(text) {
    const card = document.getElementById('station-card');
    const info = document.getElementById('station-info');
    
    if (card && info) {
        info.textContent = text.substring(0, 100) + (text.length > 100 ? '...' : '');
        card.classList.add('active');
    }
}

// ==================== 启动 ====================
init();