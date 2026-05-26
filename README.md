# 数字人讲解员系统

基于FAY开源项目开发的展厅数字人讲解员系统，支持在10米大屏上走动讲解、语音对话、SCADA数据联动等功能。

## 功能特性

### 核心功能
- **走动讲解**: 数字人可在屏幕上平滑移动到指定位置进行讲解
- **语音对话**: 支持ASR→LLM→TTS完整语音对话链路
- **SCADA联动**: 实时获取SCADA系统数据进行讲解
- **触摸交互**: 支持点击屏幕区域触发讲解
- **三种模式**: 自动导览模式、定点讲解模式、自由对话模式

### 系统特性
- **系统托盘**: 常驻Windows系统托盘，方便管理
- **开机自启**: 支持Windows开机自动启动
- **进程守护**: 自动监控进程状态，异常自动重启
- **日志监控**: 实时日志收集和告警
- **稳定性测试**: 完整的测试套件

## 快速开始

### 1. 安装

双击运行 `install.bat` 进行一键安装：

```batch
install.bat
```

安装程序会自动：
- 检查Python环境
- 创建虚拟环境
- 安装依赖包
- 配置开机启动

### 2. 启动系统

双击运行 `launcher.bat`，选择启动模式：

```
[1] 启动系统托盘程序（推荐）
[2] 启动FAY核心服务（调试）
[3] 启动前端展示页面
[4] 启动管理后台
[5] 运行稳定性测试
```

### 3. 访问系统

- **展示页面**: http://localhost:5000/display
- **管理后台**: http://localhost:5000/admin

## 系统架构

```
DigitalHumanGuide/
├── Fay/                    # FAY核心框架
│   ├── core/              # 核心模块
│   │   ├── tour_scheduler.py    # 导览调度器
│   │   ├── ws_handler.py        # WebSocket处理器
│   │   ├── walk_controller.py   # 走动控制器
│   │   ├── scada_bridge.py      # SCADA数据桥接
│   │   ├── guide_engine.py      # 讲解引擎
│   │   └── voice_handler.py     # 语音处理器
│   ├── agent/             # Agent模块
│   └── fay.py             # 主程序入口
├── frontend/              # 前端展示
│   ├── display.html       # 展示页面
│   ├── admin.html         # 管理后台
│   └── src/               # JavaScript模块
│       ├── main.js
│       ├── walkController.js
│       ├── interactionStateMachine.js
│       ├── audioPlayer.js
│       ├── wsClient.js
│       └── touchInteraction.js
├── tray/                  # 系统托盘
│   ├── tray_app.py        # 托盘主程序
│   ├── process_guardian.py # 进程守护
│   └── log_monitor.py     # 日志监控
├── config/                # 配置文件
│   ├── tour_config.yaml   # 导览配置
│   └── stations.yaml      # 站点配置
├── tests/                 # 测试
│   └── stability_test.py  # 稳定性测试
├── launcher.bat           # 启动脚本
├── install.bat            # 安装脚本
└── requirements.txt       # 依赖清单
```

## 配置说明

### 导览配置 (config/tour_config.yaml)

```yaml
tour:
  enabled: true
  interval: 300  # 自动导览间隔（秒）
  
route:
  - station_1
  - station_2
  - station_3
  
display:
  screen_width: 10000  # 屏幕宽度（像素）
  screen_height: 2000  # 屏幕高度（像素）
  
movement:
  speed: 200  # 移动速度（像素/秒）
  pause_duration: 10  # 每站停留时间（秒）
```

### 站点配置 (config/stations.yaml)

```yaml
stations:
  - id: "station_1"
    name: "生产监控区"
    position:
      x: 1000
      y: 500
    content: "这里是生产监控区域..."
    
  - id: "station_2"
    name: "设备状态区"
    position:
      x: 5000
      y: 500
    content: "设备运行状态良好..."
```

## 使用指南

### 系统托盘操作

右键点击系统托盘图标：
- **启动服务**: 启动FAY核心服务
- **停止服务**: 停止所有服务
- **打开展示页面**: 在浏览器中打开展示页面
- **打开管理后台**: 在浏览器中打开管理后台
- **查看日志**: 打开日志文件夹
- **开机自启动**: 切换开机自启动状态
- **退出**: 退出系统托盘程序

### 管理后台功能

- **站点管理**: 添加、编辑、删除讲解站点
- **内容编辑**: 编辑各站点的讲解内容
- **系统监控**: 查看系统运行状态和日志
- **参数配置**: 调整系统参数

### 展示页面交互

- **自动导览**: 系统自动按路线讲解
- **点击交互**: 点击屏幕区域跳转到对应站点
- **语音唤醒**: 说出唤醒词开始对话
- **打断**: 点击或说话可打断当前讲解

## API接口

### WebSocket消息

```javascript
// 走动到指定站点
{
  "type": "walk_to",
  "station_id": "station_1"
}

// 开始讲解
{
  "type": "start_guide",
  "station_id": "station_1"
}

// 语音输入
{
  "type": "voice_input",
  "text": "你好"
}

// 打断
{
  "type": "interrupt"
}
```

### HTTP API

```
GET  /health              # 健康检查
GET  /api/stations       # 获取站点列表
GET  /api/tour/status    # 获取导览状态
POST /api/tour/start     # 开始导览
POST /api/tour/stop      # 停止导览
POST /api/guide/start    # 开始讲解
POST /api/interrupt      # 打断当前讲解
```

## 开发指南

### 环境搭建

```bash
# 克隆项目
git clone <repository>
cd DigitalHumanGuide

# 创建虚拟环境
python -m venv venv

# 激活虚拟环境
venv\Scripts\activate  # Windows
source venv/bin/activate  # Linux/Mac

# 安装依赖
pip install -r requirements.txt
```

### 运行开发服务器

```bash
# 启动FAY核心服务
cd Fay
python fay.py

# 启动系统托盘（另开终端）
cd tray
python tray_app.py
```

### 运行测试

```bash
# 运行所有测试
cd tests
python stability_test.py

# 运行特定类别测试
python stability_test.py --category "连接稳定性"

# 运行单个测试
python stability_test.py --test test_websocket_connection
```

## 故障排除

### 常见问题

**Q: 系统托盘图标不显示**
A: 检查是否正确安装了pystray和PIL库，尝试重新安装依赖。

**Q: WebSocket连接失败**
A: 检查FAY服务是否已启动，确认端口5000未被占用。

**Q: 语音对话无响应**
A: 检查ASR、LLM、TTS配置是否正确，查看日志排查错误。

**Q: 数字人走动不流畅**
A: 调整移动速度和帧率配置，确保浏览器性能充足。

### 日志查看

日志文件位于 `logs/` 目录：
- `fay.log` - FAY核心日志
- `guardian.log` - 进程守护日志
- `monitor.log` - 日志监控记录

### 联系支持

如有问题，请：
1. 查看日志文件排查错误
2. 运行稳定性测试检查系统状态
3. 提交Issue到项目仓库

## 许可证

本项目基于FAY开源项目开发，遵循相应开源协议。

## 更新日志

### v1.0.0 (2024-01)
- 初始版本发布
- 实现走动讲解功能
- 集成语音对话链路
- 添加系统托盘支持
- 完成稳定性测试套件
