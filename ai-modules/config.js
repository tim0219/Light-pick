/**
 * 配置管理模块
 * API 配置管理和本地存储读写
 */

const fs = require('fs');
const path = require('path');

// 配置文件路径
const CONFIG_DIR = path.join(process.env.HOME || process.env.USERPROFILE || '.', '.light-picker');
const CONFIG_FILE = path.join(CONFIG_DIR, 'config.json');

// 默认配置
const DEFAULT_CONFIG = {
  // LLM 提供商配置
  llmProvider: 'openai', // 'openai' | 'claude' | 'groq' | 'openrouter'
  
  // API Keys (这些应该由用户设置，不应提交到版本控制)
  openaiApiKey: '',
  claudeApiKey: '',
  groqApiKey: '',
  openrouterApiKey: '',
  youtubeApiKey: '',
  whisperApiKey: '', // 如果不设置，默认使用 openaiApiKey
  
  // LLM 模型配置
  llmModel: '', // 空字符串表示使用提供商默认模型
  
  // Whisper 配置
  whisperProvider: 'openai', // 'openai' | 'groq' | 'wasm'
  whisperLanguage: 'zh',
  
  // 应用设置
  settings: {
    autoSummarize: true,
    defaultCardStyle: 'modern', // 'modern' | 'minimal' | 'elegant'
    saveHistory: true,
    maxHistoryItems: 50,
    theme: 'light' // 'light' | 'dark' | 'auto'
  },
  
  // 用户偏好
  preferences: {
    preferredLanguage: 'zh',
    quoteCategories: ['核心洞察', '金句', '方法论', '故事/案例', '情感共鸣', '反常识观点', '行动建议']
  }
};

// 缓存的配置
let cachedConfig = null;

/**
 * 确保配置目录存在
 */
function ensureConfigDir() {
  if (!fs.existsSync(CONFIG_DIR)) {
    fs.mkdirSync(CONFIG_DIR, { recursive: true });
  }
}

/**
 * 加载配置
 * @returns {Object} 配置对象
 */
function loadConfig() {
  // 如果已缓存，返回缓存
  if (cachedConfig) {
    return { ...DEFAULT_CONFIG, ...cachedConfig };
  }
  
  ensureConfigDir();
  
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      const content = fs.readFileSync(CONFIG_FILE, 'utf-8');
      const savedConfig = JSON.parse(content);
      cachedConfig = savedConfig;
      return { ...DEFAULT_CONFIG, ...savedConfig };
    }
  } catch (error) {
    console.error('加载配置文件失败:', error.message);
  }
  
  // 返回默认配置
  return { ...DEFAULT_CONFIG };
}

/**
 * 保存配置
 * @param {Object} config - 要保存的配置
 */
function saveConfig(config) {
  ensureConfigDir();
  
  try {
    // 合并现有配置
    const existingConfig = loadConfig();
    const newConfig = { ...existingConfig, ...config };
    
    // 更新缓存
    cachedConfig = newConfig;
    
    // 写入文件
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(newConfig, null, 2), 'utf-8');
    return true;
  } catch (error) {
    console.error('保存配置文件失败:', error.message);
    return false;
  }
}

/**
 * 获取配置 (带缓存)
 * @returns {Object}
 */
function getConfig() {
  return loadConfig();
}

/**
 * 更新单个配置项
 * @param {string} key - 配置键
 * @param {any} value - 配置值
 */
function setConfig(key, value) {
  const config = loadConfig();
  config[key] = value;
  return saveConfig(config);
}

/**
 * 批量更新配置
 * @param {Object} updates - 要更新的配置项
 */
function updateConfig(updates) {
  const config = loadConfig();
  Object.assign(config, updates);
  return saveConfig(config);
}

/**
 * 重置配置为默认值
 */
function resetConfig() {
  cachedConfig = null;
  ensureConfigDir();
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(DEFAULT_CONFIG, null, 2), 'utf-8');
  return { ...DEFAULT_CONFIG };
}

/**
 * 获取配置目录路径
 * @returns {string}
 */
function getConfigDir() {
  return CONFIG_DIR;
}

/**
 * 获取配置文件路径
 * @returns {string}
 */
function getConfigFile() {
  return CONFIG_FILE;
}

/**
 * 检查 API Key 是否已配置
 * @param {string} provider - 提供商名称
 * @returns {boolean}
 */
function hasApiKey(provider) {
  const config = getConfig();
  const keyName = `${provider}ApiKey`;
  return !!config[keyName];
}

/**
 * 获取已配置的 API Key
 * @param {string} provider - 提供商名称
 * @returns {string|null}
 */
function getApiKey(provider) {
  const config = getConfig();
  const keyName = `${provider}ApiKey`;
  return config[keyName] || null;
}

/**
 * 设置 API Key
 * @param {string} provider - 提供商名称
 * @param {string} apiKey - API Key
 */
function setApiKey(provider, apiKey) {
  return setConfig(`${provider}ApiKey`, apiKey);
}

/**
 * 获取默认配置模板
 * 用于创建新的配置文件
 * @returns {Object}
 */
function getDefaultConfig() {
  return { ...DEFAULT_CONFIG };
}

/**
 * 导出配置 (用于备份)
 * @returns {string} JSON 字符串
 */
function exportConfig() {
  const config = loadConfig();
  return JSON.stringify(config, null, 2);
}

/**
 * 导入配置
 * @param {string} jsonString - JSON 配置字符串
 * @returns {boolean}
 */
function importConfig(jsonString) {
  try {
    const config = JSON.parse(jsonString);
    return saveConfig(config);
  } catch (error) {
    console.error('导入配置失败:', error.message);
    return false;
  }
}

/**
 * 浏览器环境: 使用 localStorage
 * 这些函数在 Node 环境中会报错，需要在浏览器中调用
 */
const browserStorage = {
  /**
   * 从 localStorage 加载配置
   */
  loadFromLocalStorage() {
    if (typeof localStorage === 'undefined') {
      throw new Error('localStorage 不可用');
    }
    
    try {
      const saved = localStorage.getItem('light-picker-config');
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (error) {
      console.error('从 localStorage 加载配置失败:', error);
    }
    
    return null;
  },
  
  /**
   * 保存配置到 localStorage
   */
  saveToLocalStorage(config) {
    if (typeof localStorage === 'undefined') {
      throw new Error('localStorage 不可用');
    }
    
    try {
      localStorage.setItem('light-picker-config', JSON.stringify(config));
      return true;
    } catch (error) {
      console.error('保存配置到 localStorage 失败:', error);
      return false;
    }
  },
  
  /**
   * 从 localStorage 清除配置
   */
  clearLocalStorage() {
    if (typeof localStorage === 'undefined') {
      throw new Error('localStorage 不可用');
    }
    
    localStorage.removeItem('light-picker-config');
  }
};

module.exports = {
  // 核心函数
  getConfig,
  saveConfig,
  setConfig,
  updateConfig,
  resetConfig,
  loadConfig,
  
  // API Key 管理
  hasApiKey,
  getApiKey,
  setApiKey,
  
  // 路径
  getConfigDir,
  getConfigFile,
  CONFIG_DIR,
  CONFIG_FILE,
  
  // 导入导出
  exportConfig,
  importConfig,
  getDefaultConfig,
  
  // 浏览器存储
  browserStorage,
  
  // 默认配置 (供参考)
  DEFAULT_CONFIG
};
