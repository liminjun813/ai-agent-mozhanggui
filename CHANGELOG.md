# 变更日志

## [1.0.0] - 2026-06-13

### 🎉 首次发布
- 项目改名为「膜掌柜」(zhanggui)，原名 mobao-cli
- 命令、数据目录、安装路径全部统一为 `zhanggui`
- 完整 CLI 命令集：login / invent / order / report / price / models / chat
- 7 个 MCP 工具，可被 Claude / Cursor / WorkBuddy 等 AI Agent 调用
- SKILL.md 知识包，可导入 WorkBuddy 学习业务
- 三层架构：CLI 层 + MCP 层 + Skill 层
- 零数据库依赖，数据存在 `~/.zhanggui/`

### 🔧 重命名修复
- lib/config.js: 数据目录 `~/.zhanggui/`
- install.sh: 安装目录 `~/.膜掌柜/`
- package.json: bin 字段 `zhanggui`
- 所有 39 处 mobao 残留全部清除

### 📝 文档
- 新增 LICENSE (MIT)
- 新增 CHANGELOG.md
- 完善 .gitignore
- 完善 package.json 元信息 (author / repository / keywords / license)
