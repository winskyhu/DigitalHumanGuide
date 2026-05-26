/**
 * WebSocket客户端 - 与FAY后端实时通信
 * 支持连接、断线重连、消息收发
 */

export class WSClient {
    constructor(url) {
        this.url = url;
        this.ws = null;
        this.isConnected = false;
        this.reconnectAttempts = 0;
        this.maxReconnectAttempts = 5;
        this.reconnectDelay = 5000;
        
        // 回调函数
        this.onMessage = null;
        this.onConnect = null;
        this.onDisconnect = null;
        this.onError = null;
        
        // 消息队列（连接断开时缓存）
        this.messageQueue = [];
        
        // 心跳检测
        this.heartbeatInterval = null;
        this.heartbeatTimeout = 30000;
    }
    
    /**
     * 连接WebSocket
     */
    connect() {
        if (this.ws && this.isConnected) {
            console.warn('WebSocket已连接');
            return;
        }
        
        console.log(`连接WebSocket: ${this.url}`);
        
        try {
            this.ws = new WebSocket(this.url);
            
            this.ws.onopen = () => {
                this.onWSOpen();
            };
            
            this.ws.onmessage = (event) => {
                this.onWSMessage(event);
            };
            
            this.ws.onclose = (event) => {
                this.onWSClose(event);
            };
            
            this.ws.onerror = (error) => {
                this.onWSError(error);
            };
        } catch (e) {
            console.error('WebSocket连接失败:', e);
            this.scheduleReconnect();
        }
    }
    
    /**
     * 断开连接
     */
    disconnect() {
        if (this.ws) {
            this.ws.close();
            this.ws = null;
        }
        
        this.isConnected = false;
        this.stopHeartbeat();
        
        console.log('WebSocket已断开');
    }
    
    /**
     * 发送消息
     */
    send(message) {
        // 如果未连接，加入队列
        if (!this.isConnected) {
            console.warn('WebSocket未连接，消息加入队列');
            this.messageQueue.push(message);
            return false;
        }
        
        // 发送消息
        try {
            const data = typeof message === 'string' ? message : JSON.stringify(message);
            this.ws.send(data);
            console.log('发送消息:', message.type || 'unknown');
            return true;
        } catch (e) {
            console.error('发送消息失败:', e);
            return false;
        }
    }
    
    /**
     * 发送队列中的消息
     */
    sendQueuedMessages() {
        while (this.messageQueue.length > 0) {
            const message = this.messageQueue.shift();
            this.send(message);
        }
    }
    
    /**
     * WebSocket打开回调
     */
    onWSOpen() {
        this.isConnected = true;
        this.reconnectAttempts = 0;
        
        console.log('WebSocket连接成功');
        
        // 发送队列中的消息
        this.sendQueuedMessages();
        
        // 启动心跳
        this.startHeartbeat();
        
        // 触发回调
        if (this.onConnect) {
            this.onConnect({ url: this.url });
        }
        
        // 发送初始化消息
        this.send({
            type: 'client_init',
            client_type: 'digital_human_display',
            version: '1.0.0'
        });
    }
    
    /**
     * WebSocket消息回调
     */
    onWSMessage(event) {
        try {
            const message = JSON.parse(event.data);
            console.log('收到消息:', message.type);
            
            // 触发回调
            if (this.onMessage) {
                this.onMessage(message);
            }
        } catch (e) {
            console.error('解析消息失败:', e);
        }
    }
    
    /**
     * WebSocket关闭回调
     */
    onWSClose(event) {
        this.isConnected = false;
        this.stopHeartbeat();
        
        console.log(`WebSocket关闭: code=${event.code}, reason=${event.reason}`);
        
        // 触发回调
        if (this.onDisconnect) {
            this.onDisconnect({ code: event.code, reason: event.reason });
        }
        
        // 自动重连
        if (event.code !== 1000) { // 非正常关闭
            this.scheduleReconnect();
        }
    }
    
    /**
     * WebSocket错误回调
     */
    onWSError(error) {
        console.error('WebSocket错误:', error);
        
        if (this.onError) {
            this.onError(error);
        }
    }
    
    /**
     * 计划重连
     */
    scheduleReconnect() {
        if (this.reconnectAttempts >= this.maxReconnectAttempts) {
            console.error('达到最大重连次数，停止重连');
            return;
        }
        
        this.reconnectAttempts++;
        const delay = this.reconnectDelay * this.reconnectAttempts;
        
        console.log(`计划重连 (${this.reconnectAttempts}/${this.maxReconnectAttempts})，延迟 ${delay}ms`);
        
        setTimeout(() => {
            this.connect();
        }, delay);
    }
    
    /**
     * 启动心跳
     */
    startHeartbeat() {
        this.stopHeartbeat();
        
        this.heartbeatInterval = setInterval(() => {
            if (this.isConnected) {
                this.send({ type: 'heartbeat', timestamp: Date.now() });
            }
        }, this.heartbeatTimeout);
    }
    
    /**
     * 停止心跳
     */
    stopHeartbeat() {
        if (this.heartbeatInterval) {
            clearInterval(this.heartbeatInterval);
            this.heartbeatInterval = null;
        }
    }
    
    /**
     * 获取连接状态
     */
    getStatus() {
        return {
            isConnected: this.isConnected,
            url: this.url,
            reconnectAttempts: this.reconnectAttempts,
            queuedMessages: this.messageQueue.length
        };
    }
    
    /**
     * 设置回调函数
     */
    setOnMessage(callback) {
        this.onMessage = callback;
    }
    
    setOnConnect(callback) {
        this.onConnect = callback;
    }
    
    setOnDisconnect(callback) {
        this.onDisconnect = callback;
    }
    
    setOnError(callback) {
        this.onError = callback;
    }
}

export default WSClient;