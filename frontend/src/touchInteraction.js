/**
 * 触摸交互处理器 - 处理点击/触摸交互
 * 支持点击数字人、点击SCADA区域、点击按钮
 */

export class TouchInteractionHandler {
    constructor(stateMachine, wsClient, tourConfig) {
        this.stateMachine = stateMachine;
        this.wsClient = wsClient;
        this.tourConfig = tourConfig;
        
        // 区域配置
        this.regions = [];
        
        // 回调函数
        this.onAvatarClick = null;
        this.onRegionClick = null;
        this.onButtonClick = null;
        
        // 初始化
        this.init();
    }
    
    /**
     * 初始化
     */
    init() {
        // 加载巡讲配置中的区域信息
        this.loadRegions();
        
        // 绑定事件
        this.bindEvents();
    }
    
    /**
     * 加载区域配置
     */
    loadRegions() {
        // 从tourConfig获取区域信息
        if (this.tourConfig && this.tourConfig.tour_route) {
            this.regions = this.tourConfig.tour_route.map(station => ({
                id: station.id,
                name: station.name,
                scadaRegion: station.scada_region,
                contentKey: station.content_key
            }));
        }
        
        console.log(`加载${this.regions.length}个区域配置`);
    }
    
    /**
     * 绑定事件
     */
    bindEvents() {
        // 点击数字人热区
        const avatarHitbox = document.getElementById('avatar-hitbox');
        if (avatarHitbox) {
            avatarHitbox.addEventListener('click', (e) => {
                this.handleAvatarClick(e);
            });
            
            // 添加触摸支持
            avatarHitbox.addEventListener('touchstart', (e) => {
                e.preventDefault();
                this.handleAvatarClick(e);
            });
        }
        
        // 点击SCADA区域（需要在SCADA iframe加载后绑定）
        this.bindSCADARegions();
        
        // 点击交互按钮
        this.bindButtons();
    }
    
    /**
     * 绑定SCADA区域点击
     */
    bindSCADARegions() {
        // 监听SCADA iframe加载完成
        const scadaFrame = document.getElementById('scada-frame');
        if (scadaFrame) {
            scadaFrame.onload = () => {
                this.setupSCADARegionListeners(scadaFrame);
            };
        }
        
        // 同时绑定本地的SCADA演示页面区域
        const regions = document.querySelectorAll('.region');
        regions.forEach(region => {
            region.addEventListener('click', (e) => {
                const regionId = region.id;
                this.handleRegionClick(regionId, e);
            });
            
            region.style.cursor = 'pointer';
        });
    }
    
    /**
     * 设置SCADA iframe区域监听
     */
    setupSCADARegionListeners(iframe) {
        try {
            const iframeDoc = iframe.contentDocument || iframe.contentWindow.document;
            
            // 查找区域元素
            const regions = iframeDoc.querySelectorAll('.region, [data-region-id]');
            
            regions.forEach(region => {
                region.addEventListener('click', (e) => {
                    const regionId = region.getAttribute('data-region-id') || region.id;
                    this.handleRegionClick(regionId, e);
                });
            });
            
            console.log('SCADA iframe区域监听已设置');
        } catch (e) {
            console.warn('无法访问SCADA iframe:', e);
        }
    }
    
    /**
     * 绑定交互按钮
     */
    bindButtons() {
        // 语音对话按钮
        const btnVoice = document.getElementById('btn-voice');
        if (btnVoice) {
            btnVoice.addEventListener('click', () => {
                this.handleVoiceButtonClick();
            });
        }
        
        // 暂停巡讲按钮
        const btnPause = document.getElementById('btn-pause');
        if (btnPause) {
            btnPause.addEventListener('click', () => {
                this.handlePauseButtonClick();
            });
        }
        
        // 下一站按钮
        const btnNext = document.getElementById('btn-next');
        if (btnNext) {
            btnNext.addEventListener('click', () => {
                this.handleNextButtonClick();
            });
        }
        
        // 讲解目录按钮
        const btnMenu = document.getElementById('btn-menu');
        if (btnMenu) {
            btnMenu.addEventListener('click', () => {
                this.handleMenuButtonClick();
            });
        }
    }
    
    /**
     * 处理点击数字人
     */
    handleAvatarClick(e) {
        console.log('点击数字人');
        
        // 触发回调
        if (this.onAvatarClick) {
            this.onAvatarClick(e);
        }
        
        // 进入对话模式
        if (this.stateMachine) {
            this.stateMachine.enterChat();
        }
        
        // 通知后端
        if (this.wsClient) {
            this.wsClient.send({
                type: 'user_interaction',
                action: 'click_avatar'
            });
        }
    }
    
    /**
     * 处理点击SCADA区域
     */
    handleRegionClick(regionId, e) {
        console.log(`点击区域: ${regionId}`);
        
        // 查找对应的站点
        const region = this.regions.find(r => 
            r.id === regionId || 
            r.id.replace('station_', 'region-') === regionId ||
            `region-${r.id.replace('station_', '')}` === regionId
        );
        
        if (!region) {
            console.warn(`未找到区域对应的站点: ${regionId}`);
            return;
        }
        
        // 触发回调
        if (this.onRegionClick) {
            this.onRegionClick({ regionId, region, event: e });
        }
        
        // 获取站点信息
        const station = this.tourConfig?.tour_route?.find(s => s.id === region.id);
        
        if (station) {
            // 前往对应站点
            this.gotoStation(station);
        }
    }
    
    /**
     * 前往指定站点
     */
    gotoStation(station) {
        console.log(`前往站点: ${station.name}`);
        
        // 通知后端
        if (this.wsClient) {
            this.wsClient.send({
                type: 'tour_control',
                action: 'goto_station',
                target: station.id
            });
        }
        
        // 更新状态机
        if (this.stateMachine) {
            this.stateMachine.startWalking(station, null);
        }
        
        // 更新UI
        this.updateStationUI(station);
    }
    
    /**
     * 处理语音对话按钮点击
     */
    handleVoiceButtonClick() {
        const btn = document.getElementById('btn-voice');
        
        if (this.stateMachine && this.stateMachine.getCurrentMode() === 'chat') {
            // 退出对话模式
            this.stateMachine.exitChat();
            btn.classList.remove('active');
            btn.textContent = '语音对话';
        } else {
            // 进入对话模式
            if (this.stateMachine) {
                this.stateMachine.enterChat();
            }
            btn.classList.add('active');
            btn.textContent = '结束对话';
            
            // 显示语音面板
            const voicePanel = document.getElementById('voice-panel');
            if (voicePanel) {
                voicePanel.classList.add('active');
            }
        }
        
        if (this.onButtonClick) {
            this.onButtonClick({ button: 'voice', action: 'toggle' });
        }
    }
    
    /**
     * 处理暂停按钮点击
     */
    handlePauseButtonClick() {
        const btn = document.getElementById('btn-pause');
        
        if (btn.classList.contains('active')) {
            // 继续巡讲
            btn.classList.remove('active');
            btn.textContent = '暂停巡讲';
            
            if (this.stateMachine) {
                this.stateMachine.resumeTour();
            }
            
            if (this.wsClient) {
                this.wsClient.send({
                    type: 'tour_control',
                    action: 'resume'
                });
            }
        } else {
            // 暂停巡讲
            btn.classList.add('active');
            btn.textContent = '继续巡讲';
            
            if (this.stateMachine) {
                this.stateMachine.pauseTour();
            }
            
            if (this.wsClient) {
                this.wsClient.send({
                    type: 'tour_control',
                    action: 'pause'
                });
            }
        }
        
        if (this.onButtonClick) {
            this.onButtonClick({ button: 'pause', action: 'toggle' });
        }
    }
    
    /**
     * 处理下一站按钮点击
     */
    handleNextButtonClick() {
        console.log('前往下一站');
        
        if (this.wsClient) {
            this.wsClient.send({
                type: 'tour_control',
                action: 'next_station'
            });
        }
        
        if (this.onButtonClick) {
            this.onButtonClick({ button: 'next', action: 'click' });
        }
    }
    
    /**
     * 处理菜单按钮点击
     */
    handleMenuButtonClick() {
        // 显示站点选择菜单
        this.showStationMenu();
        
        if (this.onButtonClick) {
            this.onButtonClick({ button: 'menu', action: 'click' });
        }
    }
    
    /**
     * 显示站点选择菜单
     */
    showStationMenu() {
        // 创建菜单容器
        let menuContainer = document.getElementById('station-menu');
        
        if (!menuContainer) {
            menuContainer = document.createElement('div');
            menuContainer.id = 'station-menu';
            menuContainer.style.cssText = `
                position: fixed;
                right: 20px;
                bottom: 180px;
                background: rgba(0, 0, 0, 0.8);
                border-radius: 10px;
                padding: 15px;
                z-index: 10;
                min-width: 200px;
            `;
            document.body.appendChild(menuContainer);
        }
        
        // 填充站点列表
        menuContainer.innerHTML = `
            <div style="color: #4CAF50; font-weight: bold; margin-bottom: 10px;">选择讲解区域</div>
            ${this.regions.map(r => `
                <div class="station-menu-item" data-station-id="${r.id}" style="
                    padding: 10px;
                    color: white;
                    cursor: pointer;
                    border-radius: 5px;
                    margin-bottom: 5px;
                    background: rgba(255,255,255,0.1);
                ">
                    ${r.name}
                </div>
            `).join('')}
            <div class="station-menu-close" style="
                padding: 10px;
                color: #f44336;
                cursor: pointer;
                text-align: center;
                margin-top: 10px;
            ">关闭</div>
        `;
        
        // 绑定点击事件
        menuContainer.querySelectorAll('.station-menu-item').forEach(item => {
            item.addEventListener('click', () => {
                const stationId = item.getAttribute('data-station-id');
                const station = this.tourConfig?.tour_route?.find(s => s.id === stationId);
                if (station) {
                    this.gotoStation(station);
                }
                menuContainer.remove();
            });
            
            item.addEventListener('hover', () => {
                item.style.background = 'rgba(76,175,80,0.3)';
            });
        });
        
        menuContainer.querySelector('.station-menu-close').addEventListener('click', () => {
            menuContainer.remove();
        });
    }
    
    /**
     * 更新站点UI
     */
    updateStationUI(station) {
        // 更新状态面板
        const statusStation = document.getElementById('status-station');
        if (statusStation) {
            statusStation.textContent = station.name;
        }
        
        // 显示站点卡片
        const stationCard = document.getElementById('station-card');
        if (stationCard) {
            stationCard.classList.add('active');
            document.getElementById('station-title').textContent = station.name;
        }
    }
    
    /**
     * 设置回调函数
     */
    setOnAvatarClick(callback) {
        this.onAvatarClick = callback;
    }
    
    setOnRegionClick(callback) {
        this.onRegionClick = callback;
    }
    
    setOnButtonClick(callback) {
        this.onButtonClick = callback;
    }
    
    /**
     * 更新巡讲配置
     */
    updateTourConfig(config) {
        this.tourConfig = config;
        this.loadRegions();
    }
}

export default TouchInteractionHandler;