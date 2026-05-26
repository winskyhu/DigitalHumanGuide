# 数字人讲解员系统 - 项目结构

## 项目概览

```
DigitalHumanGuide/                          # 项目根目录
│
├── 📁 Fay/                                 # FAY核心框架
│   ├── 📁 core/                            # 核心功能模块
│   │   ├── tour_scheduler.py              # 导览调度器 - 管理自动导览路线
│   │   ├── ws_handler.py                  # WebSocket处理器 - 实时通信
│   │   ├── walk_controller.py             # 走动控制器 - 平滑移动算法
│   │   ├── scada_bridge.py                # SCADA数据桥接 - 实时数据获取
│   │   ├── guide_engine.py                # 讲解引擎 - 内容触发管理
│   │   └── voice_handler.py               # 语音处理器 - ASR/LLM/TTS链路
│   │
│   ├── 📁 agent/                           # Agent模块
│   │   └── my_agent.py                    # 自定义Agent实现
│   │
│   ├── 📁 utils/                           # 工具模块
│   │   └── config_util.py                 # 配置工具
│   │
│   ├── fay.py                             # FAY主程序入口
│   └── requirements.txt                   # FAY依赖清单
│
├── 📁 frontend/                            # 前端展示层
│   ├── 📁 src/                             # JavaScript源代码
│   │   ├── main.js                        # 主入口 - 模块初始化
│   │   ├── walkController.js              # 走动控制 - 3D移动渲染
│   │   ├── interactionStateMachine.js     # 交互状态机 - 5状态管理
│   │   ├── audioPlayer.js                 # 音频播放器 - 打断检测
│   │   ├── wsClient.js                    # WebSocket客户端 - 心跳重连
│   │   └── touchInteraction.js            # 触摸交互 - 点击区域处理
│   │
│   ├── display.html                       # 展示页面 - 大屏展示
│   └── admin.html                         # 管理后台 - 配置管理
│
├── 📁 tray/                                # 系统托盘模块
│   ├── tray_app.py                        # 托盘主程序 - pystray集成
│   ├── process_guardian.py                # 进程守护 - 异常自动重启
│   └── log_monitor.py                     # 日志监控 - 告警规则
│
├── 📁 config/                              # 配置文件
│   ├── tour_config.yaml                   # 导览配置 - 路线/速度/间隔
│   └── stations.yaml                      # 站点配置 - 位置/内容
│
├── 📁 tests/                               # 测试套件
│   └── stability_test.py                  # 稳定性测试 - 10个测试用例
│
├── 📁 logs/                                # 日志目录（运行时创建）
│   ├── fay.log                            # FAY核心日志
│   ├── guardian.log                       # 进程守护日志
│   └── monitor.log                        # 日志监控记录
│
├── 📁 data/                                # 数据目录（运行时创建）
│
├── 📁 temp/                                # 临时目录（运行时创建）
│
├── launcher.bat                           # 启动脚本 - 多模式启动
├── install.bat                            # 安装脚本 - 一键安装
├── requirements.txt                       # 项目依赖清单
├── README.md                              # 项目说明文档
└── PROJECT_STRUCTURE.md                   # 本文件
```

## 模块详细说明

### Phase 1 - 基础框架

| 文件 | 功能 | 关键特性 |
|------|------|----------|
| `tour_scheduler.py` | 导览调度器 | 路线管理、定时触发、状态控制 |
| `ws_handler.py` | WebSocket处理器 | 消息路由、广播、客户端管理 |

### Phase 2 - 核心功能

| 文件 | 功能 | 关键特性 |
|------|------|----------|
| `walk_controller.py` | 走动控制器 | 平滑移动、边界检测、转向动画 |
| `scada_bridge.py` | SCADA数据桥接 | MQTT/WebSocket、实时数据、缓存 |
| `guide_engine.py` | 讲解引擎 | 内容模板、TTS触发、数据注入 |
| `voice_handler.py` | 语音处理器 | ASR→LLM→TTS完整链路 |

### Phase 3 - 交互系统

| 文件 | 功能 | 关键特性 |
|------|------|----------|
| `interactionStateMachine.js` | 交互状态机 | 5状态管理、优先级切换、状态恢复 |
| `audioPlayer.js` | 音频播放器 | 打断检测、音量控制、播放队列 |
| `wsClient.js` | WebSocket客户端 | 自动重连、心跳检测、消息队列 |
| `touchInteraction.js` | 触摸交互 | 点击区域、热点检测、跳转触发 |
| `main.js` | 主入口 | 模块集成、事件总线、初始化 |

### Phase 4 - 部署优化

| 文件 | 功能 | 关键特性 |
|------|------|----------|
| `tray_app.py` | 系统托盘 | 图标菜单、进程管理、开机自启 |
| `process_guardian.py` | 进程守护 | 健康监控、自动重启、资源监控 |
| `log_monitor.py` | 日志监控 | 告警规则、日志分析、统计报表 |
| `stability_test.py` | 稳定性测试 | 10个测试用例、自动化测试 |
| `launcher.bat` | 启动脚本 | 多模式启动、环境检查 |
| `install.bat` | 安装脚本 | 一键安装、依赖配置 |

## 数据流图

```
┌─────────────────────────────────────────────────────────────┐
│                        用户交互层                            │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐  │
│  │  语音输入   │  │  触摸点击   │  │  自动导览定时触发   │  │
│  └──────┬──────┘  └──────┬──────┘  └──────────┬──────────┘  │
└─────────┼────────────────┼────────────────────┼─────────────┘
          │                │                    │
          ▼                ▼                    ▼
┌─────────────────────────────────────────────────────────────┐
│                      前端交互层 (JS)                         │
│  ┌─────────────────────────────────────────────────────┐   │
│  │           interactionStateMachine.js                │   │
│  │  IDLE → TOUR → GUIDE → CHAT → WALKING              │   │
│  └─────────────────────────────────────────────────────┘   │
│                         │                                   │
│  ┌─────────────┐  ┌────┴────┐  ┌─────────────┐             │
│  │walkController│  │wsClient │  │audioPlayer  │             │
│  └─────────────┘  └────┬────┘  └─────────────┘             │
└────────────────────────┼────────────────────────────────────┘
                         │ WebSocket
                         ▼
┌─────────────────────────────────────────────────────────────┐
│                      后端服务层 (Python)                     │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐  │
│  │ws_handler   │  │voice_handler│  │   tour_scheduler    │  │
│  └──────┬──────┘  └──────┬──────┘  └──────────┬──────────┘  │
│         │                │                    │             │
│         ▼                ▼                    ▼             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │              guide_engine + walk_controller         │   │
│  └─────────────────────────────────────────────────────┘   │
│         │                                                   │
│         ▼                                                   │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐  │
│  │scada_bridge │  │  LLM API    │  │   TTS Service       │  │
│  └─────────────┘  └─────────────┘  └─────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

## 配置文件说明

### tour_config.yaml
```yaml
tour:
  enabled: true              # 是否启用自动导览
  interval: 300              # 导览间隔（秒）

route:                       # 导览路线
  - station_1
  - station_2
  - station_3

display:
  screen_width: 10000        # 屏幕宽度（像素）
  screen_height: 2000        # 屏幕高度（像素）

movement:
  speed: 200                 # 移动速度（像素/秒）
  pause_duration: 10         # 每站停留时间（秒）
```

### stations.yaml
```yaml
stations:
  - id: "station_1"          # 站点ID
    name: "生产监控区"        # 站点名称
    position:
      x: 1000                # X坐标
      y: 500                 # Y坐标
    content: "..."           # 讲解内容
    hotspot:                 # 点击热区
      x: 800
      y: 400
      width: 400
      height: 200
```

## 启动流程

```
1. 运行 install.bat
   ├── 检查Python环境
   ├── 创建虚拟环境
   ├── 安装依赖包
   └── 配置开机启动

2. 运行 launcher.bat
   └── 选择启动模式
       ├── [1] 启动系统托盘程序
       │   └── tray_app.py
       │       ├── 启动FAY服务
       │       ├── 启动进程守护
       │       └── 启动日志监控
       ├── [2] 启动FAY核心服务
       │   └── fay.py
       ├── [3] 打开展示页面
       ├── [4] 打开管理后台
       └── [5] 运行稳定性测试
```

## 监控告警规则

| 规则名称 | 触发条件 | 告警级别 |
|----------|----------|----------|
| websocket_disconnect | 3次断开/60秒 | WARNING |
| process_crash | 进程异常退出 | ERROR |
| high_cpu_usage | CPU>80%持续2次 | WARNING |
| memory_leak | 内存>1GB持续3次 | WARNING |
| tts_error | 2次失败/60秒 | ERROR |
| llm_timeout | 3次超时/180秒 | WARNING |
| scada_disconnect | SCADA连接断开 | ERROR |

## 测试覆盖

| 测试类别 | 测试用例 | 说明 |
|----------|----------|------|
| 连接稳定性 | WebSocket连接、重连 | 验证通信稳定性 |
| 功能测试 | 语音链路、SCADA、走动、打断 | 验证核心功能 |
| 性能测试 | 内存使用 | 检测内存泄漏 |
| 压力测试 | 并发交互 | 验证系统承载能力 |
| 可靠性测试 | 进程重启恢复 | 验证故障恢复 |
| 稳定性测试 | 长时间运行 | 验证持续运行能力 |

## 部署检查清单

- [ ] Python 3.8+ 已安装
- [ ] 虚拟环境已创建
- [ ] 依赖包已安装
- [ ] 配置文件已编辑
- [ ] 系统托盘可启动
- [ ] 展示页面可访问
- [ ] 语音对话正常
- [ ] SCADA数据可获取
- [ ] 开机自启已配置
- [ ] 稳定性测试通过

## 版本历史

| 版本 | 日期 | 更新内容 |
|------|------|----------|
| v1.0.0 | 2024-01 | 初始版本，完成所有Phase开发 |
