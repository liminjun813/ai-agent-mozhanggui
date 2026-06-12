/**
 * 配置管理 - 使用文件存储，零数据库依赖
 * 数据目录: ~/.zhanggui/
 */
const fs = require('fs');
const path = require('path');
const os = require('os');
const chalk = require('chalk');

const ZHANGGUI_DIR = path.join(os.homedir(), '.zhanggui');
const CONFIG_FILE = path.join(ZHANGGUI_DIR, 'config.json');
const DATA_DIR = path.join(ZHANGGUI_DIR, 'data');

function ensureConfig() {
  if (!fs.existsSync(ZHANGGUI_DIR)) fs.mkdirSync(ZHANGGUI_DIR, { recursive: true });
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(CONFIG_FILE)) {
    fs.writeFileSync(CONFIG_FILE, JSON.stringify({
      shop: {
        name: '',
        address: '',
        phone: '',
        note: ''
      },
      activeModel: null,
      models: []
    }, null, 2));
  }
}

function getConfig() {
  ensureConfig();
  return JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf-8'));
}

function saveConfig(config) {
  ensureConfig();
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2));
}

function loadData(name) {
  const filePath = path.join(DATA_DIR, `${name}.json`);
  if (!fs.existsSync(filePath)) {
    const defaults = {
      products: [],
      orders: [],
      suppliers: []
    };
    fs.writeFileSync(filePath, JSON.stringify(defaults[name] || [], null, 2));
    return defaults[name] || [];
  }
  return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
}

function saveData(name, data) {
  const filePath = path.join(DATA_DIR, `${name}.json`);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 6);
}

function timestamp() {
  return new Date().toISOString();
}

function formatDate(iso) {
  const d = new Date(iso);
  return `${d.getMonth()+1}月${d.getDate()}日 ${d.getHours().toString().padStart(2,'0')}:${d.getMinutes().toString().padStart(2,'0')}`;
}

module.exports = {
  ensureConfig, getConfig, saveConfig,
  loadData, saveData,
  generateId, timestamp, formatDate,
  ZHANGGUI_DIR, DATA_DIR
};
