/**
 * MCP 服务器 - 手机膜门店业务的标准化 AI 接口
 * 
 * 遵循 MCP (Model Context Protocol) 规范
 * 让任何支持 MCP 的 AI Agent（Claude Desktop、Cursor、WorkBuddy 等）
 * 能直接查询库存、创建订单、生成报表
 * 
 * 启动: zhanggui mcp -p 3456
 */
const http = require('http');
const chalk = require('chalk');
const { loadData, saveData, generateId, timestamp, getConfig } = require('../lib/config');

// ─── MCP 工具定义 ──────────────────────────────
const TOOLS = {
  'query_inventory': {
    description: '查询门店库存',
    parameters: {
      type: 'object',
      properties: {
        brand: { type: 'string', description: '品牌名称过滤（可选）' },
        model: { type: 'string', description: '手机机型过滤（可选）' },
        low_only: { type: 'boolean', description: '仅显示低库存商品' }
      }
    }
  },
  'add_inventory': {
    description: '添加库存/入库',
    parameters: {
      type: 'object',
      required: ['brand', 'model', 'type', 'count'],
      properties: {
        brand: { type: 'string', description: '品牌' },
        model: { type: 'string', description: '适用机型' },
        type: { type: 'string', description: '膜类型（钢化膜/UV膜/水凝膜/AR膜）' },
        count: { type: 'number', description: '入库数量' },
        cost_price: { type: 'number', description: '进货单价（可选）' }
      }
    }
  },
  'create_order': {
    description: '创建销售订单',
    parameters: {
      type: 'object',
      required: ['customer_name', 'product_name', 'count', 'price'],
      properties: {
        customer_name: { type: 'string', description: '客户姓名' },
        customer_phone: { type: 'string', description: '客户电话（可选）' },
        product_name: { type: 'string', description: '商品名称' },
        count: { type: 'number', description: '数量' },
        price: { type: 'number', description: '单价' },
        service: { type: 'string', description: '服务方式', enum: ['到店贴膜', '外卖配送', '到店自取'] }
      }
    }
  },
  'query_orders': {
    description: '查询订单列表',
    parameters: {
      type: 'object',
      properties: {
        today: { type: 'boolean', description: '仅今日订单' },
        status: { type: 'string', description: '按状态过滤（已完成/待处理/已取消）' },
        limit: { type: 'number', description: '返回条数' }
      }
    }
  },
  'query_report': {
    description: '生成销售报表',
    parameters: {
      type: 'object',
      properties: {
        period: { type: 'string', description: '统计周期', enum: ['daily', 'weekly', 'monthly'] }
      }
    }
  },
  'get_shop_info': {
    description: '获取门店基本信息',
    parameters: { type: 'object', properties: {} }
  },
  'query_price': {
    description: '查询商品报价',
    parameters: {
      type: 'object',
      properties: {
        brand: { type: 'string', description: '品牌过滤' },
        model: { type: 'string', description: '机型过滤' }
      }
    }
  }
};

// ─── 工具执行逻辑 ─────────────────────────────
function executeTool(name, args) {
  const products = loadData('products');
  const orders = loadData('orders');
  const config = getConfig();

  switch (name) {
    case 'query_inventory': {
      let result = products;
      if (args.brand) result = result.filter(p => p.brand.includes(args.brand));
      if (args.model) result = result.filter(p => p.model.includes(args.model));
      if (args.low_only) result = result.filter(p => (p.stock || 0) <= (p.safeStock || 5));
      return {
        success: true,
        data: result.map(p => ({
          id: p.id.slice(-6),
          brand: p.brand,
          model: p.model,
          type: p.type,
          stock: p.stock,
          safe_stock: p.safeStock,
          cost_price: p.costPrice,
          sell_price: p.sellPrice
        })),
        summary: `共 ${result.length} 项商品`
      };
    }

    case 'add_inventory': {
      const product = {
        id: generateId(),
        brand: args.brand,
        model: args.model,
        type: args.type,
        stock: args.count,
        safeStock: 5,
        costPrice: args.cost_price || null,
        sellPrice: null,
        createdAt: timestamp(),
        updatedAt: timestamp()
      };
      products.push(product);
      saveData('products', products);
      return { success: true, data: { id: product.id.slice(-6), ...product }, message: '入库成功' };
    }

    case 'create_order': {
      const order = {
        id: generateId(),
        customer: args.customer_name,
        phone: args.customer_phone || '',
        items: [{ productId: '', name: args.product_name, count: args.count, price: args.price }],
        total: args.price * args.count,
        service: args.service || '到店贴膜',
        status: '已完成',
        createdAt: timestamp(),
        updatedAt: timestamp(),
        note: ''
      };
      orders.push(order);
      saveData('orders', orders);

      // 简单库存扣减（按名称模糊匹配第一个）
      const match = products.find(p => p.model.includes(args.product_name) || (p.brand + ' ' + p.type).includes(args.product_name));
      if (match && (match.stock || 0) >= args.count) {
        match.stock -= args.count;
        saveData('products', products);
      }

      return { success: true, data: { order_id: order.id.slice(-8).toUpperCase(), total: order.total }, message: '订单已创建' };
    }

    case 'query_orders': {
      let result = orders;
      if (args.today) {
        const today = new Date().toISOString().slice(0, 10);
        result = result.filter(o => o.createdAt.slice(0, 10) === today);
      }
      if (args.status) result = result.filter(o => o.status === args.status);
      result.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      if (args.limit) result = result.slice(0, args.limit);
      const total = result.reduce((s, o) => s + (o.total || 0), 0);
      return {
        success: true,
        data: result.map(o => ({
          id: o.id.slice(-8).toUpperCase(),
          customer: o.customer,
          items: o.items,
          total: o.total,
          status: o.status,
          time: o.createdAt
        })),
        summary: `${result.length} 笔订单，合计 ¥${total.toFixed(2)}`
      };
    }

    case 'query_report': {
      const now = new Date();
      let from;
      if (args.period === 'daily') from = new Date(now.toISOString().slice(0, 10) + 'T00:00:00');
      else if (args.period === 'weekly') { from = new Date(now); from.setDate(from.getDate() - 7); }
      else if (args.period === 'monthly') from = new Date(now.getFullYear(), now.getMonth(), 1);
      else from = new Date(now.toISOString().slice(0, 10) + 'T00:00:00');

      const filtered = orders.filter(o => new Date(o.createdAt) >= from);
      const total = filtered.reduce((s, o) => s + (o.total || 0), 0);
      const hotMap = {};
      filtered.forEach(o => o.items.forEach(i => { hotMap[i.name] = (hotMap[i.name] || 0) + i.count; }));
      const hot = Object.entries(hotMap).sort((a, b) => b[1] - a[1]).slice(0, 5);

      return {
        success: true,
        data: {
          period: args.period || 'daily',
          orders_count: filtered.length,
          total_sales: total,
          hot_items: hot.map(([name, count]) => ({ name, count }))
        }
      };
    }

    case 'get_shop_info': {
      return { success: true, data: config.shop || { name: '未配置' } };
    }

    case 'query_price': {
      let result = products.filter(p => p.sellPrice);
      if (args.brand) result = result.filter(p => p.brand.includes(args.brand));
      if (args.model) result = result.filter(p => p.model.includes(args.model));
      return {
        success: true,
        data: result.map(p => ({
          brand: p.brand, model: p.model, type: p.type,
          price: p.sellPrice, stock: p.stock
        }))
      };
    }

    default:
      return { success: false, error: `未知工具: ${name}` };
  }
}

// ─── HTTP MCP 服务 ─────────────────────────────
function start(opts) {
  const port = parseInt(opts.port) || 3456;

  const server = http.createServer((req, res) => {
    // CORS
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    // 解析 body
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      try {
        const url = new URL(req.url, `http://localhost:${port}`);
        const path = url.pathname;

        // ── MCP 端点 ──────────────────────────
        if (path === '/mcp/v1/tools' && req.method === 'GET') {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({
            tools: Object.entries(TOOLS).map(([name, def]) => ({
              name,
              description: def.description,
              input_schema: def.parameters
            }))
          }));
          return;
        }

        if (path === '/mcp/v1/execute' && req.method === 'POST') {
          const { tool, arguments: args } = JSON.parse(body);
          if (!tool || !TOOLS[tool]) {
            res.writeHead(400, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: `未知工具: ${tool}`, available: Object.keys(TOOLS) }));
            return;
          }
          const result = executeTool(tool, args || {});
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify(result));
          return;
        }

        // ── 健康检查 ──────────────────────────
        if (path === '/health') {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ status: 'ok', shop: '膜掌柜', version: '1.0.0' }));
          return;
        }

        // ── 兼容 OpenAI 函数调用格式 ──────────
        if (path === '/v1/chat/completions' && req.method === 'POST') {
          const data = JSON.parse(body);
          if (data.tools) {
            // 返回工具列表
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({
              choices: [{
                message: {
                  role: 'assistant',
                  content: null,
                  tool_calls: Object.entries(TOOLS).map(([name, def]) => ({
                    type: 'function',
                    function: { name, description: def.description, parameters: def.parameters }
                  }))
                }
              }]
            }));
          } else if (data.tool_choice && data.messages?.length > 0) {
            // 执行工具
            const lastMsg = data.messages[data.messages.length - 1];
            if (lastMsg.tool_calls) {
              const results = lastMsg.tool_calls.map(tc => executeTool(tc.function.name, JSON.parse(tc.function.arguments)));
              res.writeHead(200, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ choices: [{ message: { role: 'tool', content: JSON.stringify(results) } }] }));
            }
          }
          return;
        }

        // ── 404 ───────────────────────────────
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Not found', endpoints: ['/health', '/mcp/v1/tools', '/mcp/v1/execute', '/v1/chat/completions'] }));

      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
      }
    });
  });

  server.listen(port, '0.0.0.0', () => {
    console.log(chalk.cyan(`\n╔══════════════════════════════════════╗`));
    console.log(chalk.cyan(`║  🔌 zhanggui MCP Server                 ║`));
    console.log(chalk.cyan(`╚══════════════════════════════════════╝`));
    console.log(chalk.green(`\n  ✅ MCP 服务已启动`));
    console.log(`  🌐  HTTP 地址:  ${chalk.bold(`http://localhost:${port}`)}`);
    console.log(`  🏥  健康检查:   http://localhost:${port}/health`);
    console.log(`  🔧  工具列表:   http://localhost:${port}/mcp/v1/tools`);
    console.log(`  🚀  执行工具:   POST http://localhost:${port}/mcp/v1/execute`);

    const config = getConfig();
    if (config.shop.name) {
      console.log(`\n  🏪  ${chalk.bold(config.shop.name)}`);
      console.log(`  📍  ${config.shop.address || '地址未配置'}`);
    }

    console.log(chalk.cyan(`\n  可用工具 (${Object.keys(TOOLS).length}个):\n`));
    Object.entries(TOOLS).forEach(([name, def]) => {
      console.log(`  ${chalk.bold(name)}`);
      console.log(`    ${def.description}`);
    });
    console.log(`\n  按 ${chalk.bold('Ctrl+C')} 停止服务\n`);
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(chalk.red(`\n✗ 端口 ${port} 已被占用，换个端口: zhanggui mcp -p <其他端口>\n`));
    } else {
      console.error(chalk.red(`\n✗ MCP 服务启动失败: ${err.message}\n`));
    }
    process.exit(1);
  });

  // 优雅退出
  process.on('SIGINT', () => {
    console.log(chalk.cyan('\n\n  👋 MCP 服务已停止\n'));
    process.exit(0);
  });
}

module.exports = { start, TOOLS, executeTool };
