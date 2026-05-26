/**
 * 展厅数字人讲解员 - 主入口文件
 * Three.js 3D渲染 + WebSocket通信 + 交互控制
 */

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// ==================== 配置 ====================
const CONFIG = {
    wsUrl: 'ws://127.0.0.1:5001',
    modelPath: 'assets/digital-human.glb',
    walkSpeed: 200,
    screen: {
        width: window.innerWidth,
        height: window.innerHeight
    }
};

// ==================== 状态管理 ====================
const state = {
    mode: 'tour',  // tour | chat | guide
    currentStation: null,
    nextStation: null,
    isSpeaking: false,
    isWalking: false,
    wsConnected: false
};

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

        this.currentPosition = { x: -4.5, y: -0.5, z: 0 };
        this.targetPosition = null;
        this.isMoving = false;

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

        // 尝试加载模型，如果不存在则创建占位符
        loader.load(
            CONFIG.modelPath,
            (gltf) => {
                this.model = gltf.scene;
                this.animations = {};

                // 收集动画
                if (gltf.animations) {
                    this.mixer = new THREE.AnimationMixer(this.model);
                    gltf.animations.forEach(clip => {
                        this.animations[clip.name] = clip;
                    });
                }

                // 设置初始位置
                this.model.position.set(this.currentPosition.x, this.currentPosition.y, this.currentPosition.z);
                this.model.scale.set(0.8, 0.8, 0.8);

                this.scene.add(this.model);
                this.playAnimation('idle', true);

                console.log('数字人模型加载成功');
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
        // 创建简单的占位符模型
        const geometry = new THREE.CylinderGeometry(0.3, 0.3, 1.5, 16);
        const material = new THREE.MeshStandardMaterial({
            color: 0x4CAF50,
            transparent: true,
            opacity: 0.8
        });
        this.model = new THREE.Mesh(geometry, material);
        this.model.position.set(this.currentPosition.x, this.currentPosition.y + 0.75, this.currentPosition.z);
        this.scene.add(this.model);

        // 添加头部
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

    stopAnimation(name) {
        if (!this.mixer || !this.animations[name]) return;

        const action = this.mixer.clipAction(this.animations[name]);
        action.fadeOut(0.3);
    }

    walkTo(x, y, speed = CONFIG.walkSpeed) {
        this.targetPosition = { x, y, z: 0 };
        this.isMoving = true;

        // 计算移动方向
        const direction = x > this.currentPosition.x ? 'right' : 'left';

        // 翻转模型朝向
        if (this.model) {
            this.model.scale.x = direction === 'right' ? 0.8 : -0.8;
        }

        // 播放行走动画
        this.playAnimation('walk', true);

        console.log(`开始走动: 目标位置 (${x}, ${y})`);
    }

    updateMovement(delta) {
        if (!this.isMoving || !this.model || !this.targetPosition) return;

        const speed = CONFIG.walkSpeed * delta * 0.01;
        const dx = this.targetPosition.x - this.currentPosition.x;

        if (Math.abs(dx) < 0.1) {
            // 到达目标
            this.currentPosition.x = this.targetPosition.x;
            this.model.position.x = this.currentPosition.x;
            this.isMoving = false;
            this.targetPosition = null;

            // 停止行走动画，切换到idle
            this.playAnimation('idle', true);

            // 通知后端到达站点
            if (ws) {
                ws.send(JSON.stringify({
                    type: 'arrived_at_station',
                    station_id: state.currentStation,
                    timestamp: new Date().toISOString()
                }));
            }

            console.log('到达目标位置');
        } else {
            // 继续移动
            const moveX = Math.sign(dx) * speed;
            this.currentPosition.x += moveX;
            this.model.position.x = this.currentPosition.x;
        }

        this.updateHitbox();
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

    setExpression(expression) {
        // 设置表情（需要模型支持MorphTarget）
        console.log(`设置表情: ${expression}`);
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

        // 更新动画
        if (this.mixer) {
            this.mixer.update(delta);
        }

        // 更新移动
        this.updateMovement(delta);

        // 渲染
        this.renderer.render(this.scene, this.camera);
    }
}

// ==================== WebSocket 通信 ====================
let ws = null;

function connectWebSocket() {
    ws = new WebSocket(CONFIG.wsUrl);

    ws.onopen = () => {
        console.log('WebSocket连接成功');
        state.wsConnected = true;
        updateStatusUI();
    };

    ws.onmessage = (event) => {
        handleWSMessage(JSON.parse(event.data));
    };

    ws.onclose = () => {
        console.log('WebSocket连接关闭');
        state.wsConnected = false;
        updateStatusUI();

        // 5秒后重连
        setTimeout(connectWebSocket, 5000);
    };

    ws.onerror = (error) => {
        console.error('WebSocket错误:', error);
    };
}

function handleWSMessage(msg) {
    console.log('收到消息:', msg.type);

    switch (msg.type) {
        case 'say':
            // 语音播报
            handleSayMessage(msg);
            break;

        case 'walk_to':
            // 走动指令
            handleWalkMessage(msg);
            break;

        case 'animation':
            // 动画指令
            if (digitalHuman) {
                digitalHuman.playAnimation(msg.name, msg.loop);
            }
            break;

        case 'tour_status':
            // 巡讲状态更新
            handleTourStatus(msg);
            break;

        case 'enter_chat_mode':
            // 进入对话模式
            enterChatMode();
            break;

        case 'goto_station':
            // 前往站点
            gotoStation(msg.station_id);
            break;
    }
}

function handleSayMessage(msg) {
    state.isSpeaking = true;

    // 显示站点卡片
    if (state.currentStation) {
        showStationCard(msg.text);
    }

    // 播放讲解动画
    if (digitalHuman) {
        digitalHuman.playAnimation('talk', true);
        digitalHuman.setExpression(msg.expression || 'neutral');
    }

    // 播放音频（如果有）
    if (msg.audio_url) {
        playAudio(msg.audio_url);
    }

    console.log('播报:', msg.text);
}

function handleWalkMessage(msg) {
    if (digitalHuman) {
        digitalHuman.walkTo(msg.x, msg.y, msg.speed);
    }

    state.currentStation = msg.station_id;
    state.isWalking = true;
    updateStatusUI();
}

function handleTourStatus(msg) {
    state.currentStation = msg.current_station;
    state.nextStation = msg.next_station;
    state.mode = msg.status === 'guiding' ? 'guide' : 'tour';
    updateStatusUI();
}

function playAudio(url) {
    const audio = new Audio(url);
    audio.onended = () => {
        state.isSpeaking = false;
        if (digitalHuman) {
            digitalHuman.playAnimation('idle', true);
        }
    };
    audio.play();
}

// ==================== 交互控制 ====================
function enterChatMode() {
    state.mode = 'chat';
    updateStatusUI();

    // 显示语音对话面板
    document.getElementById('voice-panel').classList.add('active');
}

function exitChatMode() {
    state.mode = 'tour';
    updateStatusUI();

    // 隐藏语音对话面板
    document.getElementById('voice-panel').classList.remove('active');

    // 通知后端恢复巡讲
    if (ws) {
        ws.send(JSON.stringify({
            type: 'tour_control',
            action: 'resume'
        }));
    }
}

function gotoStation(stationId) {
    if (ws) {
        ws.send(JSON.stringify({
            type: 'tour_control',
            action: 'goto_station',
            target: stationId
        }));
    }
}

function showStationCard(text) {
    const card = document.getElementById('station-card');
    const title = document.getElementById('station-title');
    const info = document.getElementById('station-info');

    title.textContent = state.currentStation || '讲解中';
    info.textContent = text.substring(0, 100) + (text.length > 100 ? '...' : '');

    card.classList.add('active');
}

function hideStationCard() {
    document.getElementById('station-card').classList.remove('active');
}

function updateStatusUI() {
    document.getElementById('status-mode').textContent =
        state.mode === 'tour' ? '巡讲中' :
        state.mode === 'chat' ? '对话中' : '讲解中';

    document.getElementById('status-station').textContent =
        state.currentStation || '-';

    document.getElementById('status-next').textContent =
        state.nextStation || '-';
}

// ==================== UI 事件绑定 ====================
function initUI() {
    // 语音对话按钮
    document.getElementById('btn-voice').addEventListener('click', () => {
        if (state.mode === 'chat') {
            exitChatMode();
        } else {
            enterChatMode();
            // 通知后端暂停巡讲
            if (ws) {
                ws.send(JSON.stringify({
                    type: 'tour_control',
                    action: 'pause'
                }));
            }
        }
    });

    // 暂停巡讲按钮
    document.getElementById('btn-pause').addEventListener('click', () => {
        const btn = document.getElementById('btn-pause');
        if (btn.classList.contains('active')) {
            btn.classList.remove('active');
            btn.textContent = '暂停巡讲';
            if (ws) {
                ws.send(JSON.stringify({
                    type: 'tour_control',
                    action: 'resume'
                }));
            }
        } else {
            btn.classList.add('active');
            btn.textContent = '继续巡讲';
            if (ws) {
                ws.send(JSON.stringify({
                    type: 'tour_control',
                    action: 'pause'
                }));
            }
        }
    });

    // 下一站按钮
    document.getElementById('btn-next').addEventListener('click', () => {
        if (ws) {
            ws.send(JSON.stringify({
                type: 'tour_control',
                action: 'next_station'
            }));
        }
    });

    // 点击数字人
    document.getElementById('avatar-hitbox').addEventListener('click', () => {
        if (state.mode !== 'chat') {
            enterChatMode();
        }
    });

    // 关闭语音对话面板
    document.getElementById('voice-close-btn').addEventListener('click', exitChatMode);
}

// ==================== 初始化 ====================
let digitalHuman = null;

function init() {
    // 初始化Three.js场景
    const canvas = document.getElementById('digital-human-canvas');
    digitalHuman = new DigitalHumanScene(canvas);

    // 连接WebSocket
    connectWebSocket();

    // 初始化UI
    initUI();

    // 更新状态UI
    updateStatusUI();

    console.log('展厅数字人讲解员系统初始化完成');
}

// 启动
init();