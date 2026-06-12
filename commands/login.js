/**
 * 登录/配置命令
 */
const chalk = require('chalk');
const inquirer = require('inquirer');
const { getConfig, saveConfig } = require('../lib/config');

module.exports = async function login() {
  const config = getConfig();
  const shop = config.shop;

  console.log(chalk.cyan('\n╔══════════════════════════════════╗'));
  console.log(chalk.cyan('║    🛡️ 膜掌柜 门店配置          ║'));
  console.log(chalk.cyan('╚══════════════════════════════════╝\n'));

  const answers = await inquirer.prompt([
    {
      type: 'input',
      name: 'name',
      message: '🏪 门店名称:',
      default: shop.name || '小寨膜掌柜',
      validate: v => v ? true : '门店名称不能为空'
    },
    {
      type: 'input',
      name: 'address',
      message: '📍 门店地址:',
      default: shop.address || ''
    },
    {
      type: 'input',
      name: 'phone',
      message: '📞 联系电话:',
      default: shop.phone || ''
    },
    {
      type: 'input',
      name: 'note',
      message: '📝 备注（选填）:',
      default: shop.note || '主营手机钢化膜、手机壳、配件'
    }
  ]);

  config.shop = answers;
  saveConfig(config);

  console.log(chalk.green('\n✅ 门店信息已保存！\n'));
  console.log(chalk.dim('  接下来你可以:'));
  console.log(chalk.dim('  1. 配置 AI 模型 → zhanggui models add --name deepseek --api-key sk-xxx'));
  console.log(chalk.dim('  2. 添加库存     → zhanggui invent add -b 闪魔 -m "iPhone 16 Pro" -t 钢化膜'));
  console.log(chalk.dim('  3. 进入对话模式 → zhanggui chat'));
  console.log(chalk.dim('  4. 直接输入命令 → zhanggui'));
  console.log();
};
