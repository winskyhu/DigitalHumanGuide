@echo off
chcp 65001 >nul
title 数字人讲解员系统 - 安装程序

REM ============================================
REM 数字人讲解员系统 - Windows安装脚本
REM Digital Human Guide System Installer
REM ============================================

echo.
echo ============================================
echo    数字人讲解员系统 - 安装程序
echo ============================================
echo.
echo 本程序将帮助您安装和配置数字人讲解员系统
echo.

REM 检查管理员权限
echo [1/6] 检查管理员权限...
net session >nul 2>&1
if errorlevel 1 (
    echo [警告] 建议以管理员身份运行以获得最佳体验
    echo [提示] 右键点击此文件，选择"以管理员身份运行"
    echo.
    choice /C YN /M "是否继续"
    if errorlevel 2 exit /b 1
)

REM 检查Python环境
echo.
echo [2/6] 检查Python环境...
python --version >nul 2>&1
if errorlevel 1 (
    echo [错误] 未找到Python！
    echo.
    echo 请按以下步骤安装Python：
    echo   1. 访问 https://www.python.org/downloads/
    echo   2. 下载Python 3.8或更高版本
    echo   3. 安装时勾选 "Add Python to PATH"
    echo   4. 重新运行此安装程序
    echo.
    start https://www.python.org/downloads/
    pause
    exit /b 1
)

for /f "tokens=*" %%a in ('python --version') do set PYTHON_VERSION=%%a
echo [OK] 找到 %PYTHON_VERSION%

REM 创建虚拟环境
echo.
echo [3/6] 创建虚拟环境...
if exist "venv" (
    echo [信息] 虚拟环境已存在，跳过创建
) else (
    echo [信息] 正在创建虚拟环境...
    python -m venv venv
    if errorlevel 1 (
        echo [错误] 创建虚拟环境失败
        pause
        exit /b 1
    )
    echo [OK] 虚拟环境创建成功
)

REM 激活虚拟环境并安装依赖
echo.
echo [4/6] 安装依赖包...
call venv\Scripts\activate.bat

REM 升级pip
python -m pip install --upgrade pip

REM 安装依赖
echo [信息] 正在安装依赖包（可能需要几分钟）...
pip install -r requirements.txt
if errorlevel 1 (
    echo [错误] 安装依赖失败
    pause
    exit /b 1
)
echo [OK] 依赖安装完成

REM 创建必要的目录
echo.
echo [5/6] 创建系统目录...
if not exist "logs" mkdir logs
if not exist "data" mkdir data
if not exist "temp" mkdir temp
echo [OK] 目录创建完成

REM 配置系统托盘开机启动
echo.
echo [6/6] 配置开机启动...
echo [信息] 配置系统托盘程序开机启动...

REM 创建启动项（使用快捷方式）
set STARTUP_FOLDER=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup
set SHORTCUT_NAME=数字人讲解员系统.lnk

REM 使用PowerShell创建快捷方式
powershell -Command "$WshShell = New-Object -comObject WScript.Shell; $Shortcut = $WshShell.CreateShortcut('%STARTUP_FOLDER%\%SHORTCUT_NAME%'); $Shortcut.TargetPath = '%CD%\launcher.bat'; $Shortcut.WorkingDirectory = '%CD%'; $Shortcut.IconLocation = '%CD%\tray\icon.png'; $Shortcut.Save()"

echo [OK] 开机启动配置完成

REM 安装完成
echo.
echo ============================================
echo    安装完成！
echo ============================================
echo.
echo 安装摘要：
echo   - Python环境: %PYTHON_VERSION%
echo   - 虚拟环境: %CD%\venv
echo   - 日志目录: %CD%\logs
echo   - 开机启动: 已配置
echo.
echo 使用说明：
echo   1. 双击 launcher.bat 启动系统
echo   2. 选择 [1] 启动系统托盘程序
echo   3. 在系统托盘找到数字人图标进行管理
echo   4. 浏览器访问 http://localhost:5000/display 查看展示页面
echo.
echo 快捷方式：
echo   - 展示页面: http://localhost:5000/display
echo   - 管理后台: http://localhost:5000/admin
echo.

choice /C YN /M "是否立即启动系统"
if errorlevel 2 goto end

start launcher.bat

:end
echo.
echo 按任意键退出安装程序...
pause >nul
