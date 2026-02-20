/**
 * LLM API 集成模块
 * 支持 OpenAI / Claude / 其他兼容 API
 * 用于视频内容摘要和结构化分析
 */

const { getConfig } = require('./config');

/**
 * 支持的 LLM 提供商配置
 */
const PROVIDERS = {
  openai: {
    name: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1',
    models: ['gpt-4o', 'gpt-4o-mini', 'gpt-4-turbo'],
    defaultModel: 'gpt-4o-mini',
    headers: (apiKey) => ({
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    })
  },
  claude: {
    name: 'Claude',
    baseUrl: 'https://api.anthropic.com/v1',
    models: ['claude-3-5-sonnet-20241022', 'claude-3-haiku-20240307'],
    defaultModel: 'claude-3-haiku-20240307',
    headers: (apiKey) => ({
      'x-api-key': apiKey,
      'Content-Type': 'application/json',
      'anthropic-version': '2023-06-01'
    })
  },
  groq: {
    name: 'Groq',
    baseUrl: 'https://api.groq.com/openai/v1',
    models: ['llama-3.3-70b-versatile', 'mixtral-8x7b-32768', 'gemma2-9b-it'],
    defaultModel: 'gemma2-9b-it',
    headers: (apiKey) => ({
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    })
  },
  openrouter: {
    name: 'OpenRouter',
    baseUrl: 'https://openrouter.ai/api/v1',
    models: ['openai/gpt-4o-mini', 'anthropic/claude-3-haiku', 'google/gemini-flash-1.5'],
    defaultModel: 'google/gemini-flash-1.5',
    headers: (apiKey) => ({
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'https://light-picker.app',
      'X-Title': 'Light Picker'
    })
  }
};

/**
 * 响应 JSON Schema (用于验证)
 */
const RESPONSE_SCHEMA = {
  type: 'object',
  required: ['title', 'one_liner', 'structure', 'quotes'],
  properties: {
    title: {
      type: 'string',
      description: '视频标题'
    },
    one_liner: {
      type: 'string',
      description: '一句话总结'
    },
    structure: {
      type: 'array',
      items: {
        type: 'object',
        required: ['timestamp', 'title', 'summary'],
        properties: {
          timestamp: { type: 'string', pattern: '^\\d{2}:\\d{2}$' },
          title: { type: 'string' },
          summary: { type: 'string' }
        }
      }
    },
    quotes: {
      type: 'array',
      minItems: 9,
      maxItems: 9,
      items: {
        type: 'object',
        required: ['text', 'timestamp', 'category'],
        properties: {
          text: { type: 'string' },
          timestamp: { type: 'string', pattern: '^\\d{2}:\\d{2}$' },
          category: { 
            type: 'string',
            enum: ['核心洞察', '金句', '方法论', '故事/案例', '情感共鸣', '反常识观点', '行动建议']
          }
        }
      }
    }
  }
};

/**
 * 生成系统提示词
 * @returns {string}
 */
function generateSystemPrompt() {
  return `你是一位擅长结构化思考和视觉表达的内容策展人。你的任务是将视频字幕转化为精美的「内容卡片」。

请分析以下视频字幕，并输出 JSON 格式的结构化数据：

{
  "title": "视频标题（简洁有力）",
  "one_liner": "一句话总结视频核心观点",
  "structure": [
    {
      "timestamp": "MM:SS",
      "title": "章节标题",
      "summary": "章节内容摘要（2-3句话）"
    }
  ],
  "quotes": [
    {
      "text": "引用原文",
      "timestamp": "MM:SS",
      "category": "核心洞察|金句|方法论|故事/案例|情感共鸣|反常识观点|行动建议"
    }
  ]
}

要求：
1. quotes 数组必须恰好包含 9 个引用
2. 每个引用必须包含准确的 MM:SS 格式时间戳
3. 章节划分要合理，一般 3-5 个章节
4. 内容要精炼，适合视觉呈现
5. 优先选择有传播价值的金句和洞察

输出必须是合法的 JSON，不要包含任何其他文本。`;
}

/**
 * 生成用户提示词
 * @param {string} transcript - 字幕文本
 * @returns {string}
 */
function generateUserPrompt(transcript) {
  return `请分析以下视频字幕：

${transcript}

请按照系统提示的格式输出 JSON。`;
}

/**
 * 验证 LLM 响应格式
 * @param {Object} response - LLM 返回的 JSON
 * @returns {Object} { valid: boolean, errors: string[] }
 */
function validateResponse(response) {
  const errors = [];
  
  // 检查必需字段
  const required = ['title', 'one_liner', 'structure', 'quotes'];
  for (const field of required) {
    if (!(field in response)) {
      errors.push(`缺少必需字段: ${field}`);
    }
  }
  
  // 检查 quotes 长度
  if (response.quotes) {
    if (!Array.isArray(response.quotes)) {
      errors.push('quotes 必须是数组');
    } else if (response.quotes.length !== 9) {
      errors.push(`quotes 数组长度必须是 9，当前为 ${response.quotes.length}`);
    }
    
    // 检查每个 quote 的必需字段
    const validCategories = ['核心洞察', '金句', '方法论', '故事/案例', '情感共鸣', '反常识观点', '行动建议'];
    response.quotes.forEach((quote, index) => {
      if (!quote.text) errors.push(`quotes[${index}] 缺少 text`);
      if (!quote.timestamp) errors.push(`quotes[${index}] 缺少 timestamp`);
      if (!quote.category) errors.push(`quotes[${index}] 缺少 category`);
      if (quote.category && !validCategories.includes(quote.category)) {
        errors.push(`quotes[${index}] category 无效: ${quote.category}`);
      }
      // 检查时间戳格式
      if (quote.timestamp && !/^\d{2}:\d{2}$/.test(quote.timestamp)) {
        errors.push(`quotes[${index}] timestamp 格式错误: ${quote.timestamp}`);
      }
    });
  }
  
  // 检查 structure
  if (response.structure) {
    if (!Array.isArray(response.structure)) {
      errors.push('structure 必须是数组');
    } else {
      response.structure.forEach((section, index) => {
        if (!section.timestamp) errors.push(`structure[${index}] 缺少 timestamp`);
        if (!section.title) errors.push(`structure[${index}] 缺少 title`);
        if (!section.summary) errors.push(`structure[${index}] 缺少 summary`);
        if (section.timestamp && !/^\d{2}:\d{2}$/.test(section.timestamp)) {
          errors.push(`structure[${index}] timestamp 格式错误: ${section.timestamp}`);
        }
      });
    }
  }
  
  return {
    valid: errors.length === 0,
    errors
  };
}

/**
 * 调用 OpenAI API
 */
async function callOpenAI(messages, apiKey, model, maxRetries = 3) {
  const config = PROVIDERS.openai;
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(`${config.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: config.headers(apiKey),
        body: JSON.stringify({
          model: model || config.defaultModel,
          messages,
          temperature: 0.7,
          response_format: { type: 'json_object' }
        })
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(`OpenAI API 错误: ${error.error?.message || response.statusText}`);
      }
      
      const data = await response.json();
      return data.choices[0].message.content;
      
    } catch (error) {
      if (attempt === maxRetries) throw error;
      console.warn(`OpenAI 调用失败 (尝试 ${attempt}/${maxRetries}):`, error.message);
      await delay(1000 * attempt);
    }
  }
}

/**
 * 调用 Claude API
 */
async function callClaude(messages, apiKey, model, maxRetries = 3) {
  const config = PROVIDERS.claude;
  
  // 转换消息格式
  const systemMessage = messages.find(m => m.role === 'system')?.content || '';
  const userMessages = messages.filter(m => m.role !== 'system');
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(`${config.baseUrl}/messages`, {
        method: 'POST',
        headers: config.headers(apiKey),
        body: JSON.stringify({
          model: model || config.defaultModel,
          max_tokens: 4096,
          system: systemMessage,
          messages: userMessages
        })
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(`Claude API 错误: ${error.error?.message || response.statusText}`);
      }
      
      const data = await response.json();
      return data.content[0].text;
      
    } catch (error) {
      if (attempt === maxRetries) throw error;
      console.warn(`Claude 调用失败 (尝试 ${attempt}/${maxRetries}):`, error.message);
      await delay(1000 * attempt);
    }
  }
}

/**
 * 调用 Groq API (OpenAI 兼容格式)
 */
async function callGroq(messages, apiKey, model, maxRetries = 3) {
  const config = PROVIDERS.groq;
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(`${config.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: config.headers(apiKey),
        body: JSON.stringify({
          model: model || config.defaultModel,
          messages,
          temperature: 0.7,
          response_format: { type: 'json_object' }
        })
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(`Groq API 错误: ${error.error?.message || response.statusText}`);
      }
      
      const data = await response.json();
      return data.choices[0].message.content;
      
    } catch (error) {
      if (attempt === maxRetries) throw error;
      console.warn(`Groq 调用失败 (尝试 ${attempt}/${maxRetries}):`, error.message);
      await delay(1000 * attempt);
    }
  }
}

/**
 * 调用 OpenRouter API
 */
async function callOpenRouter(messages, apiKey, model, maxRetries = 3) {
  const config = PROVIDERS.openrouter;
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(`${config.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: config.headers(apiKey),
        body: JSON.stringify({
          model: model || config.defaultModel,
          messages,
          temperature: 0.7
        })
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(`OpenRouter API 错误: ${error.error?.message || response.statusText}`);
      }
      
      const data = await response.json();
      return data.choices[0].message.content;
      
    } catch (error) {
      if (attempt === maxRetries) throw error;
      console.warn(`OpenRouter 调用失败 (尝试 ${attempt}/${maxRetries}):`, error.message);
      await delay(1000 * attempt);
    }
  }
}

/**
 * 延迟函数
 */
function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * 解析 LLM 响应
 * 处理可能的 JSON 格式问题
 */
function parseLLMResponse(content) {
  // 尝试直接解析
  try {
    return JSON.parse(content);
  } catch (e) {
    // 尝试提取 JSON 代码块
    const jsonMatch = content.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (jsonMatch) {
      try {
        return JSON.parse(jsonMatch[1].trim());
      } catch (e2) {
        // 继续尝试其他方法
      }
    }
    
    // 尝试提取花括号内的内容
    const braceMatch = content.match(/\{[\s\S]*\}/);
    if (braceMatch) {
      try {
        return JSON.parse(braceMatch[0]);
      } catch (e3) {
        throw new Error('无法解析 LLM 响应为有效 JSON');
      }
    }
    
    throw new Error('LLM 响应中未找到 JSON 内容');
  }
}

/**
 * 主函数: 视频内容摘要
 * @param {string} transcript - 视频字幕文本
 * @param {Object} options - 配置选项
 * @param {string} options.provider - 提供商: 'openai' | 'claude' | 'groq' | 'openrouter'
 * @param {string} options.apiKey - API Key (可选，默认从配置读取)
 * @param {string} options.model - 模型名称 (可选)
 * @returns {Promise<Object>} 结构化摘要数据
 */
async function summarizeVideo(transcript, options = {}) {
  const config = getConfig();
  const provider = options.provider || config.llmProvider || 'openai';
  const apiKey = options.apiKey || config[`${provider}ApiKey`];
  
  if (!apiKey) {
    throw new Error(`未配置 ${provider} API Key`);
  }
  
  if (!PROVIDERS[provider]) {
    throw new Error(`不支持的提供商: ${provider}`);
  }
  
  // 构建消息
  const messages = [
    { role: 'system', content: generateSystemPrompt() },
    { role: 'user', content: generateUserPrompt(transcript) }
  ];
  
  // 调用对应 API
  let content;
  switch (provider) {
    case 'openai':
      content = await callOpenAI(messages, apiKey, options.model);
      break;
    case 'claude':
      content = await callClaude(messages, apiKey, options.model);
      break;
    case 'groq':
      content = await callGroq(messages, apiKey, options.model);
      break;
    case 'openrouter':
      content = await callOpenRouter(messages, apiKey, options.model);
      break;
    default:
      throw new Error(`未实现的提供商: ${provider}`);
  }
  
  // 解析响应
  const parsed = parseLLMResponse(content);
  
  // 验证格式
  const validation = validateResponse(parsed);
  if (!validation.valid) {
    throw new Error(`响应格式验证失败: ${validation.errors.join(', ')}`);
  }
  
  return parsed;
}

/**
 * 批量处理多个视频
 * @param {Array<{videoId: string, transcript: string}>} videos - 视频列表
 * @param {Object} options - 配置选项
 * @returns {Promise<Array<{videoId: string, result: Object, error: string}>>}
 */
async function summarizeBatch(videos, options = {}) {
  const results = [];
  
  for (const video of videos) {
    try {
      const result = await summarizeVideo(video.transcript, options);
      results.push({ videoId: video.videoId, result, error: null });
    } catch (error) {
      results.push({ videoId: video.videoId, result: null, error: error.message });
    }
    
    // 避免速率限制
    if (options.delayBetween) {
      await delay(options.delayBetween);
    }
  }
  
  return results;
}

/**
 * 获取可用的 LLM 提供商列表
 * @returns {Array<Object>}
 */
function getAvailableProviders() {
  const config = getConfig();
  
  return Object.entries(PROVIDERS).map(([key, provider]) => ({
    key,
    name: provider.name,
    defaultModel: provider.defaultModel,
    available: !!config[`${key}ApiKey`],
    models: provider.models
  }));
}

/**
 * 估算 token 数量 (简单估算)
 * @param {string} text - 文本
 * @returns {number}
 */
function estimateTokens(text) {
  // 粗略估算: 中文约 1 字符 = 1 token，英文约 4 字符 = 1 token
  const chineseChars = (text.match(/[\u4e00-\u9fa5]/g) || []).length;
  const otherChars = text.length - chineseChars;
  return Math.ceil(chineseChars + otherChars / 4);
}

module.exports = {
  summarizeVideo,
  summarizeBatch,
  validateResponse,
  getAvailableProviders,
  estimateTokens,
  generateSystemPrompt,
  generateUserPrompt,
  PROVIDERS,
  RESPONSE_SCHEMA
};
