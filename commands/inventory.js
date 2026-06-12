/**
 * 库存管理命令
 */
const chalk = require('chalk');
const Table = require('cli-table3');
const { loadData, saveData, generateId, timestamp, formatDate } = require('../lib/config');

function list(opts) {
  let products = loadData('products');

  if (opts.brand) {
    products = products.filter(p => p.brand.includes(opts.brand));
  }
  if (opts.model) {
    products = products.filter(p => p.model.includes(opts.model));
  }
  if (opts.low) {
    products = products.filter(p => (p.stock || 0) <= (p.safeStock || 5));
  }

  if (products.length === 0) {
    console.log(chalk.yellow('\n📭 没有找到匹配的商品'));
    if (opts.low) {
      console.log(chalk.dim('  暂无低库存商品，库存健康 ✓'));
    } else {
      console.log(chalk.dim('  添加一个: zhanggui invent add -b 品牌 -m "机型" -t 类型\n'));
    }
    return;
  }

  // 按品牌分组
  const groups = {};
  products.forEach(p => {
    if (!groups[p.brand]) groups[p.brand] = [];
    groups[p.brand].push(p);
  });

  console.log(chalk.cyan(`\n📦 库存总览 (共 ${products.length} 项)\n`));

  Object.entries(groups).forEach(([brand, items]) => {
    console.log(chalk.bold(`  ${brand}:`));
    items.forEach(p => {
      const status = (p.stock || 0) <= (p.safeStock || 5)
        ? chalk.red(`⚠️ 低`)
        : chalk.green(`✓ ${p.stock}`);
      console.log(`    ${chalk.dim(p.id.slice(-6))} ${p.type} | ${p.model}${p.color ? ' ('+p.color+')' : ''} | 库存: ${status}${p.safeStock ? ' / 安全线:'+p.safeStock : ''} | 进价:¥${p.costPrice || '?'} | 售价:¥${p.sellPrice || '?'}`);
    });
    console.log();
  });

  // 低库存提醒
  const lowItems = products.filter(p => (p.stock || 0) <= (p.safeStock || 5));
  if (lowItems.length > 0 && !opts.low) {
    console.log(chalk.yellow(`⚠️  ${lowItems.length} 项商品库存偏低，运行 zhanggui invent -l 查看详情\n`));
  }
}

function add(opts) {
  const products = loadData('products');

  const product = {
    id: generateId(),
    brand: opts.brand,
    model: opts.model,
    type: opts.type,
    color: opts.color || '',
    stock: opts.count,
    safeStock: 5,
    costPrice: opts.price || null,
    sellPrice: null,
    createdAt: timestamp(),
    updatedAt: timestamp(),
    note: opts.note || ''
  };

  products.push(product);
  saveData('products', products);

  console.log(chalk.green(`\n✅ 入库成功`));
  console.log(`   ${chalk.bold(opts.brand)} ${opts.type}（${opts.model}${opts.color ? ' '+opts.color : ''}）× ${opts.count}`);
  console.log(`   ID: ${chalk.dim(product.id)}\n`);
}

function out(opts) {
  const products = loadData('products');
  const idx = products.findIndex(p => p.id === opts.id || p.id.endsWith(opts.id));
  if (idx === -1) {
    console.log(chalk.red(`\n✗ 未找到商品 ID: ${opts.id}\n`));
    return;
  }

  const p = products[idx];
  if ((p.stock || 0) < opts.count) {
    console.log(chalk.red(`\n✗ 库存不足！当前库存: ${p.stock}，需要: ${opts.count}\n`));
    return;
  }

  p.stock -= opts.count;
  p.updatedAt = timestamp();
  saveData('products', products);

  // 记录出库
  const logs = loadData('stockLogs');
  logs.push({
    id: generateId(),
    productId: p.id,
    count: opts.count,
    reason: opts.reason,
    timestamp: timestamp()
  });
  saveData('stockLogs', logs);

  console.log(chalk.green(`\n✅ 出库成功`));
  console.log(`   ${chalk.bold(p.brand)} ${p.type}（${p.model}） × ${opts.count} | 原因: ${opts.reason}`);
  console.log(`   剩余库存: ${p.stock}\n`);

  if (p.stock <= p.safeStock) {
    console.log(chalk.yellow(`⚠️  库存已低于安全线 (${p.safeStock})，建议补货！\n`));
  }
}

function setSafe(opts) {
  const products = loadData('products');
  const idx = products.findIndex(p => p.id === opts.id || p.id.endsWith(opts.id));
  if (idx === -1) {
    console.log(chalk.red(`\n✗ 未找到商品 ID: ${opts.id}\n`));
    return;
  }
  products[idx].safeStock = opts.safe;
  products[idx].updatedAt = timestamp();
  saveData('products', products);
  console.log(chalk.green(`\n✅ 安全库存已设为 ${opts.safe}\n`));
}

module.exports = { list, add, out, setSafe };
