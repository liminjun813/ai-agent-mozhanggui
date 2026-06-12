# 贡献指南

欢迎为膜掌柜贡献代码！🎉

## 快速开始

```bash
# 克隆项目
git clone https://github.com/doudou-coder/zhanggui.git
cd zhanggui

# 安装依赖
npm install

# 测试
npm test
```

## 提交规范

请用 [Conventional Commits](https://www.conventionalcommits.org/) 格式：

- `feat: 添加xxx功能`
- `fix: 修复xxx问题`
- `docs: 更新xxx文档`
- `refactor: 重构xxx代码`
- `test: 添加xxx测试`

## Pull Request 流程

1. Fork 项目
2. 创建特性分支 (`git checkout -b feat/amazing-feature`)
3. 提交改动 (`git commit -m 'feat: 添加xxx功能'`)
4. 推送到分支 (`git push origin feat/amazing-feature`)
5. 创建 Pull Request

## 项目结构

```
zhanggui/
├── cli.js              # 命令入口
├── commands/           # 各命令实现
├── lib/                # 核心库（配置、LLM）
├── mcp/                # MCP 服务
├── SKILL.md            # AI Agent 知识包
├── install.sh          # 一键安装脚本
└── package.json
```

## 添加新命令

1. 在 `commands/` 下创建 `your-command.js`
2. 导出 `register(program)`
3. 在 `cli.js` 里 `require()` 并调用
4. 跑 `node cli.js your-command --help` 验证

## 添加新 MCP 工具

1. 在 `mcp/server.js` 的 `TOOLS` 数组里加工具定义
2. 在 `executeTool()` 函数里加处理逻辑
3. 重启 MCP 服务，验证 `node cli.js mcp`

## 报告 Bug

请用 [Issue 模板](https://github.com/doudou-coder/zhanggui/issues/new) 提供：
- 复现步骤
- 期望行为
- 实际行为
- Node 版本 (`node --version`)
- OS 版本

## 行为准则

请友好、耐心、包容。我们都是来学习的。
