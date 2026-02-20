/**
 * 拾光剪 Light Picker - 主应用逻辑
 */

// DOM 元素引用
const elements = {
    urlInput: document.getElementById('youtube-url'),
    urlStatus: document.getElementById('url-status'),
    urlError: document.getElementById('url-error'),
    startBtn: document.getElementById('start-btn'),
    btnText: document.getElementById('btn-text'),
    btnLoading: document.getElementById('btn-loading'),
    settingsToggle: document.getElementById('settings-toggle'),
    settingsPanel: document.getElementById('settings-panel'),
    settingsArrow: document.getElementById('settings-arrow'),
    apiKeyInput: document.getElementById('api-key'),
};

// 状态管理
const state = {
    isLoading: false,
    isSettingsOpen: false,
    videoId: null,
};

// LocalStorage 键名
const STORAGE_KEYS = {
    API_KEY: 'light_picker_api_key',
};

/**
 * 初始化应用
 */
function init() {
    loadStoredApiKey();
    bindEvents();
    console.log('🎬 拾光剪 Light Picker 已初始化');
}

/**
 * 绑定事件监听器
 */
function bindEvents() {
    // URL 输入验证
    elements.urlInput.addEventListener('input', handleUrlInput);
    elements.urlInput.addEventListener('paste', (e) => {
        setTimeout(() => handleUrlInput(e), 0);
    });
    
    // 开始按钮
    elements.startBtn.addEventListener('click', handleStart);
    
    // 设置面板切换
    elements.settingsToggle.addEventListener('click', toggleSettings);
    
    // API Key 保存
    elements.apiKeyInput.addEventListener('change', saveApiKey);
    elements.apiKeyInput.addEventListener('blur', saveApiKey);
}

/**
 * 处理 URL 输入
 */
function handleUrlInput(e) {
    const url = e.target.value.trim();
    
    if (!url) {
        clearUrlStatus();
        return;
    }
    
    const videoId = extractVideoId(url);
    
    if (videoId) {
        state.videoId = videoId;
        showUrlValid();
        elements.startBtn.disabled = false;
    } else {
        state.videoId = null;
        showUrlInvalid('请输入有效的 YouTube 链接');
        elements.startBtn.disabled = true;
    }
}

/**
 * 提取 YouTube Video ID
 * 支持格式:
 * - https://www.youtube.com/watch?v=VIDEO_ID
 * - https://youtu.be/VIDEO_ID
 * - https://www.youtube.com/embed/VIDEO_ID
 * - https://www.youtube.com/v/VIDEO_ID
 * - https://www.youtube.com/shorts/VIDEO_ID
 * 
 * @param {string} url - YouTube URL
 * @returns {string|null} - Video ID 或 null
 */
function extractVideoId(url) {
    if (!url) return null;
    
    const patterns = [
        // 标准 watch 链接
        /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/v\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
        // 短链接
        /youtu\.be\/([a-zA-Z0-9_-]{11})/,
    ];
    
    for (const pattern of patterns) {
        const match = url.match(pattern);
        if (match && match[1]) {
            return match[1];
        }
    }
    
    return null;
}

/**
 * 显示 URL 有效状态
 */
function showUrlValid() {
    elements.urlStatus.classList.remove('hidden');
    elements.urlError.classList.add('hidden');
    elements.urlInput.classList.remove('border-red-500');
    elements.urlInput.classList.add('border-green-500');
}

/**
 * 显示 URL 无效状态
 */
function showUrlInvalid(message) {
    elements.urlStatus.classList.add('hidden');
    elements.urlError.textContent = message;
    elements.urlError.classList.remove('hidden');
    elements.urlInput.classList.add('border-red-500');
    elements.urlInput.classList.remove('border-green-500');
}

/**
 * 清除 URL 状态
 */
function clearUrlStatus() {
    elements.urlStatus.classList.add('hidden');
    elements.urlError.classList.add('hidden');
    elements.urlInput.classList.remove('border-red-500', 'border-green-500');
}

/**
 * 处理开始按钮点击
 */
async function handleStart() {
    if (!state.videoId || state.isLoading) return;
    
    const apiKey = elements.apiKeyInput.value.trim();
    if (!apiKey) {
        alert('请先设置 API Key（推荐 Groq，免费且快速）');
        toggleSettings(true);
        elements.apiKeyInput.focus();
        return;
    }
    
    setLoading(true);
    
    try {
        console.log('🎬 开始处理视频:', state.videoId);
        
        // 使用 AI 模块处理视频
        const provider = detectProvider(apiKey);
        const result = await AIModule.processVideo(state.videoId, apiKey, { provider });
        
        console.log('✅ 处理完成:', result);
        
        // 显示结果
        showResults(result.summary);
        
    } catch (error) {
        console.error('❌ 处理失败:', error);
        alert('处理失败: ' + error.message);
    } finally {
        setLoading(false);
    }
}

/**
 * 设置加载状态
 */
function setLoading(isLoading) {
    state.isLoading = isLoading;
    elements.startBtn.disabled = isLoading;
    
    if (isLoading) {
        elements.btnText.textContent = '拾光中...';
        elements.btnLoading.classList.remove('hidden');
    } else {
        elements.btnText.textContent = '开始拾光';
        elements.btnLoading.classList.add('hidden');
    }
}

/**
 * 检测 API Key 类型并返回对应提供商
 * @param {string} apiKey - API Key
 * @returns {string} 提供商名称
 */
function detectProvider(apiKey) {
    if (apiKey.startsWith('sk-') && !apiKey.startsWith('sk-or-')) {
        // Kimi Key 格式也是 sk-开头，需要进一步判断
        // 这里简单处理：如果包含特定字符可能是 Kimi
        // 实际使用时会根据 API 响应判断
        return 'kimi';
    } else if (apiKey.startsWith('gsk_')) {
        return 'groq';
    } else if (apiKey.startsWith('sk-or-')) {
        return 'openrouter';
    }
    // 默认尝试 kimi
    return 'kimi';
}

/**
 * 显示处理结果
 * @param {Object} summary - AI 生成的摘要数据
 */
function showResults(summary) {
    const resultContainer = document.getElementById('result-container');
    const mindmapContainer = document.getElementById('mindmap-container');
    const quotesContainer = document.getElementById('quotes-container');
    
    // 渲染思维导图
    if (typeof LightPickerMindMap !== 'undefined') {
        LightPickerMindMap.renderMindMap(summary, mindmapContainer);
    }
    
    // 渲染金句海报
    if (typeof QuotesModule !== 'undefined') {
        QuotesModule.renderQuotes(summary.quotes, quotesContainer);
    }
    
    // 显示结果容器
    resultContainer.classList.remove('hidden');
    resultContainer.scrollIntoView({ behavior: 'smooth' });
    
    // 绑定下载按钮
    document.getElementById('download-mindmap').addEventListener('click', () => {
        if (typeof LightPickerMindMap !== 'undefined') {
            const container = document.querySelector('#mindmap-container > div');
            LightPickerMindMap.exportMindMap(container);
        }
    });
}

/**
 * 切换设置面板
 */
function toggleSettings(forceOpen = null) {
    const shouldOpen = forceOpen !== null ? forceOpen : !state.isSettingsOpen;
    state.isSettingsOpen = shouldOpen;
    
    if (shouldOpen) {
        elements.settingsPanel.classList.remove('hidden');
        elements.settingsArrow.classList.add('rotate-180');
    } else {
        elements.settingsPanel.classList.add('hidden');
        elements.settingsArrow.classList.remove('rotate-180');
    }
}

/**
 * 保存 API Key 到 LocalStorage
 */
function saveApiKey() {
    const apiKey = elements.apiKeyInput.value.trim();
    if (apiKey) {
        localStorage.setItem(STORAGE_KEYS.API_KEY, apiKey);
        console.log('🔐 API Key 已保存');
    } else {
        localStorage.removeItem(STORAGE_KEYS.API_KEY);
    }
}

/**
 * 从 LocalStorage 加载 API Key
 */
function loadStoredApiKey() {
    const storedKey = localStorage.getItem(STORAGE_KEYS.API_KEY);
    if (storedKey) {
        elements.apiKeyInput.value = storedKey;
        console.log('🔐 API Key 已加载');
    }
}

// 启动应用
document.addEventListener('DOMContentLoaded', init);