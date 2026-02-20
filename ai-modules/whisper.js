/**
 * Whisper 语音识别模块 (备选方案)
 * 当 YouTube 无字幕时使用
 * 
 * 支持方案:
 * 1. whisper-web (WASM) - 浏览器本地运行
 * 2. OpenAI Whisper API - 云端调用
 * 3. 其他兼容 API (Groq, etc.)
 */

const { getConfig } = require('./config');

/**
 * Whisper 配置选项
 */
const WHISPER_CONFIG = {
  // 模型选择
  model: 'whisper-1', // OpenAI API 默认模型
  
  // WASM 模型 (用于浏览器本地运行)
  wasmModels: {
    tiny: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-tiny.bin',
    base: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-base.bin',
    small: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-small.bin'
  },
  
  // 语言设置
  language: 'zh', // 自动检测: 'auto'
  
  // 响应格式
  responseFormat: 'verbose_json', // 'json', 'text', 'srt', 'verbose_json'
  
  // 时间戳粒度
  timestampGranularities: ['word', 'segment']
};

/**
 * 检查 whisper-web (WASM) 可行性
 * 返回浏览器环境下的可行性评估
 * @returns {Object}
 */
function checkWasmFeasibility() {
  // 浏览器环境检测
  const isBrowser = typeof window !== 'undefined';
  
  if (!isBrowser) {
    return {
      feasible: false,
      reason: 'WASM 版本仅在浏览器环境中可用',
      alternatives: ['使用 OpenAI Whisper API', '使用其他云端 API']
    };
  }
  
  // 检查 WebAssembly 支持
  const hasWasm = typeof WebAssembly === 'object' && 
                  typeof WebAssembly.instantiate === 'function';
  
  // 检查 SharedArrayBuffer (多线程支持)
  const hasSharedArrayBuffer = typeof SharedArrayBuffer !== 'undefined';
  
  // 估算内存需求
  const memoryEstimate = {
    tiny: '~75MB',
    base: '~150MB',
    small: '~500MB'
  };
  
  return {
    feasible: hasWasm,
    requirements: {
      webAssembly: hasWasm,
      sharedArrayBuffer: hasSharedArrayBuffer,
      recommendedModel: hasSharedArrayBuffer ? 'base' : 'tiny'
    },
    memoryEstimate,
    implementation: '使用 whisper-web 或 @xenova/transformers',
    note: '首次加载需要下载模型文件，建议在设置中提供模型选择选项'
  };
}

/**
 * 使用 OpenAI Whisper API 转录音频
 * @param {string|Blob} audioSource - 音频URL或Blob对象
 * @param {Object} options - 配置选项
 * @returns {Promise<Array<{text: string, start: number, duration: number}>|null>}
 */
async function transcribeWithAPI(audioSource, options = {}) {
  const config = getConfig();
  const apiKey = options.apiKey || config.whisperApiKey || config.openaiApiKey;
  
  if (!apiKey) {
    throw new Error('未配置 Whisper API Key');
  }
  
  const formData = new FormData();
  
  // 处理音频源
  if (typeof audioSource === 'string') {
    // URL - 需要先下载
    const response = await fetch(audioSource);
    const blob = await response.blob();
    formData.append('file', blob, 'audio.mp3');
  } else {
    formData.append('file', audioSource, 'audio.mp3');
  }
  
  formData.append('model', options.model || WHISPER_CONFIG.model);
  formData.append('language', options.language || WHISPER_CONFIG.language);
  formData.append('response_format', 'verbose_json');
  formData.append('timestamp_granularities[]', 'segment');
  
  try {
    const response = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`
      },
      body: formData
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Whisper API 错误: ${error.error?.message || response.statusText}`);
    }
    
    const result = await response.json();
    
    // 转换为标准格式
    return result.segments.map(segment => ({
      text: segment.text.trim(),
      start: segment.start,
      duration: segment.end - segment.start
    }));
    
  } catch (error) {
    console.error('Whisper API 调用失败:', error.message);
    throw error;
  }
}

/**
 * 使用 Groq API (更快的 Whisper 替代)
 * Groq 提供免费的 Whisper 端点，速度极快
 * @param {string|Blob} audioSource - 音频URL或Blob对象
 * @param {Object} options - 配置选项
 * @returns {Promise<Array<{text: string, start: number, duration: number}>|null>}
 */
async function transcribeWithGroq(audioSource, options = {}) {
  const config = getConfig();
  const apiKey = options.apiKey || config.groqApiKey;
  
  if (!apiKey) {
    throw new Error('未配置 Groq API Key');
  }
  
  const formData = new FormData();
  
  if (typeof audioSource === 'string') {
    const response = await fetch(audioSource);
    const blob = await response.blob();
    formData.append('file', blob, 'audio.mp3');
  } else {
    formData.append('file', audioSource, 'audio.mp3');
  }
  
  formData.append('model', 'whisper-large-v3');
  formData.append('language', options.language || 'zh');
  formData.append('response_format', 'verbose_json');
  
  try {
    const response = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`
      },
      body: formData
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Groq API 错误: ${error.error?.message || response.statusText}`);
    }
    
    const result = await response.json();
    
    return result.segments.map(segment => ({
      text: segment.text.trim(),
      start: segment.start,
      duration: segment.end - segment.start
    }));
    
  } catch (error) {
    console.error('Groq API 调用失败:', error.message);
    throw error;
  }
}

/**
 * 浏览器环境: 使用 whisper-web (WASM)
 * 这是一个占位实现，实际需要在浏览器环境中集成
 * @param {Blob} audioBlob - 音频Blob
 * @param {Object} options - 配置选项
 * @returns {Promise<Array<{text: string, start: number, duration: number}>|null>}
 */
async function transcribeWithWasm(audioBlob, options = {}) {
  // 检查环境
  const feasibility = checkWasmFeasibility();
  if (!feasibility.feasible) {
    throw new Error(feasibility.reason);
  }
  
  // 这里是一个集成示例
  // 实际使用时需要引入 whisper-web 库
  
  /*
  // 使用 whisper-web 的示例代码:
  import { Whisper } from 'whisper-web';
  
  const whisper = new Whisper({
    model: options.model || 'base',
    language: options.language || 'zh'
  });
  
  await whisper.load();
  const result = await whisper.transcribe(audioBlob);
  
  return result.segments.map(s => ({
    text: s.text,
    start: s.start,
    duration: s.end - s.start
  }));
  */
  
  // 返回占位信息
  return {
    placeholder: true,
    message: 'WASM 转录需要在浏览器环境中实现',
    implementation: `
      推荐方案:
      1. whisper-web: https://github.com/ggerganov/whisper.cpp/tree/master/examples/whisper.wasm
      2. @xenova/transformers: npm install @xenova/transformers
      
      示例:
      import { pipeline } from '@xenova/transformers';
      const transcriber = await pipeline('automatic-speech-recognition', 'Xenova/whisper-base');
      const result = await transcriber(audioBuffer, { return_timestamps: true });
    `,
    feasibility
  };
}

/**
 * 主转录函数 - 自动选择最佳方案
 * @param {string|Blob} audioSource - 音频源
 * @param {Object} options - 配置选项
 * @param {string} options.provider - 'openai' | 'groq' | 'wasm'
 * @returns {Promise<Array<{text: string, start: number, duration: number}>|null>}
 */
async function transcribe(audioSource, options = {}) {
  const provider = options.provider || 'openai';
  
  switch (provider) {
    case 'groq':
      return transcribeWithGroq(audioSource, options);
    case 'wasm':
      return transcribeWithWasm(audioSource, options);
    case 'openai':
    default:
      return transcribeWithAPI(audioSource, options);
  }
}

/**
 * 获取推荐的转录方案
 * 根据环境和配置返回最佳选项
 * @returns {Object}
 */
function getRecommendedProvider() {
  const config = getConfig();
  
  // 优先级:
  // 1. Groq (免费且快速)
  // 2. OpenAI (稳定可靠)
  // 3. WASM (隐私优先，浏览器环境)
  
  if (config.groqApiKey) {
    return {
      provider: 'groq',
      reason: 'Groq 提供免费且快速的 Whisper 服务',
      cost: '免费额度内无费用',
      speed: '极快 (~1-2秒)'
    };
  }
  
  if (config.openaiApiKey || config.whisperApiKey) {
    return {
      provider: 'openai',
      reason: 'OpenAI Whisper API 稳定可靠',
      cost: '$0.006/分钟',
      speed: '快 (~3-5秒)'
    };
  }
  
  const wasmCheck = checkWasmFeasibility();
  if (wasmCheck.feasible) {
    return {
      provider: 'wasm',
      reason: '浏览器本地运行，保护隐私',
      cost: '免费',
      speed: '取决于设备性能',
      note: '首次加载需要下载模型文件'
    };
  }
  
  return {
    provider: null,
    reason: '未配置任何 API Key，且当前环境不支持 WASM',
    suggestion: '请配置 Groq API Key (免费) 或 OpenAI API Key'
  };
}

module.exports = {
  transcribe,
  transcribeWithAPI,
  transcribeWithGroq,
  transcribeWithWasm,
  checkWasmFeasibility,
  getRecommendedProvider,
  WHISPER_CONFIG
};
