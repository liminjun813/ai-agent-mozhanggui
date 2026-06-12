#!/usr/bin/env node
/**
 * 膜掌柜 - 手机膜门店智能 CLI
 * 模仿瑞幸 CLI 架构，专为手机钢化膜门店打造
 * 
 * 架构：
 *   CLI 层  → 终端交互（库存、订单、报价）
 *   MCP 层  → AI Agent 标准接口（让任意 AI 能操作业务）
 *   Skill层 → 可导入 AI 助手的知识包
 * 
 * 使用方式：
 *   zhanggui                       → 交互模式（像瑞幸一样对话）
 *   zhanggui invent ls             → 查看库存
 *   zhanggui order new             → 创建订单
 *   zhanggui login                 → 登录/配置
 *   zhanggui models                → 配置 LLM
 *   zhanggui --help                → 帮助
 */

const { program } = require('commander');
const chalk = require('chalk');
const pkg = require('./package.json');
const { ensureConfig } = require('./lib/config');
const { runInteractive } = require('./commands/interactive');

// Commander 兼容处理
function parseCount(val) { const n = parseInt(val); return isNaN(n) ? 1 : n; }
function parsePrice(val) { const n = parseFloat(val); return isNaN(n) ? 0 : n; }

// 先确保配置目录存在
ensureConfig();

program
  .name('zhanggui')
  .description(chalk.cyan('🛡️ 手机钢化膜门店智能 CLI — 库存·订单·报价·AI助手'))
  .version(pkg.version);

// ─── 登录 / 配置 ────────────────────────────────
program
  .command('login')
  .description('登录并绑定店铺账号')
  .action(() => require('./commands/login')().catch(e => console.error(chalk.red('✗', e.message))));

// ─── LLM 模型管理 ────────────────────────────────
const modelsCmd = program
  .command('models')
  .description('管理 LLM 模型配置（自备 API Key）');

modelsCmd
  .command('add')
  .description('添加一个 LLM 模型')
  .requiredOption('--name <name>', '模型名称（如 deepseek）')
  .option('--base-url <url>', 'API 地址', 'https://api.deepseek.com/v1')
  .option('--model <model>', '模型名', 'deepseek-chat')
  .requiredOption('--api-key <key>', '你的 API Key')
  .option('--set-active', '设为当前使用')
  .action((opts) => require('./commands/models').addModel(opts));

modelsCmd
  .command('list')
  .description('列出已配置的模型')
  .action(() => require('./commands/models').listModels());

modelsCmd
  .command('set')
  .description('切换当前使用的模型')
  .requiredOption('--name <name>', '模型名称')
  .action((opts) => require('./commands/models').setActive(opts));

modelsCmd
  .command('remove')
  .description('删除一个模型配置')
  .requiredOption('--name <name>', '模型名称')
  .action((opts) => require('./commands/models').removeModel(opts));

// ─── 库存管理 ────────────────────────────────────
const inventCmd = program
  .command('invent')
  .alias('i')
  .description('库存管理');

inventCmd
  .command('ls')
  .description('列出所有库存商品')
  .option('-b, --brand <brand>', '按品牌筛选')
  .option('-m, --model <model>', '按机型筛选')
  .option('-l, --low', '只显示低库存（<安全库存）')
  .action((opts) => require('./commands/inventory').list(opts));

inventCmd
  .command('add')
  .description('添加入库')
  .requiredOption('-b, --brand <brand>', '品牌')
  .requiredOption('-m, --model <model>', '适用机型')
  .requiredOption('-t, --type <type>', '类型（钢化膜/UV膜/水凝膜/AR膜）')
  .option('-c, --count <n>', '数量', parseCount, 1)
  .option('-p, --price <price>', '进货单价', parsePrice)
  .option('--color <color>', '颜色/版本')
  .option('-n, --note <note>', '备注')
  .action((opts) => require('./commands/inventory').add(opts));

inventCmd
  .command('out')
  .description('出库/消耗')
  .requiredOption('-i, --id <id>', '商品 ID')
  .requiredOption('-c, --count <n>', '消耗数量', parseCount)
  .option('-r, --reason <reason>', '出库原因（销售/损耗/赠送）', '销售')
  .action((opts) => require('./commands/inventory').out(opts));

inventCmd
  .command('set-safe')
  .description('设置安全库存阈值')
  .requiredOption('-i, --id <id>', '商品 ID')
  .requiredOption('-s, --safe <n>', '安全库存数量', parseCount)
  .action((opts) => require('./commands/inventory').setSafe(opts));

// ─── 订单管理 ────────────────────────────────────
const orderCmd = program
  .command('order')
  .alias('o')
  .description('订单管理');

orderCmd
  .command('new')
  .description('新建订单')
  .option('-c, --customer <name>', '客户名')
  .option('-p, --phone <phone>', '客户电话')
  .action((opts) => require('./commands/order').newOrder(opts));

orderCmd
  .command('list')
  .description('订单列表')
  .option('--today', '今日订单')
  .option('--status <status>', '按状态筛选（待处理/已完成/已取消）')
  .option('-l, --limit <n>', '显示条数', parseCount, 20)
  .action((opts) => require('./commands/order').list(opts));

orderCmd
  .command('detail')
  .description('订单详情')
  .requiredOption('-i, --id <id>', '订单 ID')
  .action((opts) => require('./commands/order').detail(opts));

orderCmd
  .command('status')
  .description('更新订单状态')
  .requiredOption('-i, --id <id>', '订单 ID')
  .requiredOption('-s, --status <status>', '新状态')
  .action((opts) => require('./commands/order').updateStatus(opts));

// ─── 报价 ────────────────────────────────────────
program
  .command('price')
  .description('查询/生成报价')
  .option('-b, --brand <brand>', '品牌')
  .option('-m, --model <model>', '机型')
  .option('-t, --type <type>', '膜类型')
  .action((opts) => require('./commands/price').query(opts));

// ─── 报表 ────────────────────────────────────────
program
  .command('report')
  .description('生成报表')
  .option('--daily', '日报')
  .option('--weekly', '周报')
  .option('--monthly', '月报')
  .option('-f, --from <date>', '开始日期')
  .option('-t, --to <date>', '结束日期')
  .action((opts) => require('./commands/report').generate(opts));

// ─── 门店信息 ──────────────────────────────────────
program
  .command('info')
  .description('查看/修改门店信息')
  .option('--set', '修改门店信息')
  .option('--name <name>', '门店名称')
  .option('--address <address>', '门店地址')
  .option('--phone <phone>', '门店电话')
  .action((opts) => require('./commands/shop').info(opts));

// ─── 交互模式（默认） ────────────────────────────
program
  .command('chat')
  .alias('c')
  .description('AI 对话模式（需配置 LLM）')
  .option('--no-llm', '不使用 AI，纯命令模式')
  .action((opts) => runInteractive(opts));

// ─── 导出 MCP ────────────────────────────────────
program
  .command('mcp')
  .description('启动 MCP 服务器（让 AI Agent 调用本店业务）')
  .option('-p, --port <port>', '端口号', '3456')
  .action((opts) => require('./mcp/server').start(opts));

// ─── 无命令时进入交互模式 ────────────────────────
if (process.argv.length === 2) {
  runInteractive({ llm: true });
} else {
  program.parse(process.argv);
}
