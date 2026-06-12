#!/usr/bin/env bash
# 膜掌柜 安装脚本（macOS / Linux）
# 仿瑞幸 CLI 安装架构
# 使用方法:
#   curl -fsSL https://你的服务器/install | bash
set -euo pipefail

RED='\033[0;31m'
GREEN='\033[0;32m'
CYAN='\033[0;36m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo ""
echo -e "${CYAN}╔══════════════════════════════════╗${NC}"
echo -e "${CYAN}║   🛡️ 膜掌柜 安装程序           ║${NC}"
echo -e "${CYAN}║   手机钢化膜门店智能 CLI            ║${NC}"
echo -e "${CYAN}╚══════════════════════════════════╝${NC}"
echo ""

# 检测系统
OS="$(uname -s)"
ARCH="$(uname -m)"

echo -e "  系统: ${OS} ${ARCH}"

# 检测 Node.js
if command -v node &>/dev/null; then
    NODE_VERSION=$(node -v)
    echo -e "  Node: ${NODE_VERSION}"
else
    echo -e "${RED}  ✗ 未安装 Node.js${NC}"
    echo -e "${YELLOW}  请先安装 Node.js: https://nodejs.org/${NC}"
    exit 1
fi

# 检测 npm
if command -v npm &>/dev/null; then
    echo -e "  npm:  $(npm -v)"
else
    echo -e "${RED}  ✗ 未安装 npm${NC}"
    exit 1
fi

INSTALL_DIR="${HOME}/.膜掌柜"
BIN_DIR="${HOME}/.local/bin"

# 创建目录
mkdir -p "${INSTALL_DIR}"
mkdir -p "${BIN_DIR}"

echo ""
echo -e "${CYAN}  📦 正在下载 膜掌柜...${NC}"

# 这里在实际部署时填写你的服务器地址
# 本地安装直接复制项目文件
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
if [ -f "${SCRIPT_DIR}/package.json" ]; then
    cp -r "${SCRIPT_DIR}/"* "${INSTALL_DIR}/"
    echo -e "${GREEN}  ✓ 本地文件复制完成${NC}"
else
    echo -e "${YELLOW}  ⚠️  未找到本地文件，尝试从远程下载...${NC}"
    # 远程下载逻辑（部署服务器后启用）
    # curl -fsSL https://你的服务器/膜掌柜.tar.gz | tar xz -C "${INSTALL_DIR}"
    echo -e "${RED}  请先克隆或复制项目到 ${INSTALL_DIR}${NC}"
    exit 1
fi

# 安装依赖
echo ""
echo -e "${CYAN}  📦 正在安装依赖...${NC}"
cd "${INSTALL_DIR}"
npm install --production 2>&1 | while read line; do :; done
echo -e "${GREEN}  ✓ 依赖安装完成${NC}"

# 创建链接
ln -sf "${INSTALL_DIR}/cli.js" "${BIN_DIR}/zhanggui"
chmod +x "${BIN_DIR}/zhanggui"

# 检查 PATH
if [[ ":$PATH:" != *":${BIN_DIR}:"* ]]; then
    SHELL_CONFIG="${HOME}/.zshrc"
    if [ -f "${HOME}/.bashrc" ]; then
        SHELL_CONFIG="${HOME}/.bashrc"
    fi
    echo "export PATH=\"\$PATH:${BIN_DIR}\"" >> "${SHELL_CONFIG}"
    echo -e "${YELLOW}  ⚠️ 已将 ${BIN_DIR} 添加到 PATH${NC}"
    echo -e "${YELLOW}  请运行: source ${SHELL_CONFIG}${NC}"
fi

echo ""
echo -e "${GREEN}  ✅ 膜掌柜 安装成功！${NC}"
echo ""
echo -e "  快速开始:"
echo -e "    ${CYAN}zhanggui${NC}                进入交互模式"
echo -e "    ${CYAN}zhanggui login${NC}          配置门店信息"
echo -e "    ${CYAN}zhanggui invent ls${NC}      查看库存"
echo -e "    ${CYAN}zhanggui invent add -b 品牌 -m \"机型\" -t 类型${NC}  添加入库"
echo -e "    ${CYAN}zhanggui mcp${NC}            启动 MCP 服务（供 AI Agent 调用）"
echo ""
echo -e "  💡 配置 AI 模型后体验更佳:"
echo -e "    ${CYAN}zhanggui models add --name deepseek --api-key sk-xxx${NC}"
echo ""

# 添加 MCP 配置到 Claude/Cursor 等工具
echo -e "${YELLOW}  配置 AI Agent 连接 MCP:${NC}"
echo ""
echo -e "  在 Claude Desktop / Cursor / WorkBuddy 中添加 MCP server:"
echo -e "    ${CYAN}{\"mcpServers\": {\"zhanggui\": {\"url\": \"http://localhost:3456/mcp\"}}}${NC}"
echo ""
echo -e "  或者直接运行: ${CYAN}zhanggui mcp${NC} 启动独立的 MCP 服务"
echo ""
echo -e "${GREEN}  祝你生意兴隆！🛡️${NC}"
echo ""
