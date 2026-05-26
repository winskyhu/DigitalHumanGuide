/**
 * 音频播放器 - 管理TTS音频播放
 * 支持播放、停止、打断、音量控制
 */

export class AudioPlayer {
    constructor() {
        this.audio = null;
        this.isPlaying = false;
        this.currentUrl = null;
        this.volume = 1.0;
        
        // 回调函数
        this.onEnded = null;
        this.onStart = null;
        this.onStop = null;
        this.onError = null;
        
        // 打断检测
        this.interruptDetector = null;
        this.interruptEnabled = true;
    }
    
    /**
     * 播放音频
     */
    play(url, options = {}) {
        // 停止当前播放
        if (this.isPlaying) {
            this.stop();
        }
        
        this.currentUrl = url;
        
        // 创建Audio对象
        this.audio = new Audio(url);
        this.audio.volume = options.volume || this.volume;
        
        // 设置事件监听
        this.audio.onended = () => {
            this.onPlaybackEnded();
        };
        
        this.audio.onerror = (e) => {
            this.onPlaybackError(e);
        };
        
        this.audio.oncanplaythrough = () => {
            // 开始播放
            this.audio.play()
                .then(() => {
                    this.isPlaying = true;
                    if (this.onStart) {
                        this.onStart({ url: url });
                    }
                    console.log(`开始播放音频: ${url}`);
                })
                .catch(err => {
                    console.error('播放失败:', err);
                    if (this.onError) {
                        this.onError(err);
                    }
                });
        };
        
        // 加载音频
        this.audio.load();
        
        return true;
    }
    
    /**
     * 停止播放
     */
    stop() {
        if (this.audio && this.isPlaying) {
            this.audio.pause();
            this.audio.currentTime = 0;
            this.isPlaying = false;
            
            if (this.onStop) {
                this.onStop({ url: this.currentUrl });
            }
            
            console.log('停止播放音频');
        }
        
        this.audio = null;
        this.currentUrl = null;
    }
    
    /**
     * 暂停播放
     */
    pause() {
        if (this.audio && this.isPlaying) {
            this.audio.pause();
            this.isPlaying = false;
            console.log('暂停播放音频');
        }
    }
    
    /**
     * 恢复播放
     */
    resume() {
        if (this.audio && !this.isPlaying) {
            this.audio.play()
                .then(() => {
                    this.isPlaying = true;
                    console.log('恢复播放音频');
                })
                .catch(err => {
                    console.error('恢复播放失败:', err);
                });
        }
    }
    
    /**
     * 设置音量
     */
    setVolume(volume) {
        this.volume = Math.max(0, Math.min(1, volume));
        if (this.audio) {
            this.audio.volume = this.volume;
        }
    }
    
    /**
     * 获取音量
     */
    getVolume() {
        return this.volume;
    }
    
    /**
     * 是否正在播放
     */
    isPlaying() {
        return this.isPlaying;
    }
    
    /**
     * 获取当前播放位置
     */
    getCurrentTime() {
        return this.audio ? this.audio.currentTime : 0;
    }
    
    /**
     * 获取音频总时长
     */
    getDuration() {
        return this.audio ? this.audio.duration : 0;
    }
    
    /**
     * 获取播放进度
     */
    getProgress() {
        if (!this.audio || !this.audio.duration) return 0;
        return this.audio.currentTime / this.audio.duration;
    }
    
    /**
     * 播放结束回调
     */
    onPlaybackEnded() {
        this.isPlaying = false;
        const url = this.currentUrl;
        
        this.audio = null;
        this.currentUrl = null;
        
        if (this.onEnded) {
            this.onEnded({ url: url });
        }
        
        console.log('音频播放结束');
    }
    
    /**
     * 播放错误回调
     */
    onPlaybackError(e) {
        this.isPlaying = false;
        
        console.error('音频播放错误:', e);
        
        if (this.onError) {
            this.onError({ error: e, url: this.currentUrl });
        }
    }
    
    /**
     * 设置打断检测器
     */
    setInterruptDetector(detector) {
        this.interruptDetector = detector;
        
        // 打断时停止播放
        if (detector) {
            detector.onInterrupt = () => {
                if (this.interruptEnabled && this.isPlaying) {
                    this.stop();
                }
            };
        }
    }
    
    /**
     * 启用/禁用打断
     */
    setInterruptEnabled(enabled) {
        this.interruptEnabled = enabled;
    }
    
    /**
     * 播放本地音频（用于测试）
     */
    playLocalTest() {
        // 使用Web Audio API生成测试音
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.value = 440; // A4音
        gainNode.gain.value = 0.3;
        
        oscillator.start();
        
        setTimeout(() => {
            oscillator.stop();
            audioContext.close();
            if (this.onEnded) {
                this.onEnded({ url: 'test' });
            }
        }, 1000);
        
        this.isPlaying = true;
        return true;
    }
}

export default AudioPlayer;