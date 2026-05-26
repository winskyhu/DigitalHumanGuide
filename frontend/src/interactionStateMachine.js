/**
 * 交互状态机 - 管理数字人的三种交互模式
 * tour（巡讲） | guide（讲解） | chat（对话）
 * 支持模式切换、打断处理、状态恢复
 */

// 状态定义
const InteractionMode = {
    IDLE: 'idle',      // 空闲（启动前）
    TOUR: 'tour',      // 自动巡讲
    GUIDE: 'guide',    // 定点讲解
    CHAT: 'chat',      // 语音对话
    WALKING: 'walking' // 走动中
};

// 状态优先级（高优先级可打断低优先级）
const ModePriority = {
    'idle': 0,
    'tour': 1,
    'guide': 2,
    'walking': 3,
    'chat': 4
};

export class InteractionStateMachine {
    constructor(wsClient, walkController, audioPlayer) {
        this.wsClient = wsClient;
        this.walkController = walkController;
        this.audioPlayer = audioPlayer;
        
        // 当前状态
        this.currentMode = InteractionMode.IDLE;
        this.previousMode = null;
        this.modeStartTime = 0;
        
        // 状态数据
        this.stateData = {
            tour: {
                currentStation: null,
                nextStation: null,
                isPaused: false
            },
            guide: {
                contentKey: null,
                stationId: null,
                progress: 0,
                savedContext: null
            },
            chat: {
                sessionId: null,
                lastInput: null,
                isSpeaking: false
            },
            walking: {
                targetStation: null,
                fromPosition: null
            }
        };
        
        // 配置
        this.config = {
            chatTimeout: 30000,      // 对话超时30秒
            guideCompleteDelay: 3000, // 讲解完成后延迟
            interruptThreshold: 0.3,  // 打断音量阈值
            resumeAfterChat: true     // 对话结束后恢复巡讲
        };
        
        // 回调函数
        this.onModeChange = null;
        this.onInterrupt = null;
        this.onTimeout = null;
        
        // 定时器
        this.timeoutTimer = null;
        
        // 初始化
        this.init();
    }
    
    init() {
        // 监听WebSocket消息
        if (this.wsClient) {
            this.wsClient.onMessage = (msg) => this.handleWSMessage(msg);
        }
        
        // 监听音频播放结束
        if (this.audioPlayer) {
            this.audioPlayer.onEnded = () => this.onAudioEnded();
        }
        
        // 监听走动完成
        if (this.walkController) {
            this.walkController.setOnArrive((data) => this.onWalkArrive(data));
        }
    }
    
    /**
     * 获取当前模式
     */
    getCurrentMode() {
        return this.currentMode;
    }
    
    /**
     * 获取状态数据
     */
    getStateData() {
        return this.stateData[this.currentMode];
    }
    
    /**
     * 切换模式
     */
    switchMode(newMode, data = null) {
        // 检查优先级
        if (ModePriority[newMode] < ModePriority[this.currentMode]) {
            console.warn(`无法切换到低优先级模式: ${newMode} < ${this.currentMode}`);
            return false;
        }
        
        // 保存当前状态（用于恢复）
        this.saveCurrentState();
        
        // 执行打断（如果需要）
        if (ModePriority[newMode] > ModePriority[this.currentMode]) {
            this.interruptCurrentMode(newMode);
        }
        
        // 切换模式
        this.previousMode = this.currentMode;
        this.currentMode = newMode;
        this.modeStartTime = Date.now();
        
        // 更新状态数据
        if (data) {
            this.stateData[newMode] = { ...this.stateData[newMode], ...data };
        }
        
        // 触发回调
        if (this.onModeChange) {
            this.onModeChange({
                from: this.previousMode,
                to: newMode,
                data: this.stateData[newMode]
            });
        }
        
        // 启动超时检测（对话模式）
        if (newMode === InteractionMode.CHAT) {
            this.startTimeoutTimer();
        } else {
            this.stopTimeoutTimer();
        }
        
        console.log(`模式切换: ${this.previousMode} -> ${newMode}`);
        return true;
    }
    
    /**
     * 保存当前状态
     */
    saveCurrentState() {
        // 讲解模式下保存进度
        if (this.currentMode === InteractionMode.GUIDE) {
            this.stateData.guide.savedContext = {
                contentKey: this.stateData.guide.contentKey,
                stationId: this.stateData.guide.stationId,
                progress: this.stateData.guide.progress,
                timestamp: Date.now()
            };
        }
        
        // 巡讲模式下保存站点信息
        if (this.currentMode === InteractionMode.TOUR) {
            // 站点信息已保存在stateData中
        }
    }
    
    /**
     * 打断当前模式
     */
    interruptCurrentMode(interrupterMode) {
        console.log(`打断当前模式: ${this.currentMode} (被 ${interrupterMode} 打断)`);
        
        // 停止音频播放
        if (this.audioPlayer && this.audioPlayer.isPlaying()) {
            this.audioPlayer.stop();
        }
        
        // 停止走动
        if (this.walkController && this.walkController.isWalking()) {
            this.walkController.stop();
        }
        
        // 通知后端
        if (this.wsClient) {
            this.wsClient.send({
                type: 'interrupt',
                reason: `mode_switch_to_${interrupterMode}`,
                savedContext: this.stateData[this.currentMode]
            });
        }
        
        // 触发打断回调
        if (this.onInterrupt) {
            this.onInterrupt({
                interruptedMode: this.currentMode,
                interrupterMode: interrupterMode
            });
        }
    }
    
    /**
     * 恢复之前的模式
     */
    resumePreviousMode() {
        if (!this.previousMode) {
            console.warn('没有可恢复的模式');
            return false;
        }
        
        // 检查是否应该恢复巡讲
        if (this.previousMode === InteractionMode.TOUR && 
            this.stateData.tour.isPaused) {
            return this.resumeTour();
        }
        
        // 检查是否应该恢复讲解
        if (this.previousMode === InteractionMode.GUIDE &&
            this.stateData.guide.savedContext) {
            return this.resumeGuide();
        }
        
        return this.switchMode(this.previousMode);
    }
    
    /**
     * 恢复巡讲
     */
    resumeTour() {
        this.stateData.tour.isPaused = false;
        
        // 通知后端恢复巡讲
        if (this.wsClient) {
            this.wsClient.send({
                type: 'tour_control',
                action: 'resume'
            });
        }
        
        return this.switchMode(InteractionMode.TOUR);
    }
    
    /**
     * 恢复讲解
     */
    resumeGuide() {
        const saved = this.stateData.guide.savedContext;
        if (!saved) return false;
        
        // 检查保存时间是否过期
        const elapsed = Date.now() - saved.timestamp;
        if (elapsed > 60000) { // 1分钟过期
            console.log('讲解上下文已过期，恢复巡讲');
            return this.switchMode(InteractionMode.TOUR);
        }
        
        return this.switchMode(InteractionMode.GUIDE, {
            contentKey: saved.contentKey,
            stationId: saved.stationId,
            progress: saved.progress
        });
    }
    
    /**
     * 启动巡讲模式
     */
    startTour() {
        this.switchMode(InteractionMode.TOUR, {
            isPaused: false
        });
        
        // 通知后端启动巡讲
        if (this.wsClient) {
            this.wsClient.send({
                type: 'tour_control',
                action: 'start'
            });
        }
    }
    
    /**
     * 暂停巡讲
     */
    pauseTour() {
        this.stateData.tour.isPaused = true;
        
        // 通知后端暂停
        if (this.wsClient) {
            this.wsClient.send({
                type: 'tour_control',
                action: 'pause'
            });
        }
    }
    
    /**
     * 进入对话模式
     */
    enterChat(sessionId = null) {
        // 打断当前模式
        if (this.currentMode !== InteractionMode.IDLE) {
            this.interruptCurrentMode(InteractionMode.CHAT);
        }
        
        this.switchMode(InteractionMode.CHAT, {
            sessionId: sessionId,
            isSpeaking: false
        });
        
        console.log('进入语音对话模式');
    }
    
    /**
     * 退出对话模式
     */
    exitChat() {
        this.stopTimeoutTimer();
        
        // 清理会话
        this.stateData.chat = {
            sessionId: null,
            lastInput: null,
            isSpeaking: false
        };
        
        // 恢复之前的模式
        if (this.config.resumeAfterChat && this.previousMode) {
            this.resumePreviousMode();
        } else {
            this.switchMode(InteractionMode.TOUR);
        }
        
        console.log('退出语音对话模式');
    }
    
    /**
     * 开始讲解
     */
    startGuide(contentKey, stationId) {
        this.switchMode(InteractionMode.GUIDE, {
            contentKey: contentKey,
            stationId: stationId,
            progress: 0
        });
    }
    
    /**
     * 讲解完成
     */
    guideComplete() {
        // 延迟后恢复巡讲或前往下一站
        setTimeout(() => {
            if (this.currentMode === InteractionMode.GUIDE) {
                // 自动前往下一站
                if (this.wsClient) {
                    this.wsClient.send({
                        type: 'tour_control',
                        action: 'next_station'
                    });
                }
                
                this.switchMode(InteractionMode.TOUR);
            }
        }, this.config.guideCompleteDelay);
    }
    
    /**
     * 开始走动
     */
    startWalking(targetStation, fromPosition) {
        this.switchMode(InteractionMode.WALKING, {
            targetStation: targetStation,
            fromPosition: fromPosition
        });
    }
    
    /**
     * 走动完成回调
     */
    onWalkArrive(data) {
        if (this.currentMode === InteractionMode.WALKING) {
            // 到达站点，切换到讲解模式
            const station = this.stateData.walking.targetStation;
            if (station) {
                this.startGuide(station.contentKey, station.id);
            } else {
                this.switchMode(InteractionMode.TOUR);
            }
        }
    }
    
    /**
     * 音频播放结束回调
     */
    onAudioEnded() {
        if (this.currentMode === InteractionMode.CHAT) {
            this.stateData.chat.isSpeaking = false;
            // 重置超时计时器
            this.startTimeoutTimer();
        }
        
        if (this.currentMode === InteractionMode.GUIDE) {
            this.guideComplete();
        }
    }
    
    /**
     * 处理WebSocket消息
     */
    handleWSMessage(msg) {
        switch (msg.type) {
            case 'say':
                this.handleSayMessage(msg);
                break;
            
            case 'walk_to':
                this.handleWalkMessage(msg);
                break;
            
            case 'tour_status':
                this.handleTourStatus(msg);
                break;
            
            case 'enter_chat_mode':
                this.enterChat();
                break;
            
            case 'exit_chat_mode':
                this.exitChat();
                break;
            
            case 'interrupt':
                this.handleInterruptMessage(msg);
                break;
        }
    }
    
    handleSayMessage(msg) {
        // 播放音频
        if (msg.audio_url && this.audioPlayer) {
            this.audioPlayer.play(msg.audio_url);
            
            if (this.currentMode === InteractionMode.CHAT) {
                this.stateData.chat.isSpeaking = true;
                this.stopTimeoutTimer(); // 播报时暂停超时检测
            }
        }
    }
    
    handleWalkMessage(msg) {
        this.startWalking(msg.station_id, this.walkController?.getCurrentPosition());
        
        if (this.walkController) {
            this.walkController.moveTo(msg.x, msg.y, msg.speed);
        }
    }
    
    handleTourStatus(msg) {
        this.stateData.tour.currentStation = msg.current_station;
        this.stateData.tour.nextStation = msg.next_station;
        
        if (msg.status === 'paused') {
            this.stateData.tour.isPaused = true;
        }
    }
    
    handleInterruptMessage(msg) {
        // 后端通知打断
        if (msg.reason === 'user_speaking') {
            this.interruptCurrentMode(InteractionMode.CHAT);
        }
    }
    
    /**
     * 启动超时计时器
     */
    startTimeoutTimer() {
        this.stopTimeoutTimer();
        
        this.timeoutTimer = setTimeout(() => {
            if (this.currentMode === InteractionMode.CHAT &&
                !this.stateData.chat.isSpeaking) {
                console.log('对话超时，自动退出');
                
                if (this.onTimeout) {
                    this.onTimeout({ mode: 'chat' });
                }
                
                this.exitChat();
            }
        }, this.config.chatTimeout);
    }
    
    /**
     * 停止超时计时器
     */
    stopTimeoutTimer() {
        if (this.timeoutTimer) {
            clearTimeout(this.timeoutTimer);
            this.timeoutTimer = null;
        }
    }
    
    /**
     * 用户输入（重置超时）
     */
    onUserInput(inputType) {
        if (this.currentMode === InteractionMode.CHAT) {
            this.stateData.chat.lastInput = {
                type: inputType,
                timestamp: Date.now()
            };
            
            // 重置超时计时器
            this.startTimeoutTimer();
        }
    }
    
    /**
     * 获取完整状态信息
     */
    getFullStatus() {
        return {
            currentMode: this.currentMode,
            previousMode: this.previousMode,
            modeStartTime: this.modeStartTime,
            stateData: this.stateData,
            modeDuration: Date.now() - this.modeStartTime
        };
    }
    
    /**
     * 设置配置
     */
    setConfig(config) {
        this.config = { ...this.config, ...config };
    }
    
    /**
     * 设置回调
     */
    setOnModeChange(callback) {
        this.onModeChange = callback;
    }
    
    setOnInterrupt(callback) {
        this.onInterrupt = callback;
    }
    
    setOnTimeout(callback) {
        this.onTimeout = callback;
    }
}

export default InteractionStateMachine;