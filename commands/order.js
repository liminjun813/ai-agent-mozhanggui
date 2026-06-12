/**
 * 订单管理命令
 */
const chalk = require('chalk');
const Table = require('cli-table3');
const inquirer = require('inquirer');
const { loadData, saveData, generateId, timestamp, formatDate } = require('../lib/config');

async function newOrder(opts) {
  const products = loadData('products');
  
  // 先选客户信息
  const customer = opts.customer || opts.phone
    ? { name: opts.customer || '未知客户', phone: opts.phone || '' }
    : await inquirer.prompt([
        { type: 'input', name: 'name', message: '客户姓名:' },
        { type: 'input', name: 'phone', message: '客户电话:' }
      ]);

  if (products.length === 0) {
    console.log(chalk.yellow('\n⚠️  库存为空，请先添加商品'));
    console.log(chalk.dim('  zhanggui invent add -b 品牌 -m "机型" -t 类型\n'));
    return;
  }

  // 选商品
  const choices = products.filter(p => (p.stock || 0) > 0).map(p => ({
    name: `${p.brand} ${p.type} (${p.model}) ${p.color ? p.color : ''} - ¥${p.sellPrice || '?'} [库存:${p.stock}]`,
    value: p.id
  }));

  if (choices.length === 0) {
    console.log(chalk.red('\n⚠️  所有商品库存为0，无法下单\n'));
    return;
  }

  const { productId } = await inquirer.prompt([
    { type: 'list', name: 'productId', message: '选择商品:', choices }
  ]);

  const product = products.find(p => p.id === productId);

  const { count } = await inquirer.prompt([
    { type: 'number', name: 'count', message: '数量:', default: 1, validate: v => v > 0 }
  ]);

  const { price } = await inquirer.prompt([
    { type: 'number', name: 'price', message: '实收金额(¥):', default: product.sellPrice || 0 }
  ]);

  const { service } = await inquirer.prompt([
    { type: 'list', name: 'service', message: '服务方式:', choices: ['到店贴膜', '外卖配送', '到店自取'], default: '到店贴膜' }
  ]);

  // 扣减库存
  if ((product.stock || 0) < count) {
    console.log(chalk.red(`\n✗ 库存不足！当前: ${product.stock}，需要: ${count}\n`));
    return;
  }
  product.stock -= count;

  // 创建订单
  const orders = loadData('orders');
  const order = {
    id: generateId(),
    customer: customer.name,
    phone: customer.phone,
    items: [{ productId: product.id, name: `${product.brand} ${product.type}(${product.model})`, count, price }],
    total: price * count,
    service,
    status: '已完成',
    createdAt: timestamp(),
    updatedAt: timestamp(),
    note: ''
  };

  orders.push(order);
  saveData('orders', orders);
  saveData('products', products);

  console.log(chalk.green(`\n✅ 订单已创建！`));
  console.log(`   ${chalk.bold('订单号:')} #${order.id.slice(-8).toUpperCase()}`);
  console.log(`   ${chalk.bold('客户:')} ${customer.name} ${customer.phone ? '| '+customer.phone : ''}`);
  console.log(`   ${chalk.bold('商品:')} ${product.brand} ${product.type}(${product.model}) × ${count}`);
  console.log(`   ${chalk.bold('金额:')} ¥${order.total}`);
  console.log(`   ${chalk.bold('方式:')} ${service}`);
  console.log(`   ${chalk.bold('时间:')} ${formatDate(order.createdAt)}\n`);
}

function list(opts) {
  let orders = loadData('orders');

  if (opts.today) {
    const today = new Date().toISOString().slice(0, 10);
    orders = orders.filter(o => o.createdAt.slice(0, 10) === today);
  }
  if (opts.status) {
    orders = orders.filter(o => o.status === opts.status);
  }

  orders.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  orders = orders.slice(0, opts.limit);

  if (orders.length === 0) {
    console.log(chalk.yellow('\n📭 没有找到订单\n'));
    return;
  }

  const total = orders.reduce((s, o) => s + (o.total || 0), 0);
  const count = orders.length;

  console.log(chalk.cyan(`\n📋 订单列表 (${count}笔，合计 ¥${total.toFixed(2)})`));
  if (opts.today) console.log(chalk.dim('   今日订单'));
  console.log();

  orders.forEach(o => {
    console.log(`  ${chalk.dim('#' + o.id.slice(-8).toUpperCase())} ${chalk.bold(o.customer)} ${o.phone ? '| ' + o.phone : ''}`);
    o.items.forEach(item => {
      console.log(`    ${item.count}× ${item.name}  ¥${(item.price * item.count).toFixed(2)}`);
    });
    console.log(`    ${chalk.dim(formatDate(o.createdAt))} | ${o.service} | ${statusBadge(o.status)}`);
    console.log();
  });
}

function detail(opts) {
  const orders = loadData('orders');
  const order = orders.find(o => o.id === opts.id || o.id.endsWith(opts.id));
  if (!order) {
    console.log(chalk.red(`\n✗ 未找到订单: ${opts.id}\n`));
    return;
  }

  console.log(chalk.cyan(`\n📄 订单详情 #${order.id.slice(-8).toUpperCase()}\n`));
  console.log(`  ${chalk.bold('客户:')} ${order.customer}`);
  console.log(`  ${chalk.bold('电话:')} ${order.phone || '未留'}`);
  console.log(`  ${chalk.bold('商品:')}`);
  order.items.forEach(item => {
    console.log(`    ${item.count}× ${item.name}  @ ¥${item.price}`);
  });
  console.log(`  ${chalk.bold('合计:')} ¥${order.total.toFixed(2)}`);
  console.log(`  ${chalk.bold('服务:')} ${order.service}`);
  console.log(`  ${chalk.bold('状态:')} ${statusBadge(order.status)}`);
  console.log(`  ${chalk.bold('时间:')} ${formatDate(order.createdAt)}`);
  if (order.note) console.log(`  ${chalk.bold('备注:')} ${order.note}`);
  console.log();
}

function updateStatus(opts) {
  const orders = loadData('orders');
  const idx = orders.findIndex(o => o.id === opts.id || o.id.endsWith(opts.id));
  if (idx === -1) {
    console.log(chalk.red(`\n✗ 未找到订单: ${opts.id}\n`));
    return;
  }
  orders[idx].status = opts.status;
  orders[idx].updatedAt = timestamp();
  saveData('orders', orders);
  console.log(chalk.green(`\n✅ 订单状态已更新为: ${opts.status}\n`));
}

function statusBadge(status) {
  const map = {
    '已完成': chalk.green(status),
    '待处理': chalk.yellow(status),
    '已取消': chalk.red(status),
    '退款中': chalk.magenta(status)
  };
  return map[status] || status;
}

module.exports = { newOrder, list, detail, updateStatus };
