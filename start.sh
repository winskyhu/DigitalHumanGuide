#!/bin/bash

# 展厅数字人讲解员系统启动脚本

echo "=================================="
echo "展厅数字人讲解员系统启动"
echo "=================================="

# 获取脚本所在目录
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

# 检查Python环境
echo "[1/4] 检查Python环境..."
if ! command -v python3 &> /dev/null; then
    echo "错误: 未找到Python3，请先安装Python 3.12"
    exit 1
fi

PYTHON_VERSION=$(python3 --version | grep -oP '\d+\.\d+')
echo "Python版本: $PYTHON_VERSION"

# 检查Node环境
echo "[2/4] 检查Node.js环境..."
if ! command -v node &> /dev/null; then
    echo "错误: 未找到Node.js，请先安装Node.js 18+"
    exit 1
fi

NODE_VERSION=$(node --version)
echo "Node.js版本: $NODE_VERSION"

# 启动FAY后端服务
echo "[3/4] 启动FAY后端服务..."
cd "$SCRIPT_DIR/Fay"

# 检查虚拟环境
if [ ! -d "venv" ]; then
    echo "创建Python虚拟环境..."
    python3 -m venv venv
fi

# 激活虚拟环境
source venv/bin/activate 2>/dev/null || source venv/Scripts/activate 2>/dev/null

# 检查依赖
if ! python -c "import flask" 2>/dev/null; then
    echo "安装Python依赖..."
    pip install -r requirements.txt
fi

# 复制配置文件
if [ ! -f "system.conf" ]; then
    echo "复制配置文件..."
    cp ../config/system.conf system.conf 2>/dev/null || cp system.conf.bak system.conf 2>/dev/null
fi

# 启动FAY服务（后台）
echo "启动FAY服务..."
python main.py start --daemon &
FAY_PID=$!
echo "FAY服务PID: $FAY_PID"

# 等待FAY启动
sleep 3

# 启动前端服务
echo "[4/4] 启动前端展示服务..."
cd "$SCRIPT_DIR/frontend"

# 检查npm依赖
if [ ! -d "node_modules" ]; then
    echo "安装Node依赖..."
    npm install
fi

# 构建前端
echo "构建前端..."
npm run build

# 启动静态服务器
echo "启动前端服务..."
npx serve dist -p 8080 &
FRONTEND_PID=$!
echo "前端服务PID: $FRONTEND_PID"

echo ""
echo "=================================="
echo "服务启动完成！"
echo "=================================="
echo "展示页面: http://localhost:8080"
echo "管理后台: http://localhost:5000"
echo "配置页面: http://localhost:8080/config.html"
echo "=================================="
echo ""
echo "按 Ctrl+C 停止所有服务"

# 等待中断
trap "echo '正在停止服务...'; kill $FAY_PID $FRONTEND_PID 2>/dev/null; exit 0" INT
wait