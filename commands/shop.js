/**
 * 门店信息命令
 */
const chalk = require('chalk');
const inquirer = require('inquirer');
const { getConfig, saveConfig } = require('../lib/config');

module.exports = {
  async info(opts) {
    if (opts.set) {
      const config = getConfig();
      const answers = await inquirer.prompt([
        { type: 'input', name: 'name', message: '门店名称:', default: config.shop.name },
        { type: 'input', name: 'address', message: '地址:', default: config.shop.address },
        { type: 'input', name: 'phone', message: '电话:', default: config.shop.phone },
        { type: 'input', name: 'note', message: '备注:', default: config.shop.note }
      ]);
      config.shop = answers;
      saveConfig(config);
      console.log(chalk.green('\n✅ 门店信息已更新\n'));
    } else {
      const config = getConfig();
      const shop = config.shop;
      if (!shop.name && !shop.address) {
        console.log(chalk.yellow('\n⚠️  门店信息未配置'));
        console.log(chalk.dim('  运行: zhanggui login 或 zhanggui info --set\n'));
        return;
      }
      console.log(chalk.cyan('\n🏪 门店信息\n'));
      console.log(`  ${chalk.bold('名称:')} ${shop.name || '未设置'}`);
      console.log(`  ${chalk.bold('地址:')} ${shop.address || '未设置'}`);
      console.log(`  ${chalk.bold('电话:')} ${shop.phone || '未设置'}`);
      if (shop.note) console.log(`  ${chalk.bold('备注:')} ${shop.note}`);
      console.log();
    }
  }
};
