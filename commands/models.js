/**
 * LLM 模型管理命令
 */
const chalk = require('chalk');
const { getConfig, saveConfig } = require('../lib/config');

function addModel(opts) {
  const config = getConfig();
  const existing = config.models.find(m => m.name === opts.name);
  if (existing) {
    console.log(chalk.yellow(`⚠️  模型 "${opts.name}" 已存在，正在覆盖...`));
    config.models = config.models.filter(m => m.name !== opts.name);
  }

  const model = {
    name: opts.name,
    baseUrl: opts.baseUrl.replace(/\/+$/, ''),
    model: opts.model,
    apiKey: opts.apiKey
  };
  config.models.push(model);

  if (opts.setActive || !config.activeModel) {
    config.activeModel = opts.name;
  }

  saveConfig(config);
  console.log(chalk.green(`\n✅ 模型 "${opts.name}" 已添加`));
  if (config.activeModel === opts.name) {
    console.log(chalk.cyan(`   → 当前激活: ${opts.name}`));
  }
  console.log();
}

function listModels() {
  const config = getConfig();
  if (config.models.length === 0) {
    console.log(chalk.yellow('\n⚠️  还没有配置任何模型'));
    console.log(chalk.dim('  添加一个: zhanggui models add --name deepseek --api-key sk-xxx\n'));
    return;
  }

  console.log(chalk.cyan('\n📋 已配置的模型:\n'));
  config.models.forEach(m => {
    const isActive = m.name === config.activeModel;
    const prefix = isActive ? chalk.green('● ') : '  ';
    console.log(`${prefix}${chalk.bold(m.name)} ${isActive ? chalk.dim('(当前)') : ''}`);
    console.log(`   ${chalk.dim('地址:')} ${m.baseUrl}`);
    console.log(`   ${chalk.dim('模型:')} ${m.model || m.name}`);
    console.log(`   ${chalk.dim('Key:')}  ${m.apiKey.slice(0, 8)}...${m.apiKey.slice(-4)}`);
    console.log();
  });
}

function setActive(opts) {
  const config = getConfig();
  const model = config.models.find(m => m.name === opts.name);
  if (!model) {
    console.log(chalk.red(`\n✗ 未找到模型 "${opts.name}"`));
    console.log(chalk.dim('  查看已配置: zhanggui models list\n'));
    return;
  }
  config.activeModel = opts.name;
  saveConfig(config);
  console.log(chalk.green(`\n✅ 已切换到: ${opts.name}\n`));
}

function removeModel(opts) {
  const config = getConfig();
  const idx = config.models.findIndex(m => m.name === opts.name);
  if (idx === -1) {
    console.log(chalk.red(`\n✗ 未找到模型 "${opts.name}"\n`));
    return;
  }
  config.models.splice(idx, 1);
  if (config.activeModel === opts.name) {
    config.activeModel = config.models[0]?.name || null;
  }
  saveConfig(config);
  console.log(chalk.green(`\n✅ 已删除模型 "${opts.name}"\n`));
}

module.exports = { addModel, listModels, setActive, removeModel };
