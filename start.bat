@echo off
chcp 65001 >nul
echo ======================================
echo 展厅数字人讲解员系统启动
echo ======================================
echo.

set SCRIPT_DIR=%~dp0
cd /d "%SCRIPT_DIR%"

:: 检查Python环境
echo [1/4] 检查Python环境...
python --version >nul 2>&1
if errorlevel 1 (
    echo 错误: 未找到Python，请先安装Python 3.12
    pause
    exit /b 1
)
python --version

:: 检查Node环境
echo.
echo [2/4] 检查Node.js环境...
node --version >nul 2>&1
if errorlevel 1 (
    echo 错误: 未找到Node.js，请先安装Node.js 18+
    pause
    exit /b 1
)
node --version

:: 启动FAY后端服务
echo.
echo [3/4] 启动FAY后端服务...
cd "Fay"
call venv\Scripts\activate.bat

:: 复制配置文件
if not exist "system.conf" (
    echo 复制配置文件...
    copy "..\config\system.conf" "system.conf" >nul 2>&1
    if errorlevel 1 copy "system.conf.bak" "system.conf" >nul 2>&1
)

:: 启动FAY服务（新窗口）
echo 启动FAY服务...
start "FAY后端服务" cmd /k "call venv\Scripts\activate.bat && python main.py start"

:: 等待FAY启动
timeout /t 3 /nobreak >nul

:: 启动前端服务
echo.
echo [4/4] 启动前端展示服务...
cd "..\frontend"

:: 启动开发服务器（新窗口）
echo 启动前端服务...
start "前端展示服务" cmd /k "npm run dev"

echo.
echo ======================================
echo 服务启动完成！
echo ======================================
echo.
echo 展示页面: http://localhost:8080
echo 管理后台: http://localhost:5000
echo 配置页面: http://localhost:8080/config.html
echo.
echo 请在新打开的窗口中查看服务运行状态
echo.
pause