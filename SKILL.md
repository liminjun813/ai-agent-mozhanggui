---
name: "膜掌柜"
description: "🛡️ 手机钢化膜门店智能助手 - 库存、订单、报价一站式管理"
version: "1.0.0"
author: "膜掌柜"
---

# 膜掌柜 Skill

手机钢化膜门店的 AI 智能助手 Skill，让 AI Agent 能直接操作门店业务。

## 前置条件

1. 安装 膜掌柜 并完成配置
2. 启动 MCP 服务: `zhanggui mcp`

## 门店信息

<!-- 膜掌柜 会自动读取门店配置 -->
<!-- 门店信息动态获取，请使用 get_shop_info 工具 -->

## 可用工具

本 Skill 通过 MCP 协议提供以下工具给 AI Agent：

### 1. query_inventory
查询门店实时库存，可按品牌、机型筛选，或仅查看低库存商品。
```json
{
  "tool": "query_inventory",
  "arguments": {
    "brand": "闪魔",
    "low_only": false
  }
}
```

### 2. add_inventory
添加入库记录。需要提供品牌、机型、膜类型和数量。
```json
{
  "tool": "add_inventory",
  "arguments": {
    "brand": "闪魔",
    "model": "iPhone 16 Pro Max",
    "type": "钢化膜",
    "count": 20,
    "cost_price": 3.5
  }
}
```

### 3. create_order
创建销售订单。AI Agent 确认客户需求后调用此工具完成下单。
```json
{
  "tool": "create_order",
  "arguments": {
    "customer_name": "张三",
    "customer_phone": "138xxx",
    "product_name": "闪魔 钢化膜 iPhone16 Pro",
    "count": 1,
    "price": 19.9,
    "service": "到店贴膜"
  }
}
```

### 4. query_orders
查询历史订单，支持今日/按状态筛选。
```json
{
  "tool": "query_orders",
  "arguments": {
    "today": true,
    "limit": 10
  }
}
```

### 5. query_report
生成销售报表，支持日报/周报/月报。
```json
{
  "tool": "query_report",
  "arguments": {
    "period": "daily"
  }
}
```

### 6. query_price
查询商品报价。
```json
{
  "tool": "query_price",
  "arguments": {
    "model": "华为 Mate 60"
  }
}
```

### 7. get_shop_info
获取门店基本信息（名称、地址、电话）。

## 使用场景

### 场景1：客户到店
客户到店贴膜 → 查询库存 → 推荐合适产品 → 创建订单 → 扣减库存

### 场景2：盘点补货
检查低库存商品 → 生成补货清单 → 入库登记

### 场景3：每日复盘
生成日报 → 分析热销品 → 了解库存状况

## 对话示例

用户: "我店里还有iPhone 16 Pro的膜吗？"
AI: (调用 query_inventory) "闪魔钢化膜还有15张，绿联AR膜还有8张，库存充足，其中闪魔的库存低于安全线建议补货。"

用户: "刚来了一个客户，贴了绿联的iPhone 15 Pro膜，收了25块钱"
AI: (调用 create_order 完成下单) "已记录！客户贴了绿联iPhone 15 Pro钢化膜，收入25元。库存已扣减。"

用户: "今天生意怎么样？"
AI: (调用 query_report 日报) "今天接了12单，营业额¥360，最畅销的是闪魔iPhone全系膜。"

## 注意事项

- 创建订单会自动扣减库存
- 库存低于安全线（默认5件）时会提醒补货
- 本 Skill 需要 膜掌柜 的 MCP 服务在后台运行
