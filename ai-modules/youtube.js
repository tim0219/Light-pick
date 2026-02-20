/**
 * YouTube字幕提取模块
 * 优先获取YouTube自带字幕，支持多语言
 */

const YOUTUBE_API_KEY = process.env.YOUTUBE_API_KEY || '';

/**
 * 从YouTube视频ID提取字幕
 * @param {string} videoId - YouTube视频ID
 * @param {Object} options - 配置选项
 * @param {string} options.lang - 首选语言代码 (默认: 'zh' 或 'en')
 * @returns {Promise<Array<{text: string, start: number, duration: number}>|null>}
 */
async function extractSubtitles(videoId, options = {}) {
  const { lang = 'zh' } = options;
  
  try {
    // 方法1: 尝试使用 YouTube Transcript API (第三方)
    const transcript = await fetchTranscriptFromAPI(videoId, lang);
    if (transcript && transcript.length > 0) {
      return transcript;
    }
    
    // 方法2: 尝试使用 invidious 实例获取字幕
    const invidiousTranscript = await fetchTranscriptFromInvidious(videoId, lang);
    if (invidiousTranscript && invidiousTranscript.length > 0) {
      return invidiousTranscript;
    }
    
    // 方法3: 使用 YouTube Data API v3 (需要API Key)
    if (YOUTUBE_API_KEY) {
      const apiTranscript = await fetchTranscriptFromYouTubeAPI(videoId, lang);
      if (apiTranscript && apiTranscript.length > 0) {
        return apiTranscript;
      }
    }
    
    // 无字幕可用
    return null;
  } catch (error) {
    console.error('提取字幕失败:', error.message);
    return null;
  }
}

/**
 * 通过 YouTube Transcript API 获取字幕
 * 使用 youtube-transcript 库的逻辑或类似实现
 */
async function fetchTranscriptFromAPI(videoId, lang) {
  try {
    // 尝试获取视频页面中的字幕数据
    const videoUrl = `https://www.youtube.com/watch?v=${videoId}`;
    const response = await fetch(videoUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    
    const html = await response.text();
    
    // 提取 ytInitialPlayerResponse
    const playerResponseMatch = html.match(/ytInitialPlayerResponse\s*=\s*({.+?});/);
    if (!playerResponseMatch) {
      return null;
    }
    
    const playerResponse = JSON.parse(playerResponseMatch[1]);
    
    // 获取字幕轨道
    const captionTracks = playerResponse?.captions?.captionTracks;
    if (!captionTracks || captionTracks.length === 0) {
      return null;
    }
    
    // 选择最佳字幕轨道
    const track = selectBestTrack(captionTracks, lang);
    if (!track) {
      return null;
    }
    
    // 获取字幕内容
    const transcriptResponse = await fetch(track.baseUrl);
    if (!transcriptResponse.ok) {
      return null;
    }
    
    const transcriptXml = await transcriptResponse.text();
    return parseTranscriptXML(transcriptXml);
    
  } catch (error) {
    console.error('API获取字幕失败:', error.message);
    return null;
  }
}

/**
 * 通过 Invidious 实例获取字幕
 * Invidious 是 YouTube 的开源替代前端
 */
async function fetchTranscriptFromInvidious(videoId, lang) {
  const invidiousInstances = [
    'https://iv.datura.network',
    'https://iv.nboeck.de',
    'https://iv.melmac.space'
  ];
  
  for (const instance of invidiousInstances) {
    try {
      const apiUrl = `${instance}/api/v1/captions/${videoId}?label=${lang}`;
      const response = await fetch(apiUrl, { timeout: 5000 });
      
      if (!response.ok) continue;
      
      const data = await response.json();
      if (data.captions && data.captions.length > 0) {
        // 转换为标准格式
        return data.captions.map(caption => ({
          text: caption.text || caption.content || '',
          start: caption.start || caption.startMs / 1000 || 0,
          duration: caption.duration || caption.dur || 5
        }));
      }
    } catch (error) {
      continue;
    }
  }
  
  return null;
}

/**
 * 通过 YouTube Data API v3 获取字幕
 * 注意: 需要 API Key，且字幕可能需要额外权限
 */
async function fetchTranscriptFromYouTubeAPI(videoId, lang) {
  try {
    // 获取视频的字幕列表
    const captionsUrl = `https://www.googleapis.com/youtube/v3/captions?part=snippet&videoId=${videoId}&key=${YOUTUBE_API_KEY}`;
    const response = await fetch(captionsUrl);
    
    if (!response.ok) {
      return null;
    }
    
    const data = await response.json();
    if (!data.items || data.items.length === 0) {
      return null;
    }
    
    // 注意: YouTube Data API 下载字幕需要 OAuth2 认证
    // 这里仅返回可用性信息，实际下载需要额外实现
    console.log('找到字幕轨道:', data.items.map(item => ({
      language: item.snippet.language,
      name: item.snippet.name
    })));
    
    return null; // 需要 OAuth2 才能下载
    
  } catch (error) {
    console.error('YouTube API 获取字幕失败:', error.message);
    return null;
  }
}

/**
 * 选择最佳字幕轨道
 */
function selectBestTrack(tracks, preferredLang) {
  // 优先选择用户指定语言
  const preferredTrack = tracks.find(t => 
    t.languageCode === preferredLang || 
    t.languageCode.startsWith(preferredLang)
  );
  
  if (preferredTrack) return preferredTrack;
  
  // 其次选择中文
  const chineseTrack = tracks.find(t => 
    t.languageCode === 'zh' || 
    t.languageCode === 'zh-CN' ||
    t.languageCode === 'zh-TW'
  );
  
  if (chineseTrack) return chineseTrack;
  
  // 再次选择英文
  const englishTrack = tracks.find(t => t.languageCode === 'en');
  if (englishTrack) return englishTrack;
  
  // 最后选择第一个可用轨道
  return tracks[0];
}

/**
 * 解析 YouTube 字幕 XML
 */
function parseTranscriptXML(xml) {
  const regex = /<text start="([\d.]+)" dur="([\d.]+)">(.+?)<\/text>/g;
  const captions = [];
  let match;
  
  while ((match = regex.exec(xml)) !== null) {
    const start = parseFloat(match[1]);
    const duration = parseFloat(match[2]);
    // 解码 HTML 实体
    const text = match[3]
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/<\/?[^>]+(>|$)/g, ''); // 移除 HTML 标签
    
    captions.push({ text, start, duration });
  }
  
  return captions;
}

/**
 * 将字幕数组合并为完整文本
 * @param {Array} subtitles - 字幕数组
 * @returns {string}
 */
function mergeSubtitlesToText(subtitles) {
  if (!subtitles || subtitles.length === 0) return '';
  return subtitles.map(s => s.text).join(' ');
}

/**
 * 按时间段分割字幕
 * @param {Array} subtitles - 字幕数组
 * @param {number} segmentDuration - 每段时长(秒)
 * @returns {Array<{start: number, end: number, text: string}>}
 */
function segmentSubtitles(subtitles, segmentDuration = 60) {
  if (!subtitles || subtitles.length === 0) return [];
  
  const segments = [];
  let currentSegment = { start: 0, text: '' };
  
  for (const sub of subtitles) {
    if (sub.start >= currentSegment.start + segmentDuration) {
      if (currentSegment.text) {
        segments.push({
          start: currentSegment.start,
          end: sub.start,
          text: currentSegment.text.trim()
        });
      }
      currentSegment = { start: sub.start, text: sub.text };
    } else {
      currentSegment.text += ' ' + sub.text;
    }
  }
  
  // 添加最后一段
  if (currentSegment.text) {
    const lastSub = subtitles[subtitles.length - 1];
    segments.push({
      start: currentSegment.start,
      end: lastSub.start + lastSub.duration,
      text: currentSegment.text.trim()
    });
  }
  
  return segments;
}

module.exports = {
  extractSubtitles,
  mergeSubtitlesToText,
  segmentSubtitles
};
