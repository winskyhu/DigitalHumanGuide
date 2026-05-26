@echo off
chcp 65001 >nul
title 数字人讲解员系统启动器

REM ============================================
REM 数字人讲解员系统 - Windows启动脚本
REM Digital Human Guide System Launcher
REM ============================================

echo.
echo ============================================
echo    数字人讲解员系统启动器
echo ============================================
echo.

REM 检查Python环境
echo [1/4] 检查Python环境...
python --version >nul 2>&1
if errorlevel 1 (
    echo [错误] 未找到Python，请安装Python 3.8或更高版本
    pause
    exit /b 1
)
echo [OK] Python环境正常

REM 检查虚拟环境
echo.
echo [2/4] 检查虚拟环境...
if not exist "venv\Scripts\activate.bat" (
    echo [信息] 创建虚拟环境...
    python -m venv venv
    if errorlevel 1 (
        echo [错误] 创建虚拟环境失败
        pause
        exit /b 1
    )
)

REM 激活虚拟环境
call venv\Scripts\activate.bat
echo [OK] 虚拟环境已激活

REM 安装依赖
echo.
echo [3/4] 检查依赖...
if not exist "venv\Lib\site-packages\flask" (
    echo [信息] 安装依赖包...
    pip install -r requirements.txt
    if errorlevel 1 (
        echo [错误] 安装依赖失败
        pause
        exit /b 1
    )
)
echo [OK] 依赖已安装

REM 启动选项
echo.
echo [4/4] 选择启动模式：
echo.
echo   [1] 启动系统托盘程序（推荐）
echo   [2] 启动FAY核心服务（调试）
echo   [3] 启动前端展示页面
echo   [4] 启动管理后台
echo   [5] 运行稳定性测试
echo   [6] 退出
echo.

set /p choice="请输入选项 (1-6): "

if "%choice%"=="1" goto start_tray
if "%choice%"=="2" goto start_fay
if "%choice%"=="3" goto start_frontend
if "%choice%"=="4" goto start_admin
if "%choice%"=="5" goto run_tests
if "%choice%"=="6" goto end

echo [错误] 无效选项
goto end

:start_tray
echo.
echo ============================================
echo 正在启动系统托盘程序...
echo ============================================
cd tray
start /min pythonw tray_app.py
echo.
echo 系统托盘程序已启动！
echo 请查看系统托盘区域（右下角）找到数字人图标
timeout /t 3 >nul
goto end

:start_fay
echo.
echo ============================================
echo 正在启动FAY核心服务...
echo ============================================
cd Fay
echo 服务将在 http://localhost:5000 启动
echo 按 Ctrl+C 停止服务
echo.
python fay.py
goto end

:start_frontend
echo.
echo ============================================
echo 正在启动前端展示页面...
echo ============================================
start http://localhost:5000/display
goto end

:start_admin
echo.
echo ============================================
echo 正在启动管理后台...
echo ============================================
start http://localhost:5000/admin
goto end

:run_tests
echo.
echo ============================================
echo 运行稳定性测试...
echo ============================================
cd tests
python stability_test.py
cd ..
pause
goto end

:end
echo.
echo 按任意键退出...
pause >nul
