/**
 * LLM 调用模块 - 支持任意兼容 OpenAI API 的模型
 * 已测试: DeepSeek, Kimi(Moonshot), Qwen, GPT, Claude(via API)
 */
const axios = require('axios');
const chalk = require('chalk');
const { getConfig } = require('./config');

function getActiveModel() {
  const config = getConfig();
  if (!config.activeModel) return null;
  const model = config.models.find(m => m.name === config.activeModel);
  return model || null;
}

function getSystemPrompt() {
  const config = getConfig();
  const shop = config.shop;
  const shopInfo = shop.name 
    ? `门店：${shop.name}，地址：${shop.address || '未设置'}，电话：${shop.phone || '未设置'}`
    : '门店信息未配置，请先用 zhanggui info --set 配置';

  return `你是手机钢化膜门店的智能助手。

## 门店信息
${shopInfo}

## 你的能力
1. 查询库存 - 用户问"XX型号还有货吗"时，告诉用户库存情况
2. 查询价格 - 用户问"贴个XX膜多少钱"时，给出报价
3. 创建订单 - 用户说"帮我记一单"时，创建销售订单
4. 生成报表 - 用户要求总结今日/本月情况时生成报表
5. 提供建议 - 根据用户需求推荐合适的膜（钢化膜/UV膜/水凝膜/AR膜等）

## 回答风格
- 专业但不生硬，像门店老板在说话
- 涉及价格时直接报数字
- 库存不足时提醒用户
- 推荐产品时说明理由`;
}

async function askLLM(userMessage, contextMessages = []) {
  const model = getActiveModel();
  if (!model) {
    return { error: '未配置 LLM 模型。请先运行: zhanggui models add --name <名称> --api-key <你的Key>' };
  }

  try {
    const messages = [
      { role: 'system', content: getSystemPrompt() },
      ...contextMessages.slice(-20), // 最多保持20条上下文
      { role: 'user', content: userMessage }
    ];

    const response = await axios.post(
      `${model.baseUrl.replace(/\/+$/, '')}/chat/completions`,
      {
        model: model.model || model.name,
        messages,
        temperature: 0.7,
        max_tokens: 2048,
        stream: false
      },
      {
        headers: {
          'Authorization': `Bearer ${model.apiKey}`,
          'Content-Type': 'application/json'
        },
        timeout: 30000
      }
    );

    const reply = response.data.choices[0].message.content;
    const usage = response.data.usage;

    return {
      reply,
      usage: usage ? `${usage.total_tokens} tokens (输入${usage.prompt_tokens}+输出${usage.completion_tokens})` : '未知'
    };
  } catch (err) {
    if (err.response) {
      const status = err.response.status;
      const data = err.response.data;
      return { error: `API 错误 [${status}]: ${data.error?.message || JSON.stringify(data).slice(0, 200)}` };
    }
    return { error: `请求失败: ${err.message}` };
  }
}

async function askLLMStream(userMessage, onToken, contextMessages = []) {
  const model = getActiveModel();
  if (!model) {
    onToken('\n⚠️  未配置 LLM 模型。请先运行: zhanggui models add');
    return;
  }

  try {
    const messages = [
      { role: 'system', content: getSystemPrompt() },
      ...contextMessages.slice(-20),
      { role: 'user', content: userMessage }
    ];

    const response = await axios.post(
      `${model.baseUrl.replace(/\/+$/, '')}/chat/completions`,
      {
        model: model.model || model.name,
        messages,
        temperature: 0.7,
        max_tokens: 4096,
        stream: true
      },
      {
        headers: {
          'Authorization': `Bearer ${model.apiKey}`,
          'Content-Type': 'application/json'
        },
        responseType: 'stream',
        timeout: 60000
      }
    );

    let totalTokens = 0;
    let fullContent = '';

    return new Promise((resolve, reject) => {
      let buffer = '';
      response.data.on('data', (chunk) => {
        buffer += chunk.toString();
        const lines = buffer.split('\n');
        buffer = lines.pop(); // keep incomplete line

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || !trimmed.startsWith('data: ')) continue;
          const jsonStr = trimmed.slice(6);
          if (jsonStr === '[DONE]') {
            resolve({ fullContent, totalTokens });
            return;
          }
          try {
            const parsed = JSON.parse(jsonStr);
            const delta = parsed.choices?.[0]?.delta?.content;
            if (delta) {
              fullContent += delta;
              totalTokens++;
              onToken(delta);
            }
          } catch (e) {
            // skip parse errors for partial chunks
          }
        }
      });

      response.data.on('end', () => {
        resolve({ fullContent, totalTokens });
      });

      response.data.on('error', (err) => {
        reject(err);
      });
    });
  } catch (err) {
    const errMsg = err.response?.data?.error?.message || err.message;
    onToken(`\n⚠️  请求失败: ${errMsg}`);
  }
}

module.exports = { askLLM, askLLMStream, getActiveModel };
