/**
 * 拾光剪 - AI 模块 (浏览器版)
 * 整合 YouTube 字幕提取、Whisper、LLM API
 */

const AIModule = {
  // 配置
  config: {
    // 默认使用 Groq (免费且快速)
    defaultProvider: 'groq',
    
    // 提供商配置
    providers: {
      kimi: {
        name: 'Kimi (Moonshot)',
        apiUrl: 'https://api.moonshot.cn/v1/chat/completions',
        models: ['moonshot-v1-8k', 'moonshot-v1-32k', 'moonshot-v1-128k']
      },
      groq: {
        name: 'Groq',
        apiUrl: 'https://api.groq.com/openai/v1/chat/completions',
        models: ['llama-3.3-70b-versatile', 'gemma2-9b-it']
      },
      openai: {
        name: 'OpenAI',
        apiUrl: 'https://api.openai.com/v1/chat/completions',
        models: ['gpt-4o-mini', 'gpt-4o']
      },
      openrouter: {
        name: 'OpenRouter',
        apiUrl: 'https://openrouter.ai/api/v1/chat/completions',
        models: ['google/gemma-2-9b-it', 'meta-llama/llama-3.3-70b-instruct']
      }
    }
  },

  /**
   * 提取 YouTube 字幕
   * 使用 Invidious 实例获取字幕 (无需 API Key)
   * @param {string} videoId - YouTube 视频 ID
   * @returns {Promise<Array|null>} 字幕数组或 null
   */
  async extractSubtitles(videoId) {
    // Invidious 实例列表
    const invidiousInstances = [
      'https://iv.datura.network',
      'https://iv.nboeck.de',
      'https://iv.melmac.space'
    ];
    
    for (const instance of invidiousInstances) {
      try {
        const response = await fetch(`${instance}/api/v1/captions/${videoId}`);
        if (!response.ok) continue;
        
        const captions = await response.json();
        if (captions && captions.captions && captions.captions.length > 0) {
          // 获取第一个可用字幕
          const caption = captions.captions[0];
          const captionResponse = await fetch(`${instance}${caption.url}`);
          const captionText = await captionResponse.text();
          
          // 解析 VTT/SRT 格式
          return this.parseCaptions(captionText);
        }
      } catch (error) {
        console.warn(`Invidious 实例 ${instance} 失败:`, error);
        continue;
      }
    }
    
    return null;
  },

  /**
   * 解析字幕文本 (VTT/SRT)
   * @param {string} text - 原始字幕文本
   * @returns {Array} 字幕数组
   */
  parseCaptions(text) {
    const lines = text.split('\n');
    const subtitles = [];
    let current = null;
    
    for (const line of lines) {
      // 跳过空行和序号
      if (!line.trim() || /^\d+$/.test(line.trim())) continue;
      
      // 匹配时间戳 (00:00:00,000 --> 00:00:00,000)
      const timeMatch = line.match(/(\d{2}:\d{2}:\d{2}[,.]\d{3})\s*-->\s*(\d{2}:\d{2}:\d{2}[,.]\d{3})/);
      if (timeMatch) {
        if (current) subtitles.push(current);
        current = {
          start: this.timeToSeconds(timeMatch[1]),
          end: this.timeToSeconds(timeMatch[2]),
          text: ''
        };
      } else if (current) {
        current.text += (current.text ? ' ' : '') + line.trim();
      }
    }
    
    if (current) subtitles.push(current);
    return subtitles;
  },

  /**
   * 时间字符串转秒数
   * @param {string} time - 时间字符串 (00:00:00,000)
   * @returns {number} 秒数
   */
  timeToSeconds(time) {
    const parts = time.replace(',', '.').split(':');
    return parseInt(parts[0]) * 3600 + parseInt(parts[1]) * 60 + parseFloat(parts[2]);
  },

  /**
   * 字幕数组转文本
   * @param {Array} subtitles - 字幕数组
   * @returns {string} 合并后的文本
   */
  subtitlesToText(subtitles) {
    return subtitles.map(s => s.text).join(' ');
  },

  /**
   * 调用 LLM API 生成摘要
   * @param {string} transcript - 转录文本
   * @param {string} apiKey - API Key
   * @param {string} provider - 提供商 (groq/openai/openrouter)
   * @returns {Promise<Object>} 结构化摘要
   */
  async summarizeVideo(transcript, apiKey, provider = 'groq') {
    const config = this.config.providers[provider];
    if (!config) throw new Error(`不支持的提供商: ${provider}`);
    
    const prompt = this.buildPrompt(transcript);
    
    const response = await fetch(config.apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
        ...(provider === 'openrouter' ? { 'HTTP-Referer': window.location.href } : {})
      },
      body: JSON.stringify({
        model: config.models[0],
        messages: [
          {
            role: 'system',
            content: '你是一位擅长结构化思考和视觉表达的内容策展人。输出必须是有效的 JSON 格式。'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 2000
      })
    });
    
    if (!response.ok) {
      const error = await response.text();
      throw new Error(`API 请求失败: ${error}`);
    }
    
    const data = await response.json();
    const content = data.choices[0].message.content;
    
    // 解析 JSON
    return this.parseResponse(content);
  },

  /**
   * 构建 Prompt
   * @param {string} transcript - 转录文本
   * @returns {string} Prompt
   */
  buildPrompt(transcript) {
    return `分析以下视频转录文本，输出 JSON 格式：

转录文本：
"""
${transcript.slice(0, 8000)}
"""

请输出以下 JSON 结构：
{
  "title": "视频标题（带 emoji，20字以内）",
  "one_liner": "一句话核心洞察（30字以内）",
  "structure": [
    {
      "emoji": "相关emoji",
      "heading": "章节标题（带emoji，10字以内）",
      "bullet_points": ["要点1", "要点2", "要点3"]
    }
  ],
  "quotes": [
    {
      "text": "金句原文（15-30字）",
      "context": "上下文说明（10字以内）",
      "timestamp": "MM:SS"
    }
  ]
}

要求：
- structure 包含 3-5 个章节
- quotes 恰好 9 条，覆盖不同角度
- 所有标题和要点多用 emoji
- 风格：启发性、 actionable、适合社交分享
- 必须是有效的 JSON 格式，不要包含 markdown 代码块标记`;
  },

  /**
   * 解析 LLM 响应
   * @param {string} content - API 返回的内容
   * @returns {Object} 解析后的数据
   */
  parseResponse(content) {
    // 尝试提取 JSON
    let jsonStr = content;
    
    // 如果包含 markdown 代码块，提取其中的 JSON
    const codeBlockMatch = content.match(/```json\s*([\s\S]*?)```/);
    if (codeBlockMatch) {
      jsonStr = codeBlockMatch[1];
    }
    
    try {
      const data = JSON.parse(jsonStr);
      
      // 验证必要字段
      if (!data.title || !data.one_liner || !Array.isArray(data.structure) || !Array.isArray(data.quotes)) {
        throw new Error('响应缺少必要字段');
      }
      
      // 验证 quotes 数量
      if (data.quotes.length !== 9) {
        console.warn(`警告: quotes 数量应为 9，实际为 ${data.quotes.length}`);
      }
      
      return data;
    } catch (error) {
      console.error('JSON 解析失败:', error);
      console.log('原始内容:', content);
      throw new Error('无法解析 LLM 响应');
    }
  },

  /**
   * 完整的视频处理流程
   * @param {string} videoId - YouTube 视频 ID
   * @param {string} apiKey - API Key
   * @param {Object} options - 选项
   * @returns {Promise<Object>} 处理结果
   */
  async processVideo(videoId, apiKey, options = {}) {
    console.log('🎬 开始处理视频:', videoId);
    
    // 1. 提取字幕
    const subtitles = await this.extractSubtitles(videoId);
    if (!subtitles) {
      throw new Error('无法获取视频字幕，该视频可能没有字幕或字幕被禁用');
    }
    console.log('✅ 字幕提取完成，共', subtitles.length, '条');
    
    // 2. 转录文本
    const transcript = this.subtitlesToText(subtitles);
    console.log('📝 转录文本长度:', transcript.length, '字符');
    
    // 3. AI 摘要
    const summary = await this.summarizeVideo(
      transcript, 
      apiKey, 
      options.provider || this.config.defaultProvider
    );
    console.log('✅ AI 摘要完成');
    
    return {
      videoId,
      subtitles,
      transcript,
      summary
    };
  }
};

// 浏览器全局变量
if (typeof window !== 'undefined') {
  window.AIModule = AIModule;
}

// ES Module 导出
if (typeof module !== 'undefined' && module.exports) {
  module.exports = AIModule;
}
