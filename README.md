# 展厅数字人讲解员系统

基于FAY开源数字人框架开发的展厅数字人讲解员系统，支持自动巡讲、语音对话和触摸交互。

## 项目结构

```
DigitalHumanGuide/
├── Fay/                          # FAY框架（git submodule）
│   ├── main.py                   # FAY主入口
│   ├── core/                     # 核心模块
│   │   ├── tour_scheduler.py     # 巡讲调度器（新增）
│   │   └── ws_handler.py         # WebSocket消息处理器（新增）
│   └── ...
├── frontend/                     # 前端项目
│   ├── src/
│   │   ├── index.html            # 展示页面
│   │   ├── main.js               # Three.js渲染 + WebSocket通信
│   │   └── scada-demo.html       # SCADA演示页面
│   ├── dist/                     # 构建输出
│   └── package.json
├── config/                       # 配置文件
│   ├── system.conf               # 系统配置
│   ├── tour_route.json           # 巡讲路线配置
│   └── station_content.json      # 站点讲解内容
├── tray/                         # 系统托盘程序
├── models/                       # 3D模型文件
└── logs/                         # 日志目录
```

## 快速开始

### 1. 安装依赖

```bash
# 进入FAY目录安装Python依赖
cd Fay
pip install -r requirements.txt

# 进入前端目录安装Node依赖
cd ../frontend
npm install
```

### 2. 配置模型

编辑 `config/system.conf`，配置您的LLM/TTS/ASR模型信息：

```json
{
    "llm": {
        "api_base": "https://api.deepseek.com/v1",
        "api_key": "your-api-key"
    }
}
```

### 3. 启动服务

```bash
# 启动FAY后端服务
cd Fay
python main.py start

# 启动前端展示页面（新终端）
cd ../frontend
npm run dev
```

### 4. 访问系统

- 展示页面：http://localhost:8080
- 管理后台：http://localhost:5000

## 功能说明

### 巡讲模式
- 数字人自动沿预设路线走动
- 到达站点后自动讲解对应内容
- 支持暂停/恢复/跳转到指定站点

### 语音对话
- 点击"语音对话"按钮激活麦克风
- 对数字人说话，系统通过ASR识别
- LLM生成回复，TTS语音播报

### 触摸交互
- 点击数字人进入对话模式
- 点击SCADA区域跳转到对应站点
- 悬浮按钮控制巡讲状态

## 配置说明

### 巡讲路线配置 (config/tour_route.json)

```json
{
    "tour_route": [
        {
            "id": "station_1",
            "name": "生产监控区",
            "x": 400,
            "y": 850,
            "content_key": "production_intro",
            "duration": 60
        }
    ]
}
```

### 讲解内容配置 (config/station_content.json)

```json
{
    "production_intro": {
        "title": "生产监控区",
        "script": "欢迎来到生产监控区...",
        "questions": [
            {"q": "问题", "a": "回答"}
        ]
    }
}
```

## 开发计划

- [x] Phase 1: 基础搭建（当前）
  - [x] Fay框架集成
  - [x] 前端项目初始化
  - [x] WebSocket通信
  - [x] 巡讲调度器
  - [ ] 模型配置界面
  
- [ ] Phase 2: 核心功能
  - [ ] 走动系统完善
  - [ ] 定点讲解
  - [ ] SCADA数据联动
  
- [ ] Phase 3: 互动完善
  - [ ] 语音对话
  - [ ] 触摸交互
  - [ ] 打断机制
  
- [ ] Phase 4: 部署优化
  - [ ] 系统托盘
  - [ ] 开机自启动
  - [ ] 稳定性测试

## 许可证

本项目基于FAY开源框架开发，遵循GPL-3.0许可证。
