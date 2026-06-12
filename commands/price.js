/**
 * 报价查询命令
 */
const chalk = require('chalk');
const { loadData } = require('../lib/config');

function query(opts) {
  let products = loadData('products');

  if (opts.brand) products = products.filter(p => p.brand.includes(opts.brand));
  if (opts.model) products = products.filter(p => p.model.includes(opts.model));
  if (opts.type) products = products.filter(p => p.type.includes(opts.type));

  if (products.length === 0) {
    console.log(chalk.yellow('\n📭 没有匹配的报价信息\n'));
    return;
  }

  console.log(chalk.cyan('\n💰 报价单\n'));
  products.forEach(p => {
    const sellPrice = p.sellPrice || '待定价';
    const costPrice = p.costPrice ? `进价¥${p.costPrice}` : '';
    const profit = p.sellPrice && p.costPrice ? `利润¥${(p.sellPrice - p.costPrice).toFixed(2)}` : '';
    console.log(`  ${chalk.bold(p.brand)} ${p.type}`);
    console.log(`    机型: ${p.model}${p.color ? ' ('+p.color+')' : ''}`);
    console.log(`    售价: ¥${sellPrice}  ${costPrice ? chalk.dim(costPrice) : ''}  ${profit ? chalk.green(profit) : ''}`);
    console.log(`    库存: ${p.stock}`);
    console.log();
  });
}

module.exports = { query };
