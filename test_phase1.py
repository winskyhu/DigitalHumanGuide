#!/usr/bin/env python3
"""
Phase 1 测试脚本
测试展厅数字人讲解员系统基础功能
"""

import json
import os
import sys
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

def test_file_structure():
    """测试1: 文件结构完整性"""
    print(f"\n{Colors.BLUE}[测试1] 文件结构检查{Colors.END}")
    
    required_files = [
        'Fay/main.py',
        'Fay/core/tour_scheduler.py',
        'Fay/core/ws_handler.py',
        'frontend/package.json',
        'frontend/vite.config.js',
        'frontend/src/index.html',
        'frontend/src/main.js',
        'frontend/src/scada-demo.html',
        'frontend/src/config.html',
        'config/system.conf',
        'config/tour_route.json',
        'config/station_content.json',
        'README.md',
        'start.bat',
        'install.bat',
    ]
    
    base_path = Path('/workspace/DigitalHumanGuide')
    
    for file_path in required_files:
        full_path = base_path / file_path
        if full_path.exists():
            result.add_pass(f"文件存在: {file_path}")
        else:
            result.add_fail(f"文件缺失: {file_path}")

def test_config_files():
    """测试2: 配置文件格式验证"""
    print(f"\n{Colors.BLUE}[测试2] 配置文件格式验证{Colors.END}")
    
    base_path = Path('/workspace/DigitalHumanGuide')
    
    # 测试 system.conf
    try:
        with open(base_path / 'config/system.conf', 'r', encoding='utf-8') as f:
            config = json.load(f)
            required_keys = ['server', 'llm', 'tts', 'asr', 'digital_human', 'tour']
            for key in required_keys:
                if key in config:
                    result.add_pass(f"system.conf 包含 {key} 配置")
                else:
                    result.add_fail(f"system.conf 缺少 {key} 配置")
    except json.JSONDecodeError as e:
        result.add_fail(f"system.conf JSON格式错误: {e}")
    except Exception as e:
        result.add_fail(f"system.conf 读取失败: {e}")
    
    # 测试 tour_route.json
    try:
        with open(base_path / 'config/tour_route.json', 'r', encoding='utf-8') as f:
            tour_config = json.load(f)
            if 'tour_route' in tour_config and len(tour_config['tour_route']) > 0:
                result.add_pass(f"tour_route.json 包含 {len(tour_config['tour_route'])} 个站点")
                # 检查站点字段
                station = tour_config['tour_route'][0]
                required_station_keys = ['id', 'name', 'x', 'y', 'content_key']
                for key in required_station_keys:
                    if key in station:
                        result.add_pass(f"站点配置包含 {key}")
                    else:
                        result.add_fail(f"站点配置缺少 {key}")
            else:
                result.add_fail("tour_route.json 没有配置站点")
    except json.JSONDecodeError as e:
        result.add_fail(f"tour_route.json JSON格式错误: {e}")
    except Exception as e:
        result.add_fail(f"tour_route.json 读取失败: {e}")
    
    # 测试 station_content.json
    try:
        with open(base_path / 'config/station_content.json', 'r', encoding='utf-8') as f:
            content = json.load(f)
            if len(content) > 0:
                result.add_pass(f"station_content.json 包含 {len(content)} 条内容")
            else:
                result.add_fail("station_content.json 内容为空")
    except json.JSONDecodeError as e:
        result.add_fail(f"station_content.json JSON格式错误: {e}")
    except Exception as e:
        result.add_fail(f"station_content.json 读取失败: {e}")

def test_python_modules():
    """测试3: Python模块语法检查"""
    print(f"\n{Colors.BLUE}[测试3] Python模块语法检查{Colors.END}")
    
    base_path = Path('/workspace/DigitalHumanGuide')
    python_files = [
        'Fay/core/tour_scheduler.py',
        'Fay/core/ws_handler.py',
    ]
    
    for py_file in python_files:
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

def test_frontend_files():
    """测试4: 前端文件检查"""
    print(f"\n{Colors.BLUE}[测试4] 前端文件检查{Colors.END}")
    
    base_path = Path('/workspace/DigitalHumanGuide/frontend/src')
    
    # 检查HTML文件
    html_files = ['index.html', 'scada-demo.html', 'config.html']
    for html_file in html_files:
        full_path = base_path / html_file
        if full_path.exists():
            try:
                with open(full_path, 'r', encoding='utf-8') as f:
                    content = f.read()
                if '<!DOCTYPE html>' in content or '<html' in content:
                    result.add_pass(f"{html_file} 格式正确")
                else:
                    result.add_warning(f"{html_file} 可能不是标准HTML")
            except Exception as e:
                result.add_fail(f"{html_file} 读取失败: {e}")
        else:
            result.add_fail(f"{html_file} 不存在")
    
    # 检查JS文件
    js_file = base_path / 'main.js'
    if js_file.exists():
        try:
            with open(js_file, 'r', encoding='utf-8') as f:
                content = f.read()
            # 检查关键函数
            key_functions = ['DigitalHumanScene', 'connectWebSocket', 'initUI']
            for func in key_functions:
                if func in content:
                    result.add_pass(f"main.js 包含 {func} 函数")
                else:
                    result.add_warning(f"main.js 可能缺少 {func} 函数")
        except Exception as e:
            result.add_fail(f"main.js 读取失败: {e}")
    else:
        result.add_fail("main.js 不存在")

def test_tour_scheduler():
    """测试5: 巡讲调度器单元测试"""
    print(f"\n{Colors.BLUE}[测试5] 巡讲调度器单元测试{Colors.END}")
    
    sys.path.insert(0, '/workspace/DigitalHumanGuide/Fay')
    
    try:
        from core.tour_scheduler import TourScheduler, Station
        
        # 创建测试配置
        test_config = {
            "tour_route": [
                {
                    "id": "test_station_1",
                    "name": "测试站点1",
                    "x": 100,
                    "y": 200,
                    "face_direction": "right",
                    "content_key": "test_content",
                    "duration": 10,
                    "scada_region": {"x1": 0, "y1": 0, "x2": 100, "y2": 100},
                    "data_template": {}
                },
                {
                    "id": "test_station_2",
                    "name": "测试站点2",
                    "x": 300,
                    "y": 200,
                    "face_direction": "left",
                    "content_key": "test_content2",
                    "duration": 10,
                    "scada_region": {"x1": 100, "y1": 0, "x2": 200, "y2": 100},
                    "data_template": {}
                }
            ],
            "walk_speed": 200,
            "transition_pause": 1,
            "loop": True
        }
        
        # 写入临时配置
        import tempfile
        with tempfile.NamedTemporaryFile(mode='w', suffix='.json', delete=False) as f:
            json.dump(test_config, f)
            temp_config_path = f.name
        
        # 测试初始化
        scheduler = TourScheduler(temp_config_path)
        
        if len(scheduler.stations) == 2:
            result.add_pass("巡讲调度器正确加载2个站点")
        else:
            result.add_fail(f"巡讲调度器加载站点数量错误: {len(scheduler.stations)}")
        
        # 测试站点数据
        station = scheduler.stations[0]
        if station.id == "test_station_1" and station.x == 100:
            result.add_pass("站点数据解析正确")
        else:
            result.add_fail("站点数据解析错误")
        
        # 测试状态获取
        status = scheduler.get_status()
        if 'is_running' in status and 'total_stations' in status:
            result.add_pass("状态获取功能正常")
        else:
            result.add_fail("状态获取功能异常")
        
        # 测试站点跳转
        scheduler.current_station_index = 0
        next_station = scheduler.next_station()
        if next_station and next_station.id == "test_station_2":
            result.add_pass("站点跳转功能正常")
        else:
            result.add_fail("站点跳转功能异常")
        
        # 清理临时文件
        os.unlink(temp_config_path)
        
    except ImportError as e:
        result.add_fail(f"无法导入巡讲调度器模块: {e}")
    except Exception as e:
        result.add_fail(f"巡讲调度器测试失败: {e}")

def test_ws_handler():
    """测试6: WebSocket处理器单元测试"""
    print(f"\n{Colors.BLUE}[测试6] WebSocket处理器单元测试{Colors.END}")
    
    sys.path.insert(0, '/workspace/DigitalHumanGuide/Fay')
    
    try:
        from core.ws_handler import WSMessageHandler
        
        handler = WSMessageHandler()
        
        # 测试消息创建
        say_msg = handler.create_say_message("测试消息", expression="smile")
        say_data = json.loads(say_msg)
        if say_data['type'] == 'say' and say_data['text'] == '测试消息':
            result.add_pass("say消息创建正确")
        else:
            result.add_fail("say消息创建错误")
        
        walk_msg = handler.create_walk_message("station_1", 100, 200)
        walk_data = json.loads(walk_msg)
        if walk_data['type'] == 'walk_to' and walk_data['station_id'] == 'station_1':
            result.add_pass("walk消息创建正确")
        else:
            result.add_fail("walk消息创建错误")
        
        anim_msg = handler.create_animation_message('talk', loop=True)
        anim_data = json.loads(anim_msg)
        if anim_data['type'] == 'animation' and anim_data['name'] == 'talk':
            result.add_pass("animation消息创建正确")
        else:
            result.add_fail("animation消息创建错误")
        
    except ImportError as e:
        result.add_fail(f"无法导入WebSocket处理器模块: {e}")
    except Exception as e:
        result.add_fail(f"WebSocket处理器测试失败: {e}")

def test_package_json():
    """测试7: package.json验证"""
    print(f"\n{Colors.BLUE}[测试7] package.json验证{Colors.END}")
    
    try:
        with open('/workspace/DigitalHumanGuide/frontend/package.json', 'r') as f:
            pkg = json.load(f)
        
        required_deps = ['three']
        for dep in required_deps:
            if dep in pkg.get('dependencies', {}):
                result.add_pass(f"package.json 包含依赖: {dep}")
            else:
                result.add_fail(f"package.json 缺少依赖: {dep}")
        
        if 'scripts' in pkg and 'dev' in pkg['scripts']:
            result.add_pass("package.json 包含 dev 脚本")
        else:
            result.add_fail("package.json 缺少 dev 脚本")
            
    except Exception as e:
        result.add_fail(f"package.json 验证失败: {e}")

def main():
    """主测试函数"""
    print(f"{Colors.BLUE}================================{Colors.END}")
    print(f"{Colors.BLUE}  Phase 1 测试 - 展厅数字人讲解员{Colors.END}")
    print(f"{Colors.BLUE}================================{Colors.END}")
    
    test_file_structure()
    test_config_files()
    test_python_modules()
    test_frontend_files()
    test_tour_scheduler()
    test_ws_handler()
    test_package_json()
    
    success = result.summary()
    
    if success:
        print(f"\n{Colors.GREEN}🎉 所有测试通过！Phase 1 基础搭建完成。{Colors.END}")
        return 0
    else:
        print(f"\n{Colors.RED}⚠️ 部分测试失败，请检查上述错误。{Colors.END}")
        return 1

if __name__ == '__main__':
    sys.exit(main())
