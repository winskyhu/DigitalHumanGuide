#!/usr/bin/env python3
"""
Phase 3 测试脚本
测试交互状态机、打断机制、触摸交互、语音对话集成
"""

import json
import sys
import time
from pathlib import Path

class Colors:
    GREEN = '\033[92m'
    RED = '\033[91m'
    YELLOW = '\033[93m'
    BLUE = '\033[94m'
    END = '\033[0m'

class TestResult:
    def __init__(self):
        self.passed = 0
        self.failed = 0
        self.warnings = 0

    def add_pass(self, msg):
        self.passed += 1
        print(f"{Colors.GREEN}✓ PASS{Colors.END}: {msg}")

    def add_fail(self, msg):
        self.failed += 1
        print(f"{Colors.RED}✗ FAIL{Colors.END}: {msg}")

    def add_warning(self, msg):
        self.warnings += 1
        print(f"{Colors.YELLOW}⚠ WARN{Colors.END}: {msg}")

    def summary(self):
        print(f"\n{Colors.BLUE}========== 测试摘要 =========={Colors.END}")
        print(f"通过: {Colors.GREEN}{self.passed}{Colors.END}")
        print(f"失败: {Colors.RED}{self.failed}{Colors.END}")
        print(f"警告: {Colors.YELLOW}{self.warnings}{Colors.END}")
        print(f"{Colors.BLUE}=============================={Colors.END}")
        return self.failed == 0

result = TestResult()

def test_js_modules():
    """测试JS模块文件"""
    print(f"\n{Colors.BLUE}[测试1] JS模块文件检查{Colors.END}")
    
    base_path = Path('/workspace/DigitalHumanGuide/frontend/src')
    js_modules = [
        'walkController.js',
        'interactionStateMachine.js',
        'audioPlayer.js',
        'wsClient.js',
        'touchInteraction.js',
        'main.js'
    ]
    
    for module in js_modules:
        full_path = base_path / module
        if full_path.exists():
            result.add_pass(f"模块存在: {module}")
        else:
            result.add_fail(f"模块缺失: {module}")

def test_js_syntax():
    """测试JS语法"""
    print(f"\n{Colors.BLUE}[测试2] JS语法检查{Colors.END}")
    
    base_path = Path('/workspace/DigitalHumanGuide/frontend/src')
    js_files = [
        'interactionStateMachine.js',
        'audioPlayer.js',
        'wsClient.js',
        'touchInteraction.js'
    ]
    
    for js_file in js_files:
        full_path = base_path / js_file
        try:
            with open(full_path, 'r', encoding='utf-8') as f:
                content = f.read()
            
            # 检查关键类/函数定义
            if 'export class' in content or 'export function' in content:
                result.add_pass(f"{js_file} 包含导出定义")
            else:
                result.add_warning(f"{js_file} 可能缺少导出定义")
            
            # 检查语法错误（简单检查）
            if 'function' in content and 'constructor' in content:
                result.add_pass(f"{js_file} 语法结构正常")
            else:
                result.add_warning(f"{js_file} 语法结构可能异常")
                
        except Exception as e:
            result.add_fail(f"{js_file} 检查失败: {e}")

def test_state_machine_structure():
    """测试状态机结构"""
    print(f"\n{Colors.BLUE}[测试3] 状态机结构检查{Colors.END}")
    
    js_path = Path('/workspace/DigitalHumanGuide/frontend/src/interactionStateMachine.js')
    
    try:
        with open(js_path, 'r', encoding='utf-8') as f:
            content = f.read()
        
        # 检查状态定义
        states = ['IDLE', 'TOUR', 'GUIDE', 'CHAT', 'WALKING']
        for state in states:
            if state in content:
                result.add_pass(f"状态定义: {state}")
            else:
                result.add_fail(f"状态缺失: {state}")
        
        # 检查关键方法
        methods = ['switchMode', 'interruptCurrentMode', 'enterChat', 'exitChat', 'startTour']
        for method in methods:
            if method in content:
                result.add_pass(f"方法存在: {method}")
            else:
                result.add_fail(f"方法缺失: {method}")
        
        # 检查优先级定义
        if 'ModePriority' in content:
            result.add_pass("优先级定义存在")
        else:
            result.add_fail("优先级定义缺失")
            
    except Exception as e:
        result.add_fail(f"状态机结构检查失败: {e}")

def test_audio_player_structure():
    """测试音频播放器结构"""
    print(f"\n{Colors.BLUE}[测试4] 音频播放器结构检查{Colors.END}")
    
    js_path = Path('/workspace/DigitalHumanGuide/frontend/src/audioPlayer.js')
    
    try:
        with open(js_path, 'r', encoding='utf-8') as f:
            content = f.read()
        
        # 检查关键方法
        methods = ['play', 'stop', 'pause', 'resume', 'setVolume']
        for method in methods:
            if method in content:
                result.add_pass(f"方法存在: {method}")
            else:
                result.add_fail(f"方法缺失: {method}")
        
        # 检查回调定义
        callbacks = ['onEnded', 'onStart', 'onStop', 'onError']
        for callback in callbacks:
            if callback in content:
                result.add_pass(f"回调存在: {callback}")
            else:
                result.add_warning(f"回调缺失: {callback}")
                
    except Exception as e:
        result.add_fail(f"音频播放器结构检查失败: {e}")

def test_ws_client_structure():
    """测试WebSocket客户端结构"""
    print(f"\n{Colors.BLUE}[测试5] WebSocket客户端结构检查{Colors.END}")
    
    js_path = Path('/workspace/DigitalHumanGuide/frontend/src/wsClient.js')
    
    try:
        with open(js_path, 'r', encoding='utf-8') as f:
            content = f.read()
        
        # 检查关键方法
        methods = ['connect', 'disconnect', 'send', 'scheduleReconnect']
        for method in methods:
            if method in content:
                result.add_pass(f"方法存在: {method}")
            else:
                result.add_fail(f"方法缺失: {method}")
        
        # 检查心跳机制
        if 'heartbeat' in content.lower():
            result.add_pass("心跳机制存在")
        else:
            result.add_warning("心跳机制可能缺失")
        
        # 检查重连机制
        if 'reconnect' in content.lower():
            result.add_pass("重连机制存在")
        else:
            result.add_fail("重连机制缺失")
                
    except Exception as e:
        result.add_fail(f"WebSocket客户端结构检查失败: {e}")

def test_touch_interaction_structure():
    """测试触摸交互处理器结构"""
    print(f"\n{Colors.BLUE}[测试6] 触摸交互处理器结构检查{Colors.END}")
    
    js_path = Path('/workspace/DigitalHumanGuide/frontend/src/touchInteraction.js')
    
    try:
        with open(js_path, 'r', encoding='utf-8') as f:
            content = f.read()
        
        # 检查关键方法
        methods = ['handleAvatarClick', 'handleRegionClick', 'gotoStation', 'showStationMenu']
        for method in methods:
            if method in content:
                result.add_pass(f"方法存在: {method}")
            else:
                result.add_fail(f"方法缺失: {method}")
        
        # 检查按钮处理
        buttons = ['btn-voice', 'btn-pause', 'btn-next', 'btn-menu']
        for button in buttons:
            if button in content:
                result.add_pass(f"按钮处理存在: {button}")
            else:
                result.add_warning(f"按钮处理可能缺失: {button}")
                
    except Exception as e:
        result.add_fail(f"触摸交互处理器结构检查失败: {e}")

def test_main_integration():
    """测试主文件集成"""
    print(f"\n{Colors.BLUE}[测试7] 主文件集成检查{Colors.END}")
    
    js_path = Path('/workspace/DigitalHumanGuide/frontend/src/main.js')
    
    try:
        with open(js_path, 'r', encoding='utf-8') as f:
            content = f.read()
        
        # 检查模块导入
        imports = [
            'WalkController',
            'InteractionStateMachine',
            'AudioPlayer',
            'WSClient',
            'TouchInteractionHandler'
        ]
        
        for imp in imports:
            if imp in content:
                result.add_pass(f"导入存在: {imp}")
            else:
                result.add_fail(f"导入缺失: {imp}")
        
        # 检查初始化流程
        init_steps = ['init()', 'digitalHumanScene', 'audioPlayer', 'wsClient', 'stateMachine']
        for step in init_steps:
            if step in content:
                result.add_pass(f"初始化步骤存在: {step}")
            else:
                result.add_fail(f"初始化步骤缺失: {step}")
                
    except Exception as e:
        result.add_fail(f"主文件集成检查失败: {e}")

def test_python_backend():
    """测试Python后端模块"""
    print(f"\n{Colors.BLUE}[测试8] Python后端模块检查{Colors.END}")
    
    base_path = Path('/workspace/DigitalHumanGuide/Fay/core')
    py_modules = [
        'tour_scheduler.py',
        'ws_handler.py',
        'scada_bridge.py',
        'guide_engine.py',
        'voice_handler.py'
    ]
    
    for module in py_modules:
        full_path = base_path / module
        if full_path.exists():
            try:
                with open(full_path, 'r', encoding='utf-8') as f:
                    source = f.read()
                compile(source, module, 'exec')
                result.add_pass(f"{module} 语法正确")
            except SyntaxError as e:
                result.add_fail(f"{module} 语法错误: {e}")
        else:
            result.add_fail(f"模块缺失: {module}")

def test_integration_flow():
    """测试集成流程"""
    print(f"\n{Colors.BLUE}[测试9] 集成流程检查{Colors.END}")
    
    sys.path.insert(0, '/workspace/DigitalHumanGuide/Fay')
    
    try:
        from core.tour_scheduler import TourScheduler
        from core.guide_engine import GuideEngine, TourGuideManager
        from core.scada_bridge import ScadaBridge
        from core.ws_handler import WSMessageHandler
        from core.voice_handler import VoiceHandler
        
        # 创建实例
        tour = TourScheduler('/workspace/DigitalHumanGuide/config/tour_route.json')
        scada = ScadaBridge()
        guide = GuideEngine(scada_bridge=scada)
        ws = WSMessageHandler()
        voice = VoiceHandler()
        
        result.add_pass("所有Python模块可正常导入")
        
        # 测试集成
        manager = TourGuideManager(tour, guide, ws)
        status = manager.get_status()
        
        if 'tour' in status and 'guide' in status:
            result.add_pass("集成管理器状态正常")
        else:
            result.add_fail("集成管理器状态异常")
            
    except Exception as e:
        result.add_fail(f"集成流程测试失败: {e}")

def main():
    """主测试函数"""
    print(f"{Colors.BLUE}================================{Colors.END}")
    print(f"{Colors.BLUE}  Phase 3 测试 - 互动完善{Colors.END}")
    print(f"{Colors.BLUE}================================{Colors.END}")
    
    test_js_modules()
    test_js_syntax()
    test_state_machine_structure()
    test_audio_player_structure()
    test_ws_client_structure()
    test_touch_interaction_structure()
    test_main_integration()
    test_python_backend()
    test_integration_flow()
    
    success = result.summary()
    
    if success:
        print(f"\n{Colors.GREEN}🎉 Phase 3 互动完善测试通过！{Colors.END}")
        return 0
    else:
        print(f"\n{Colors.RED}⚠️ 部分测试失败，请检查上述错误。{Colors.END}")
        return 1

if __name__ == '__main__':
    sys.exit(main())