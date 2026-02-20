# 🎬 拾光剪 (Light Picker)

> "让深度的认知，拥有动人的皮囊。"

YouTube 视频 → 复古风思维导图 + 9张金句海报的纯前端自动化工具。

---

## ✨ 功能

- 🎥 **YouTube 视频解析** — 自动提取字幕（支持多语言）
- 🧠 **AI 智能摘要** — 转录 + LLM 生成结构化内容
- 🗺️ **思维导图** — 小红书风格 3:4 比例，复古牛皮纸设计
- 🖼️ **金句海报** — 自动生成 9 张精美海报，支持批量下载
- 💾 **纯前端** — 所有数据存储在本地，保护隐私

---

## 🚀 使用方法

### 1. 获取 API Key

推荐使用 **Groq**（免费且快速）：
1. 访问 [console.groq.com](https://console.groq.com)
2. 注册账号，创建 API Key
3. 格式：`gsk_...`

或选择其他提供商：
- OpenAI: `sk-...`
- OpenRouter: `sk-or-...`

### 2. 使用工具

1. 打开 `index.html`
2. 在设置中填入 API Key
3. 粘贴 YouTube 视频链接
4. 点击"开始拾光"
5. 等待 AI 处理完成
6. 下载思维导图和金句海报

---

## 📁 文件结构

```
light-picker/
├── index.html              # 主页面
├── styles.css              # 复古牛皮纸样式
├── app.js                  # 主应用逻辑
├── mindmap.js              # 思维导图渲染模块
├── quotes.js               # 金句海报渲染模块
├── ai-modules-browser.js   # AI 能力模块（浏览器版）
├── ai-modules/             # AI 模块（Node.js版）
│   ├── youtube.js          # YouTube 字幕提取
│   ├── whisper.js          # Whisper 语音识别
│   ├── llm.js              # LLM API 集成
│   └── ...
└── README.md               # 本文档
```

---

## 🎨 设计规范

**复古牛皮纸风格：**
- 背景色：`#F5F0E1` (米黄) / `#E8DCC4` (深牛皮)
- 文字色：`#3D3D3D` (深灰) / `#8B4513` (棕色强调)
- 字体：Noto Serif SC (正文) + Ma Shan Zheng (标题)

**小红书规格：**
- 思维导图：1080 × 1440 (3:4)
- 金句海报：1080 × 1440 (3:4)

---

## ⚙️ 技术栈

- **前端**: Vanilla JS + Tailwind CSS
- **AI**: Groq/OpenAI/OpenRouter API
- **导出**: html2canvas
- **字幕**: Invidious API (无需 YouTube API Key)

---

## 🔒 隐私说明

- API Key 仅存储在浏览器 LocalStorage
- 视频处理在本地完成，不经过第三方服务器
- 所有数据不上传云端

---

## 📝 开发日志

**2026-02-20** — 使用 Superpowers 工作流完成 MVP
- ✅ UI 基础模块
- ✅ 思维导图渲染
- ✅ 金句海报生成
- ✅ AI 能力集成

---

## 🙏 致谢

- 设计灵感: [obra/superpowers](https://github.com/obra/superpowers)
- 字体: Google Fonts (Noto Serif SC, Ma Shan Zheng)
- 图标: Tailwind CSS Heroicons

---

Made with ❤️ using Superpowers workflow
