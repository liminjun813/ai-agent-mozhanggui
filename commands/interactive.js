/**
 * 交互模式 - 像瑞幸 CLI 一样的 AI 对话
 * 配置 LLM 后可以直接自然语言操作库存、订单、报价
 */
const readline = require('readline');
const chalk = require('chalk');
const { askLLM, askLLMStream, getActiveModel } = require('../lib/llm');
const { getConfig, loadData, formatDate } = require('../lib/config');

const BANNER = `
╔══════════════════════════════════════╗
║          🛡️  膜掌柜               ║
║     手机钢化膜门店智能助手            ║
║                                      ║
║  命令: /exit 退出  /help 帮助        ║
║        /invent 查看库存              ║
║        /report 今日报表              ║
╚══════════════════════════════════════╝`;

const HELP_TEXT = `
📖 使用指南

  💬 直接说话，AI 帮你操作:
    "iPhone 16 Pro 的钢化膜还有吗"
    "今天卖了多少"
    "帮我记一单，客户小明贴了闪魔"
    "报价一下华为Mate 60的膜"

  🎯 斜杠命令:
    /invent        查看库存
    /report        今日报表
    /orders        最近订单
    /info          门店信息
    /price         报价列表
    /clear         清除对话历史
    /help          显示帮助
    /exit          退出

  ⚙️ 配置命令（终端执行，非对话中）:
    zhanggui models add --name deepseek --api-key sk-xxx
    zhanggui login
`;

// 店铺数据摘要，拼到每次提问里让 AI 知道当前状态
function getShopContext() {
  const products = loadData('products');
  const orders = loadData('orders');

  const lowStock = products.filter(p => (p.stock || 0) <= (p.safeStock || 5));
  const todayOrders = orders.filter(o => o.createdAt.slice(0, 10) === new Date().toISOString().slice(0, 10));
  const todayTotal = todayOrders.reduce((s, o) => s + (o.total || 0), 0);

  return `当前店铺数据摘要:
- 在售商品: ${products.length} 种
- 库存总量: ${products.reduce((s, p) => s + (p.stock || 0), 0)} 件
- 需补货: ${lowStock.length} 项
- 今日订单: ${todayOrders.length} 笔 ¥${todayTotal.toFixed(2)}`;
}

async function runInteractive(opts) {
  const model = getActiveModel();
  const hasLLM = opts.llm !== false && model !== null;

  console.log(chalk.cyan(BANNER));

  const config = getConfig();
  if (config.shop.name) {
    console.log(chalk.dim(`  门店: ${config.shop.name}  |  ${config.shop.address || ''}`));
  }

  if (hasLLM) {
    console.log(chalk.dim(`  模型: ${model.name} (${model.model || model.name})`));
    console.log(chalk.green('  ✓ AI 模式已就绪，输入需求即可帮你操作\n'));
  } else {
    console.log(chalk.yellow('\n  ⚠️  未配置 AI 模型，运行 zhanggui models add 配置后体验更佳'));
    console.log(chalk.dim('  当前仅支持斜杠命令\n'));
  }

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    prompt: chalk.cyan('zhanggui> ')
  });

  const contextMessages = [];

  rl.prompt();

  rl.on('line', async (line) => {
    const input = line.trim();
    
    // 空输入
    if (!input) { rl.prompt(); return; }

    // 退出
    if (input === '/exit' || input === 'exit') {
      console.log(chalk.cyan('\n👋 再见！\n'));
      rl.close();
      return;
    }

    // 帮助
    if (input === '/help' || input === 'help') {
      console.log(chalk.cyan(HELP_TEXT));
      rl.prompt();
      return;
    }

    // 清除历史
    if (input === '/clear') {
      contextMessages.length = 0;
      console.log(chalk.green('  ✓ 对话历史已清除\n'));
      rl.prompt();
      return;
    }

    // 本地命令 - 不用 AI
    if (input === '/invent' || input === '库存') {
      const { list } = require('./inventory');
      list({});
      rl.prompt();
      return;
    }

    if (input === '/report' || input === '报表') {
      const { generate } = require('./report');
      generate({ daily: true });
      rl.prompt();
      return;
    }

    if (input === '/orders' || input === '订单') {
      const { list } = require('./order');
      list({ limit: 10 });
      rl.prompt();
      return;
    }

    if (input === '/info') {
      const shopCmd = require('./shop');
      shopCmd.info({});
      rl.prompt();
      return;
    }

    if (input === '/price') {
      const { query } = require('./price');
      query({});
      rl.prompt();
      return;
    }

    // AI 对话模式
    if (!hasLLM) {
      console.log(chalk.yellow('  ⚠️  需要先配置 AI 模型才能对话'));
      console.log(chalk.dim('  终端执行: zhanggui models add --name deepseek --api-key sk-xxx\n'));
      rl.prompt();
      return;
    }

    // 加店铺上下文
    const shopContext = getShopContext();
    const messageWithContext = `${shopContext}\n\n用户提问: ${input}\n\n请基于上述数据回答用户。如果需要创建订单，请说明订单内容让用户确认。`;
    
    console.log(chalk.dim('  🤖 AI思考中...\n'));

    const result = await askLLM(messageWithContext, contextMessages);
    
    if (result.error) {
      console.log(chalk.red(`  ⚠️  ${result.error}\n`));
    } else {
      console.log(`  ${result.reply}\n`);
      if (result.usage) {
        console.log(chalk.dim(`  消耗: ${result.usage}\n`));
      }
      // 保存上下文
      contextMessages.push({ role: 'user', content: input });
      contextMessages.push({ role: 'assistant', content: result.reply });
    }

    rl.prompt();
  });

  rl.on('close', () => {
    process.exit(0);
  });
}

module.exports = { runInteractive };
