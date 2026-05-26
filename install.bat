@echo off
chcp 65001 >nul
echo ======================================
echo 展厅数字人讲解员系统 - 安装脚本
echo ======================================
echo.

set SCRIPT_DIR=%~dp0
cd /d "%SCRIPT_DIR%"

echo [1/5] 检查Python环境...
python --version >nul 2>&1
if errorlevel 1 (
    echo 错误: 未找到Python，请先安装Python 3.12
    pause
    exit /b 1
)
python --version

echo.
echo [2/5] 检查Node.js环境...
node --version >nul 2>&1
if errorlevel 1 (
    echo 错误: 未找到Node.js，请先安装Node.js 18+
    pause
    exit /b 1
)
node --version

echo.
echo [3/5] 安装FAY依赖...
cd "Fay"
if not exist "venv" (
    echo 创建虚拟环境...
    python -m venv venv
)
call venv\Scripts\activate.bat
pip install -r requirements.txt
if errorlevel 1 (
    echo 安装FAY依赖失败
    pause
    exit /b 1
)

echo.
echo [4/5] 安装前端依赖...
cd "..\frontend"
npm install
if errorlevel 1 (
    echo 安装前端依赖失败
    pause
    exit /b 1
)

echo.
echo [5/5] 构建前端...
npm run build
if errorlevel 1 (
    echo 构建前端失败
    pause
    exit /b 1
)

echo.
echo ======================================
echo 安装完成！
echo ======================================
echo.
echo 请编辑 config/system.conf 配置您的模型信息
echo.
echo 运行 start.bat 启动系统
echo.
pause