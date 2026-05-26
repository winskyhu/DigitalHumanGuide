/**
 * 走动控制器 - 管理数字人在屏幕上的移动
 * 支持平滑移动、转向、边界检测
 */

import * as THREE from 'three';

export class WalkController {
    constructor(scene, camera, renderer) {
        this.scene = scene;
        this.camera = camera;
        this.renderer = renderer;
        
        // 屏幕配置
        this.screenConfig = {
            width: window.innerWidth,
            height: window.innerHeight,
            walkAreaYMin: 0.75,  // 屏幕底部75%开始
            walkAreaYMax: 0.95   // 屏幕底部95%结束
        };
        
        // 移动状态
        this.isMoving = false;
        this.currentPosition = new THREE.Vector3(-4.5, -0.5, 0);
        this.targetPosition = null;
        this.moveSpeed = 2.0;  // 移动速度
        this.moveProgress = 0; // 移动进度 0-1
        
        // 动画混合
        this.mixer = null;
        this.animations = {};
        this.currentAction = null;
        
        // 回调函数
        this.onArriveCallback = null;
        this.onMoveStartCallback = null;
        
        // 初始化
        this.init();
    }
    
    init() {
        // 监听窗口大小变化
        window.addEventListener('resize', () => this.onResize());
    }
    
    /**
     * 设置动画混合器
     */
    setAnimationMixer(mixer, animations) {
        this.mixer = mixer;
        this.animations = animations;
    }
    
    /**
     * 屏幕像素坐标转换为3D世界坐标
     */
    screenToWorld(screenX, screenY) {
        // 将屏幕坐标归一化到 -1 到 1
        const ndcX = (screenX / this.screenConfig.width) * 2 - 1;
        const ndcY = -(screenY / this.screenConfig.height) * 2 + 1;
        
        // 创建射线
        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);
        
        // 与地面平面 (y = -0.5) 求交
        const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.5);
        const target = new THREE.Vector3();
        raycaster.ray.intersectPlane(plane, target);
        
        return target;
    }
    
    /**
     * 3D世界坐标转换为屏幕像素坐标
     */
    worldToScreen(worldPos) {
        const vector = worldPos.clone();
        vector.project(this.camera);
        
        return {
            x: (vector.x * 0.5 + 0.5) * this.screenConfig.width,
            y: (-vector.y * 0.5 + 0.5) * this.screenConfig.height
        };
    }
    
    /**
     * 检查目标位置是否在有效区域内
     */
    isValidPosition(worldPos) {
        const screenPos = this.worldToScreen(worldPos);
        
        // 检查是否在屏幕范围内
        if (screenPos.x < 0 || screenPos.x > this.screenConfig.width) {
            return false;
        }
        
        // 检查是否在走动区域内（屏幕底部）
        const yRatio = screenPos.y / this.screenConfig.height;
        if (yRatio < this.screenConfig.walkAreaYMin || 
            yRatio > this.screenConfig.walkAreaYMax) {
            return false;
        }
        
        return true;
    }
    
    /**
     * 限制位置在有效区域内
     */
    clampPosition(worldPos) {
        const screenPos = this.worldToScreen(worldPos);
        
        // 限制X在屏幕内
        screenPos.x = Math.max(50, Math.min(this.screenConfig.width - 50, screenPos.x));
        
        // 限制Y在走动区域内
        const minY = this.screenConfig.walkAreaYMin * this.screenConfig.height;
        const maxY = this.screenConfig.walkAreaYMax * this.screenConfig.height;
        screenPos.y = Math.max(minY, Math.min(maxY, screenPos.y));
        
        return this.screenToWorld(screenPos.x, screenPos.y);
    }
    
    /**
     * 开始移动到目标位置
     * @param {number} screenX - 目标屏幕X坐标（像素）
     * @param {number} screenY - 目标屏幕Y坐标（像素）
     * @param {Object} options - 配置选项
     */
    moveTo(screenX, screenY, options = {}) {
        if (this.isMoving) {
            console.warn('正在移动中，忽略新指令');
            return false;
        }
        
        // 转换为目标世界坐标
        let targetWorld = this.screenToWorld(screenX, screenY);
        
        // 检查并限制在有效区域内
        if (!this.isValidPosition(targetWorld)) {
            targetWorld = this.clampPosition(targetWorld);
            console.log('目标位置已限制在有效区域内');
        }
        
        this.targetPosition = targetWorld;
        this.moveProgress = 0;
        this.isMoving = true;
        
        // 计算移动方向
        const direction = targetWorld.x > this.currentPosition.x ? 'right' : 'left';
        
        // 播放行走动画
        this.playAnimation('walk', true);
        
        // 触发移动开始回调
        if (this.onMoveStartCallback) {
            this.onMoveStartCallback({
                from: this.currentPosition.clone(),
                to: targetWorld.clone(),
                direction: direction
            });
        }
        
        console.log(`开始移动: 屏幕(${screenX}, ${screenY}) -> 世界(${targetWorld.x.toFixed(2)}, ${targetWorld.y.toFixed(2)})`);
        return true;
    }
    
    /**
     * 移动到指定站点
     */
    moveToStation(station, onArrive) {
        this.onArriveCallback = onArrive;
        return this.moveTo(station.x, station.y, {
            faceDirection: station.face_direction
        });
    }
    
    /**
     * 更新移动（每帧调用）
     */
    update(delta) {
        if (!this.isMoving || !this.targetPosition) {
            return;
        }
        
        // 更新移动进度
        const distance = this.currentPosition.distanceTo(this.targetPosition);
        const moveStep = this.moveSpeed * delta;
        
        if (distance < 0.1 || this.moveProgress >= 1) {
            // 到达目标
            this.arrive();
        } else {
            // 继续移动
            this.moveProgress += moveStep / distance;
            this.moveProgress = Math.min(this.moveProgress, 1);
            
            // 使用平滑插值
            const t = this.easeInOutCubic(this.moveProgress);
            this.currentPosition.lerp(this.targetPosition, t);
        }
    }
    
    /**
     * 平滑缓动函数
     */
    easeInOutCubic(t) {
        return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }
    
    /**
     * 到达目标
     */
    arrive() {
        this.isMoving = false;
        this.currentPosition.copy(this.targetPosition);
        this.moveProgress = 1;
        
        // 播放待机动画
        this.playAnimation('idle', true);
        
        console.log('到达目标位置');
        
        // 触发到达回调
        if (this.onArriveCallback) {
            this.onArriveCallback({
                position: this.currentPosition.clone()
            });
            this.onArriveCallback = null;
        }
    }
    
    /**
     * 停止移动
     */
    stop() {
        if (this.isMoving) {
            this.isMoving = false;
            this.playAnimation('idle', true);
            console.log('移动已停止');
        }
    }
    
    /**
     * 播放动画
     */
    playAnimation(name, loop = false) {
        if (!this.mixer || !this.animations[name]) {
            return;
        }
        
        const clip = this.animations[name];
        const action = this.mixer.clipAction(clip);
        
        // 停止当前动画
        if (this.currentAction && this.currentAction !== action) {
            this.currentAction.fadeOut(0.3);
        }
        
        // 播放新动画
        action.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, 1);
        action.clampWhenFinished = true;
        action.reset();
        action.fadeIn(0.3);
        action.play();
        
        this.currentAction = action;
    }
    
    /**
     * 获取当前位置
     */
    getCurrentPosition() {
        return this.currentPosition.clone();
    }
    
    /**
     * 获取当前屏幕位置
     */
    getCurrentScreenPosition() {
        return this.worldToScreen(this.currentPosition);
    }
    
    /**
     * 是否在移动中
     */
    isWalking() {
        return this.isMoving;
    }
    
    /**
     * 设置移动速度
     */
    setSpeed(speed) {
        this.moveSpeed = speed;
    }
    
    /**
     * 设置移动开始回调
     */
    setOnMoveStart(callback) {
        this.onMoveStartCallback = callback;
    }
    
    /**
     * 设置到达回调
     */
    setOnArrive(callback) {
        this.onArriveCallback = callback;
    }
    
    /**
     * 窗口大小变化处理
     */
    onResize() {
        this.screenConfig.width = window.innerWidth;
        this.screenConfig.height = window.innerHeight;
    }
    
    /**
     * 获取移动状态信息
     */
    getStatus() {
        return {
            isMoving: this.isMoving,
            currentPosition: this.currentPosition.clone(),
            targetPosition: this.targetPosition ? this.targetPosition.clone() : null,
            progress: this.moveProgress,
            screenPosition: this.getCurrentScreenPosition()
        };
    }
}

export default WalkController;