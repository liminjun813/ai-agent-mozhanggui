/**
 * 报表命令
 */
const chalk = require('chalk');
const Table = require('cli-table3');
const { loadData, formatDate } = require('../lib/config');

function generate(opts) {
  const orders = loadData('orders');
  const products = loadData('products');

  // 确定时间范围
  let from, to;
  const now = new Date();

  if (opts.from && opts.to) {
    from = new Date(opts.from);
    to = new Date(opts.to + ' 23:59:59');
  } else if (opts.daily) {
    from = new Date(now.toISOString().slice(0, 10) + 'T00:00:00');
    to = new Date(now.toISOString().slice(0, 10) + 'T23:59:59');
  } else if (opts.weekly) {
    from = new Date(now);
    from.setDate(from.getDate() - 7);
    to = now;
  } else if (opts.monthly) {
    from = new Date(now.getFullYear(), now.getMonth(), 1);
    to = now;
  } else {
    // 默认显示最近7天
    from = new Date(now);
    from.setDate(from.getDate() - 7);
    to = now;
  }

  const filteredOrders = orders.filter(o => {
    const d = new Date(o.createdAt);
    return d >= from && d <= to;
  });

  const totalSales = filteredOrders.reduce((s, o) => s + (o.total || 0), 0);
  const totalOrders = filteredOrders.length;
  const totalItems = filteredOrders.reduce((s, o) => s + o.items.reduce((si, item) => si + item.count, 0), 0);

  // 热门商品排行
  const itemCounts = {};
  filteredOrders.forEach(o => {
    o.items.forEach(item => {
      const key = item.name;
      itemCounts[key] = (itemCounts[key] || 0) + item.count;
    });
  });
  const hotItems = Object.entries(itemCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10);

  // 每日趋势
  const dailyMap = {};
  filteredOrders.forEach(o => {
    const day = o.createdAt.slice(0, 10);
    if (!dailyMap[day]) dailyMap[day] = { count: 0, total: 0 };
    dailyMap[day].count++;
    dailyMap[day].total += o.total || 0;
  });

  const reportTitle = opts.daily ? '📊 日报' : opts.weekly ? '📊 周报' : opts.monthly ? '📊 月报' : '📊 报表';

  console.log(chalk.cyan(`\n╔══════════════════════════════════╗`));
  console.log(chalk.cyan(`║     ${reportTitle}                    ║`));
  console.log(chalk.cyan(`╚══════════════════════════════════╝`));
  console.log(chalk.dim(`   ${formatDate(from.toISOString())} — ${formatDate(to.toISOString())}\n`));

  // 核心指标
  console.log(`  ${chalk.bold('📈 核心指标')}`);
  console.log(`    订单数:     ${chalk.bold(totalOrders)} 笔`);
  console.log(`    销售总额:   ¥${chalk.bold(totalSales.toFixed(2))}`);
  console.log(`    销售件数:   ${chalk.bold(totalItems)} 张膜`);
  console.log(`    客单价:     ¥${chalk.bold((totalOrders ? totalSales/totalOrders : 0).toFixed(2))}`);
  console.log();

  // 热门商品
  if (hotItems.length > 0) {
    console.log(`  ${chalk.bold('🔥 热销排行')}`);
    hotItems.forEach(([name, count], i) => {
      const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : '  ';
      console.log(`    ${medal} ${name} × ${count}`);
    });
    console.log();
  }

  // 每日趋势
  if (Object.keys(dailyMap).length > 0) {
    console.log(`  ${chalk.bold('📅 每日趋势')}`);
    Object.entries(dailyMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .forEach(([day, data]) => {
        const bar = '█'.repeat(Math.round((data.total / totalSales) * 30) || 1);
        console.log(`    ${day}  ${data.count}单 ¥${data.total.toFixed(0).padStart(6)}  ${chalk.cyan(bar)}`);
      });
    console.log();
  }

  // 库存概览
  const totalStock = products.reduce((s, p) => s + (p.stock || 0), 0);
  const lowStock = products.filter(p => (p.stock || 0) <= (p.safeStock || 5)).length;
  console.log(`  ${chalk.bold('📦 库存概览')}`);
  console.log(`    总库存:     ${totalStock} 件`);
  console.log(`    商品种类:   ${products.length} 种`);
  console.log(`    需补货:     ${lowStock > 0 ? chalk.yellow(lowStock + ' 项') : chalk.green('无')}`);
  console.log();
}

module.exports = { generate };
