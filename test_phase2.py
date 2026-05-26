#!/usr/bin/env python3
"""
Phase 2 测试脚本
测试走动系统、定点讲解、SCADA数据联动、语音对话链路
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

def test_new_modules():
    """测试新模块文件"""
    print(f"\n{Colors.BLUE}[测试1] 新模块文件检查{Colors.END}")
    
    base_path = Path('/workspace/DigitalHumanGuide')
    new_modules = [
        'Fay/core/scada_bridge.py',
        'Fay/core/guide_engine.py',
        'Fay/core/voice_handler.py',
        'frontend/src/walkController.js',
    ]
    
    for module in new_modules:
        full_path = base_path / module
        if full_path.exists():
            result.add_pass(f"模块存在: {module}")
        else:
            result.add_fail(f"模块缺失: {module}")

def test_python_syntax():
    """测试Python语法"""
    print(f"\n{Colors.BLUE}[测试2] Python语法检查{Colors.END}")
    
    base_path = Path('/workspace/DigitalHumanGuide')
    py_files = [
        'Fay/core/scada_bridge.py',
        'Fay/core/guide_engine.py',
        'Fay/core/voice_handler.py',
    ]
    
    for py_file in py_files:
        full_path = base_path / py_file
        try:
            with open(full_path, 'r', encoding='utf-8') as f:
                source = f.read()
            compile(source, py_file, 'exec')
            result.add_pass(f"{py_file} 语法正确")
        except SyntaxError as e:
            result.add_fail(f"{py_file} 语法错误: {e}")
        except Exception as e:
            result.add_fail(f"{py_file} 检查失败: {e}")

def test_scada_bridge():
    """测试SCADA桥接器"""
    print(f"\n{Colors.BLUE}[测试3] SCADA桥接器单元测试{Colors.END}")
    
    sys.path.insert(0, '/workspace/DigitalHumanGuide/Fay')
    
    try:
        from core.scada_bridge import ScadaBridge, init_scada_bridge
        
        # 创建桥接器
        bridge = ScadaBridge()
        
        # 测试数据注入
        template = "当前产量{daily_output}件，设备数{device_count}台"
        data_mapping = {
            'daily_output': 'production.daily_output',
            'device_count': 'production.device_count'
        }
        
        # 先启动获取数据
        bridge.start()
        time.sleep(0.5)
        
        result_text = bridge.inject_data_to_template(template, data_mapping)
        if '当前产量' in result_text and '件' in result_text:
            result.add_pass("数据注入功能正常")
        else:
            result.add_fail("数据注入功能异常")
        
        # 测试获取数据
        data = bridge.get_mock_data_for_region('station_1')
        if 'device_count' in data:
            result.add_pass("区域数据获取正常")
        else:
            result.add_fail("区域数据获取异常")
        
        bridge.stop()
        
    except ImportError as e:
        result.add_fail(f"无法导入SCADA桥接器: {e}")
    except Exception as e:
        result.add_fail(f"SCADA桥接器测试失败: {e}")

def test_guide_engine():
    """测试讲解引擎"""
    print(f"\n{Colors.BLUE}[测试4] 讲解引擎单元测试{Colors.END}")
    
    sys.path.insert(0, '/workspace/DigitalHumanGuide/Fay')
    
    try:
        from core.guide_engine import GuideEngine
        
        # 创建讲解引擎
        engine = GuideEngine()
        
        # 测试内容加载
        content_keys = engine.get_all_content_keys()
        if len(content_keys) >= 6:
            result.add_pass(f"讲解内容加载正常，共{len(content_keys)}条")
        else:
            result.add_fail(f"讲解内容数量不足: {len(content_keys)}")
        
        # 测试脚本准备
        script = engine.prepare_script('production_intro', use_fallback=True)
        if '生产监控' in script or '产量' in script:
            result.add_pass("脚本准备功能正常")
        else:
            result.add_fail("脚本准备功能异常")
        
        # 测试开始讲解
        guide_info = engine.start_guide('production_intro', 'station_1')
        if guide_info['success']:
            result.add_pass("讲解启动功能正常")
            
            # 测试状态获取
            status = engine.get_guide_status()
            if status['is_guiding']:
                result.add_pass("讲解状态获取正常")
            else:
                result.add_fail("讲解状态获取异常")
            
            # 结束讲解
            engine.end_guide()
            result.add_pass("讲解结束功能正常")
        else:
            result.add_fail("讲解启动失败")
            
    except ImportError as e:
        result.add_fail(f"无法导入讲解引擎: {e}")
    except Exception as e:
        result.add_fail(f"讲解引擎测试失败: {e}")

def test_voice_handler():
    """测试语音处理器"""
    print(f"\n{Colors.BLUE}[测试5] 语音处理器单元测试{Colors.END}")
    
    sys.path.insert(0, '/workspace/DigitalHumanGuide/Fay')
    
    try:
        from core.voice_handler import VoiceHandler
        
        # 创建语音处理器
        handler = VoiceHandler()
        
        # 测试会话创建
        session_id = handler.create_session()
        if session_id and len(session_id) > 0:
            result.add_pass("会话创建功能正常")
        else:
            result.add_fail("会话创建失败")
        
        # 测试会话获取
        session = handler.get_session(session_id)
        if session and session.session_id == session_id:
            result.add_pass("会话获取功能正常")
        else:
            result.add_fail("会话获取失败")
        
        # 测试系统提示词
        if '小智' in handler.system_prompt:
            result.add_pass("系统提示词加载正常")
        else:
            result.add_fail("系统提示词加载异常")
        
        # 关闭会话
        handler.close_session(session_id)
        result.add_pass("会话关闭功能正常")
        
    except ImportError as e:
        result.add_fail(f"无法导入语音处理器: {e}")
    except Exception as e:
        result.add_fail(f"语音处理器测试失败: {e}")

def test_walk_controller_js():
    """测试走动控制器JS"""
    print(f"\n{Colors.BLUE}[测试6] 走动控制器JS检查{Colors.END}")
    
    js_path = Path('/workspace/DigitalHumanGuide/frontend/src/walkController.js')
    
    try:
        with open(js_path, 'r', encoding='utf-8') as f:
            content = f.read()
        
        # 检查关键类
        if 'class WalkController' in content:
            result.add_pass("WalkController类定义正确")
        else:
            result.add_fail("WalkController类未找到")
        
        # 检查关键方法
        key_methods = ['screenToWorld', 'worldToScreen', 'moveTo', 'update', 'arrive']
        for method in key_methods:
            if method in content:
                result.add_pass(f"方法 {method} 存在")
            else:
                result.add_fail(f"方法 {method} 缺失")
        
        # 检查边界检测
        if 'isValidPosition' in content and 'clampPosition' in content:
            result.add_pass("边界检测功能存在")
        else:
            result.add_fail("边界检测功能缺失")
            
    except Exception as e:
        result.add_fail(f"走动控制器JS检查失败: {e}")

def test_integration():
    """测试模块集成"""
    print(f"\n{Colors.BLUE}[测试7] 模块集成测试{Colors.END}")
    
    sys.path.insert(0, '/workspace/DigitalHumanGuide/Fay')
    
    try:
        from core.tour_scheduler import TourScheduler
        from core.guide_engine import GuideEngine, TourGuideManager
        from core.scada_bridge import ScadaBridge
        from core.ws_handler import WSMessageHandler
        
        # 创建各模块实例
        tour_scheduler = TourScheduler('/workspace/DigitalHumanGuide/config/tour_route.json')
        scada_bridge = ScadaBridge()
        guide_engine = GuideEngine(scada_bridge=scada_bridge)
        ws_handler = WSMessageHandler()
        
        # 创建集成管理器
        tour_guide_manager = TourGuideManager(tour_scheduler, guide_engine, ws_handler)
        
        result.add_pass("模块集成创建成功")
        
        # 测试状态获取
        status = tour_guide_manager.get_status()
        if 'tour' in status and 'guide' in status:
            result.add_pass("集成状态获取正常")
        else:
            result.add_fail("集成状态获取异常")
            
    except Exception as e:
        result.add_fail(f"模块集成测试失败: {e}")

def main():
    """主测试函数"""
    print(f"{Colors.BLUE}================================{Colors.END}")
    print(f"{Colors.BLUE}  Phase 2 测试 - 核心功能{Colors.END}")
    print(f"{Colors.BLUE}================================{Colors.END}")
    
    test_new_modules()
    test_python_syntax()
    test_scada_bridge()
    test_guide_engine()
    test_voice_handler()
    test_walk_controller_js()
    test_integration()
    
    success = result.summary()
    
    if success:
        print(f"\n{Colors.GREEN}🎉 Phase 2 核心功能测试通过！{Colors.END}")
        return 0
    else:
        print(f"\n{Colors.RED}⚠️ 部分测试失败，请检查上述错误。{Colors.END}")
        return 1

if __name__ == '__main__':
    sys.exit(main())
