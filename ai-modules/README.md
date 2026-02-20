# 拾光剪 AI 模块

YouTube 视频字幕提取、语音识别和 LLM 摘要生成的 AI 能力集成。

## 文件结构

```
ai-modules/
├── index.js      # 模块入口，统一导出所有功能
├── config.js     # API 配置管理和本地存储
├── youtube.js    # YouTube 字幕提取
├── whisper.js    # Whisper 语音识别 (备选方案)
├── llm.js        # LLM API 集成 (OpenAI/Claude/Groq)
└── test.js       # Mock 测试
```

## 功能特性

### 1. YouTube 字幕提取 (youtube.js)

- 优先获取 YouTube 自带字幕
- 支持多语言选择
- 自动降级策略 (多种获取方式)
- 返回标准格式: `[{text, start, duration}]`

```javascript
const { youtube } = require('./ai-modules');

// 提取字幕
const subtitles = await youtube.extractSubtitles('VIDEO_ID', { lang: 'zh' });

// 合并为完整文本
const text = youtube.mergeSubtitlesToText(subtitles);

// 按时间段分割
const segments = youtube.segmentSubtitles(subtitles, 60); // 每60秒一段
```

### 2. Whisper 语音识别 (whisper.js)

当 YouTube 无字幕时的备选方案：

- **OpenAI Whisper API** - 稳定可靠
- **Groq API** - 免费且极速
- **WASM (浏览器)** - 本地运行，保护隐私

```javascript
const { whisper } = require('./ai-modules');

// 检查 WASM 可行性
const feasibility = whisper.checkWasmFeasibility();

// 使用 API 转录
const subtitles = await whisper.transcribe(audioBlob, {
  provider: 'groq', // 'openai' | 'groq' | 'wasm'
  language: 'zh'
});

// 获取推荐方案
const recommendation = whisper.getRecommendedProvider();
```

### 3. LLM 摘要生成 (llm.js)

支持多提供商：
- OpenAI (gpt-4o, gpt-4o-mini)
- Claude (claude-3-5-sonnet, claude-3-haiku)
- Groq (llama-3.3-70b, gemma2-9b)
- OpenRouter (聚合多种模型)

```javascript
const { llm } = require('./ai-modules');

// 生成视频摘要
const summary = await llm.summarizeVideo(transcript, {
  provider: 'openai',  // 或 'claude', 'groq', 'openrouter'
  apiKey: 'your-api-key'
});

// 返回格式:
// {
//   title: "视频标题",
//   one_liner: "一句话总结",
//   structure: [{timestamp, title, summary}],
//   quotes: [{text, timestamp, category}] // 恰好9个
// }
```

### 4. 配置管理 (config.js)

```javascript
const { config } = require('./ai-modules');

// 获取配置
const cfg = config.getConfig();

// 设置 API Key
config.setApiKey('openai', 'sk-...');
config.setApiKey('groq', 'gsk_...');

// 更新设置
config.updateConfig({
  llmProvider: 'groq',
  whisperProvider: 'groq'
});

// 导出/导入配置
const backup = config.exportConfig();
config.importConfig(backup);
```

## 快速开始

### 安装依赖

```bash
npm install
```

### 配置 API Keys

```javascript
// 方式1: 环境变量
export OPENAI_API_KEY="sk-..."
export GROQ_API_KEY="gsk_..."

// 方式2: 配置文件
const { config } = require('./ai-modules');
config.setApiKey('openai', 'sk-...');
```

### 完整示例

```javascript
const ai = require('./ai-modules');

async function main() {
  // 配置 API Key
  ai.config.setApiKey('groq', 'your-groq-api-key');
  
  // 处理 YouTube 视频
  const result = await ai.processYouTubeVideo('VIDEO_ID', {
    lang: 'zh',
    llmProvider: 'groq'
  });
  
  console.log('标题:', result.summary.title);
  console.log('摘要:', result.summary.one_liner);
  console.log('金句:', result.summary.quotes);
}

main();
```

## 测试

```bash
node test.js
```

## API Key 获取

- **OpenAI**: https://platform.openai.com/api-keys
- **Groq** (免费): https://console.groq.com/keys
- **Claude**: https://console.anthropic.com/
- **OpenRouter**: https://openrouter.ai/keys

## 注意事项

1. **API Key 安全**: 不要将 API Key 提交到版本控制
2. **Groq 推荐**: Groq 提供免费且快速的 API，适合开发测试
3. **WASM 限制**: 浏览器 WASM 方案首次加载需要下载模型 (~75-500MB)
4. **字幕获取**: YouTube 字幕获取可能受地区限制
