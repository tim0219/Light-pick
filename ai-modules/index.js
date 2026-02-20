/**
 * AI 模块入口文件
 * 统一导出所有 AI 相关功能
 */

const config = require('./config');
const youtube = require('./youtube');
const whisper = require('./whisper');
const llm = require('./llm');

module.exports = {
  // 配置管理
  config,
  
  // YouTube 字幕提取
  youtube,
  
  // Whisper 语音识别
  whisper,
  
  // LLM 摘要生成
  llm,
  
  // 便捷函数
  
  /**
   * 处理 YouTube 视频：提取字幕并生成摘要
   * @param {string} videoId - YouTube 视频 ID
   * @param {Object} options - 配置选项
   * @returns {Promise<Object>}
   */
  async processYouTubeVideo(videoId, options = {}) {
    // 1. 尝试获取 YouTube 字幕
    let subtitles = await youtube.extractSubtitles(videoId, options);
    
    // 2. 如果没有字幕，使用 Whisper 转录 (需要音频源)
    if (!subtitles && options.audioSource) {
      console.log('未找到 YouTube 字幕，使用 Whisper 转录...');
      subtitles = await whisper.transcribe(options.audioSource, {
        provider: options.whisperProvider || 'openai'
      });
    }
    
    if (!subtitles) {
      throw new Error('无法获取视频字幕或音频');
    }
    
    // 3. 合并字幕为文本
    const transcript = youtube.mergeSubtitlesToText(subtitles);
    
    // 4. 使用 LLM 生成摘要
    const summary = await llm.summarizeVideo(transcript, {
      provider: options.llmProvider,
      apiKey: options.apiKey
    });
    
    return {
      videoId,
      subtitles,
      transcript,
      summary
    };
  },
  
  /**
   * 快速获取视频信息 (无需 API Key)
   * @param {string} videoId - YouTube 视频 ID
   * @returns {Promise<Object|null>}
   */
  async getVideoInfo(videoId) {
    try {
      const subtitles = await youtube.extractSubtitles(videoId);
      return {
        videoId,
        hasSubtitles: !!subtitles,
        subtitleCount: subtitles ? subtitles.length : 0
      };
    } catch (error) {
      return null;
    }
  }
};
