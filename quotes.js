/**
 * 拾光剪 - 金句海报渲染模块
 * 生成小红书风格的复古牛皮纸金句海报
 */

// Mock 数据 - 9条金句
const mockQuotesData = [
  {
    text: "计划不是为了束缚，而是为了自由",
    context: "关于灵活执行",
    visual_note: "自由飞翔的鸟"
  },
  {
    text: "大目标是由小习惯堆叠而成",
    context: "关于习惯养成",
    visual_note: "阶梯向上"
  },
  {
    text: "休息不是浪费时间，而是充电",
    context: "关于工作生活平衡",
    visual_note: "充电电池"
  },
  {
    text: "专注当下，未来自然到来",
    context: "关于正念生活",
    visual_note: "莲花静开"
  },
  {
    text: "记录是为了更好地遗忘",
    context: "关于笔记整理",
    visual_note: "笔记本与羽毛笔"
  },
  {
    text: "简单是复杂的最高境界",
    context: "关于极简主义",
    visual_note: "留白艺术"
  },
  {
    text: "拖延是害怕完美的伪装",
    context: "关于行动勇气",
    visual_note: "起跑线"
  },
  {
    text: "复盘让经验变成智慧",
    context: "关于反思成长",
    visual_note: "螺旋上升"
  },
  {
    text: "最好的时间是现在，其次是十年前",
    context: "关于立即行动",
    visual_note: "沙漏与时钟"
  }
];

/**
 * 创建单张海报的HTML
 * @param {Object} quote - 金句数据 {text, context, visual_note}
 * @param {number} index - 海报索引
 * @returns {string} HTML字符串
 */
function createQuotePosterHTML(quote, index) {
  const { text, context, visual_note } = quote;
  
  return `
    <div class="quote-poster" id="quote-poster-${index}" data-index="${index}">
      <div class="poster-container">
        <div class="poster-border top-border"></div>
        <div class="poster-content">
          <div class="quote-mark open-mark">「</div>
          <div class="quote-text">${text}</div>
          <div class="quote-mark close-mark">」</div>
          <div class="quote-context">— ${context}</div>
          ${visual_note ? `<div class="visual-note">${visual_note}</div>` : ''}
        </div>
        <div class="poster-border bottom-border"></div>
        <div class="poster-brand">拾光剪</div>
      </div>
      <button class="download-btn" onclick="downloadSingleQuote(${index})">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
          <polyline points="7 10 12 15 17 10"></polyline>
          <line x1="12" y1="15" x2="12" y2="3"></line>
        </svg>
        下载海报
      </button>
    </div>
  `;
}

/**
 * 生成海报样式CSS
 * @returns {string} CSS字符串
 */
function generatePosterStyles() {
  return `
    <style id="quote-poster-styles">
      /* 网格容器 */
      .quotes-grid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 24px;
        padding: 32px;
        max-width: 1200px;
        margin: 0 auto;
        background: #f8f8f8;
      }
      
      /* 单张海报容器 */
      .quote-poster {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 12px;
      }
      
      /* 海报主体 - 小红书风格 3:4 比例 */
      .poster-container {
        width: 360px;
        height: 480px;
        background: linear-gradient(135deg, #F5F0E1 0%, #E8DCC4 100%);
        border-radius: 8px;
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1), 
                    0 2px 8px rgba(0, 0, 0, 0.06),
                    inset 0 1px 0 rgba(255, 255, 255, 0.5);
        position: relative;
        overflow: hidden;
        display: flex;
        flex-direction: column;
        /* 牛皮纸纹理效果 */
        background-image: 
          repeating-linear-gradient(
            90deg,
            transparent,
            transparent 2px,
            rgba(139, 119, 101, 0.03) 2px,
            rgba(139, 119, 101, 0.03) 4px
          ),
          linear-gradient(135deg, #F5F0E1 0%, #E8DCC4 100%);
      }
      
      /* 顶部/底部装饰线 */
      .poster-border {
        height: 2px;
        background: linear-gradient(90deg, 
          transparent 0%, 
          rgba(139, 119, 101, 0.3) 20%, 
          rgba(139, 119, 101, 0.5) 50%, 
          rgba(139, 119, 101, 0.3) 80%, 
          transparent 100%
        );
        margin: 0 60px;
      }
      
      .top-border {
        margin-top: 48px;
      }
      
      .bottom-border {
        margin-bottom: 48px;
      }
      
      /* 内容区域 - 安全边距 */
      .poster-content {
        flex: 1;
        display: flex;
        flex-direction: column;
        justify-content: center;
        align-items: center;
        padding: 40px;
        text-align: center;
      }
      
      /* 引号装饰 */
      .quote-mark {
        font-family: "Noto Serif SC", "Source Han Serif SC", "SimSun", serif;
        font-size: 48px;
        color: rgba(139, 119, 101, 0.4);
        line-height: 1;
        user-select: none;
      }
      
      .open-mark {
        align-self: flex-start;
        margin-bottom: -16px;
        margin-left: 8px;
      }
      
      .close-mark {
        align-self: flex-end;
        margin-top: -16px;
        margin-right: 8px;
      }
      
      /* 金句文字 */
      .quote-text {
        font-family: "Noto Serif SC", "Source Han Serif SC", "SimSun", serif;
        font-size: 24px;
        line-height: 1.8;
        color: #3D3D3D;
        font-weight: 500;
        letter-spacing: 0.05em;
        text-shadow: 0 1px 1px rgba(255, 255, 255, 0.5);
      }
      
      /* 上下文说明 */
      .quote-context {
        font-family: "Noto Sans SC", "Source Han Sans SC", "Microsoft YaHei", sans-serif;
        font-size: 14px;
        color: rgba(139, 119, 101, 0.8);
        margin-top: 24px;
        font-style: italic;
      }
      
      /* 视觉笔记 */
      .visual-note {
        font-family: "Noto Sans SC", "Source Han Sans SC", sans-serif;
        font-size: 12px;
        color: rgba(139, 119, 101, 0.6);
        margin-top: 16px;
        padding: 6px 12px;
        background: rgba(255, 255, 255, 0.4);
        border-radius: 12px;
        border: 1px solid rgba(139, 119, 101, 0.15);
      }
      
      /* 品牌标识 */
      .poster-brand {
        position: absolute;
        bottom: 16px;
        right: 20px;
        font-family: "Noto Sans SC", sans-serif;
        font-size: 11px;
        color: rgba(139, 119, 101, 0.5);
        letter-spacing: 0.1em;
      }
      
      /* 下载按钮 */
      .download-btn {
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 8px 16px;
        background: #8B7765;
        color: white;
        border: none;
        border-radius: 20px;
        font-size: 13px;
        cursor: pointer;
        transition: all 0.2s ease;
        font-family: "Noto Sans SC", sans-serif;
      }
      
      .download-btn:hover {
        background: #6D5D4D;
        transform: translateY(-1px);
        box-shadow: 0 2px 8px rgba(139, 119, 101, 0.3);
      }
      
      .download-btn svg {
        flex-shrink: 0;
      }
      
      /* 批量导出按钮 */
      .export-all-container {
        position: fixed;
        bottom: 32px;
        right: 32px;
        z-index: 100;
      }
      
      .export-all-btn {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 14px 28px;
        background: linear-gradient(135deg, #8B7765 0%, #6D5D4D 100%);
        color: white;
        border: none;
        border-radius: 28px;
        font-size: 15px;
        font-weight: 500;
        cursor: pointer;
        transition: all 0.3s ease;
        font-family: "Noto Sans SC", sans-serif;
        box-shadow: 0 4px 16px rgba(139, 119, 101, 0.4);
      }
      
      .export-all-btn:hover {
        transform: translateY(-2px);
        box-shadow: 0 6px 24px rgba(139, 119, 101, 0.5);
      }
      
      .export-all-btn:active {
        transform: translateY(0);
      }
      
      /* 导出进度提示 */
      .export-progress {
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: white;
        padding: 32px 48px;
        border-radius: 16px;
        box-shadow: 0 8px 32px rgba(0, 0, 0, 0.15);
        text-align: center;
        z-index: 1000;
        display: none;
      }
      
      .export-progress.show {
        display: block;
      }
      
      .progress-text {
        font-family: "Noto Sans SC", sans-serif;
        font-size: 16px;
        color: #3D3D3D;
        margin-bottom: 16px;
      }
      
      .progress-bar {
        width: 200px;
        height: 6px;
        background: #E8DCC4;
        border-radius: 3px;
        overflow: hidden;
      }
      
      .progress-fill {
        height: 100%;
        background: linear-gradient(90deg, #8B7765, #6D5D4D);
        border-radius: 3px;
        transition: width 0.3s ease;
        width: 0%;
      }
      
      /* 响应式适配 */
      @media (max-width: 1200px) {
        .quotes-grid {
          grid-template-columns: repeat(2, 1fr);
        }
      }
      
      @media (max-width: 800px) {
        .quotes-grid {
          grid-template-columns: 1fr;
          padding: 16px;
        }
        
        .poster-container {
          width: 320px;
          height: 427px;
        }
        
        .quote-text {
          font-size: 20px;
        }
      }
    </style>
  `;
}

/**
 * 渲染金句海报网格
 * @param {Array} quotesData - 金句数据数组
 * @param {HTMLElement} container - 容器元素（可选，默认创建新容器）
 * @returns {HTMLElement} 渲染后的容器元素
 */
function renderQuotes(quotesData, container = null) {
  // 如果没有提供容器，创建一个新的
  if (!container) {
    container = document.createElement('div');
    container.id = 'quotes-container';
    document.body.appendChild(container);
  }
  
  // 清空容器
  container.innerHTML = '';
  
  // 添加样式（如果尚未添加）
  if (!document.getElementById('quote-poster-styles')) {
    const styleEl = document.createElement('div');
    styleEl.innerHTML = generatePosterStyles();
    document.head.appendChild(styleEl.firstElementChild);
  }
  
  // 创建网格容器
  const grid = document.createElement('div');
  grid.className = 'quotes-grid';
  
  // 生成9张海报
  const data = quotesData.slice(0, 9); // 确保最多9条
  data.forEach((quote, index) => {
    const posterWrapper = document.createElement('div');
    posterWrapper.innerHTML = createQuotePosterHTML(quote, index);
    grid.appendChild(posterWrapper.firstElementChild);
  });
  
  container.appendChild(grid);
  
  // 添加批量导出按钮
  addExportAllButton(container);
  
  // 添加导出进度提示
  addExportProgress(container);
  
  return container;
}

/**
 * 添加批量导出按钮
 * @param {HTMLElement} container - 容器元素
 */
function addExportAllButton(container) {
  const exportContainer = document.createElement('div');
  exportContainer.className = 'export-all-container';
  exportContainer.innerHTML = `
    <button class="export-all-btn" onclick="exportAllQuotes()">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
        <polyline points="7 10 12 15 17 10"></polyline>
        <line x1="12" y1="15" x2="12" y2="3"></line>
      </svg>
      批量导出全部海报
    </button>
  `;
  container.appendChild(exportContainer);
}

/**
 * 添加导出进度提示
 * @param {HTMLElement} container - 容器元素
 */
function addExportProgress(container) {
  const progressEl = document.createElement('div');
  progressEl.className = 'export-progress';
  progressEl.id = 'export-progress';
  progressEl.innerHTML = `
    <div class="progress-text">正在导出海报...</div>
    <div class="progress-bar">
      <div class="progress-fill" id="progress-fill"></div>
    </div>
    <div class="progress-count" id="progress-count" style="margin-top: 12px; font-size: 13px; color: #8B7765;">0 / 9</div>
  `;
  container.appendChild(progressEl);
}

/**
 * 下载单张海报
 * @param {number} index - 海报索引
 */
async function downloadSingleQuote(index) {
  const poster = document.getElementById(`quote-poster-${index}`);
  if (!poster) {
    console.error(`海报 ${index} 不存在`);
    return;
  }
  
  const posterContainer = poster.querySelector('.poster-container');
  
  try {
    // 检查 html2canvas 是否可用
    if (typeof html2canvas === 'undefined') {
      // 如果没有 html2canvas，使用原生 Canvas 导出
      await exportWithNativeCanvas(posterContainer, `金句海报_${index + 1}.png`);
    } else {
      // 使用 html2canvas
      await exportWithHtml2Canvas(posterContainer, `金句海报_${index + 1}.png`);
    }
  } catch (error) {
    console.error('导出失败:', error);
    alert('导出失败，请重试');
  }
}

/**
 * 批量导出所有海报
 */
async function exportAllQuotes() {
  const posters = document.querySelectorAll('.quote-poster');
  const total = posters.length;
  
  if (total === 0) {
    alert('没有可导出的海报');
    return;
  }
  
  // 显示进度
  const progressEl = document.getElementById('export-progress');
  const progressFill = document.getElementById('progress-fill');
  const progressCount = document.getElementById('progress-count');
  
  progressEl.classList.add('show');
  
  // 依次导出
  for (let i = 0; i < total; i++) {
    const poster = posters[i];
    const posterContainer = poster.querySelector('.poster-container');
    
    // 更新进度
    const percent = ((i + 1) / total) * 100;
    progressFill.style.width = `${percent}%`;
    progressCount.textContent = `${i + 1} / ${total}`;
    
    try {
      if (typeof html2canvas === 'undefined') {
        await exportWithNativeCanvas(posterContainer, `金句海报_${i + 1}.png`);
      } else {
        await exportWithHtml2Canvas(posterContainer, `金句海报_${i + 1}.png`);
      }
      
      // 添加小延迟，避免浏览器卡顿
      await new Promise(resolve => setTimeout(resolve, 300));
    } catch (error) {
      console.error(`导出海报 ${i + 1} 失败:`, error);
    }
  }
  
  // 隐藏进度
  setTimeout(() => {
    progressEl.classList.remove('show');
    progressFill.style.width = '0%';
  }, 500);
}

/**
 * 使用 html2canvas 导出
 * @param {HTMLElement} element - 要导出的元素
 * @param {string} filename - 文件名
 */
async function exportWithHtml2Canvas(element, filename) {
  const canvas = await html2canvas(element, {
    scale: 2, // 高清导出
    useCORS: true,
    allowTaint: true,
    backgroundColor: null,
    logging: false
  });
  
  downloadCanvas(canvas, filename);
}

/**
 * 使用原生 Canvas 导出（备用方案）
 * @param {HTMLElement} element - 要导出的元素
 * @param {string} filename - 文件名
 */
async function exportWithNativeCanvas(element, filename) {
  const rect = element.getBoundingClientRect();
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  
  // 设置画布尺寸（2倍高清）
  const scale = 2;
  canvas.width = rect.width * scale;
  canvas.height = rect.height * scale;
  ctx.scale(scale, scale);
  
  // 绘制背景渐变
  const gradient = ctx.createLinearGradient(0, 0, rect.width, rect.height);
  gradient.addColorStop(0, '#F5F0E1');
  gradient.addColorStop(1, '#E8DCC4');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, rect.width, rect.height);
  
  // 绘制纹理线条
  ctx.strokeStyle = 'rgba(139, 119, 101, 0.03)';
  ctx.lineWidth = 1;
  for (let i = 0; i < rect.width; i += 4) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, rect.height);
    ctx.stroke();
  }
  
  // 绘制圆角矩形边框效果
  ctx.beginPath();
  ctx.roundRect(0, 0, rect.width, rect.height, 8);
  ctx.strokeStyle = 'rgba(139, 119, 101, 0.1)';
  ctx.lineWidth = 1;
  ctx.stroke();
  
  // 获取文本内容
  const textEl = element.querySelector('.quote-text');
  const contextEl = element.querySelector('.quote-context');
  const openMarkEl = element.querySelector('.open-mark');
  const closeMarkEl = element.querySelector('.close-mark');
  
  // 绘制装饰线
  const drawBorder = (y) => {
    const gradient = ctx.createLinearGradient(60, 0, rect.width - 60, 0);
    gradient.addColorStop(0, 'transparent');
    gradient.addColorStop(0.2, 'rgba(139, 119, 101, 0.3)');
    gradient.addColorStop(0.5, 'rgba(139, 119, 101, 0.5)');
    gradient.addColorStop(0.8, 'rgba(139, 119, 101, 0.3)');
    gradient.addColorStop(1, 'transparent');
    ctx.fillStyle = gradient;
    ctx.fillRect(60, y, rect.width - 120, 2);
  };
  
  drawBorder(48);
  drawBorder(rect.height - 48);
  
  // 绘制引号
  ctx.font = '48px "Noto Serif SC", serif';
  ctx.fillStyle = 'rgba(139, 119, 101, 0.4)';
  ctx.textAlign = 'left';
  ctx.fillText('「', 48, 100);
  ctx.textAlign = 'right';
  ctx.fillText('」', rect.width - 48, rect.height - 100);
  
  // 绘制金句文本（自动换行）
  if (textEl) {
    const text = textEl.textContent;
    ctx.font = '24px "Noto Serif SC", serif';
    ctx.fillStyle = '#3D3D3D';
    ctx.textAlign = 'center';
    
    const maxWidth = rect.width - 80;
    const lineHeight = 44;
    const lines = wrapText(ctx, text, maxWidth);
    const startY = (rect.height - lines.length * lineHeight) / 2 + 20;
    
    lines.forEach((line, i) => {
      ctx.fillText(line, rect.width / 2, startY + i * lineHeight);
    });
  }
  
  // 绘制上下文
  if (contextEl) {
    ctx.font = 'italic 14px "Noto Sans SC", sans-serif';
    ctx.fillStyle = 'rgba(139, 119, 101, 0.8)';
    ctx.textAlign = 'center';
    ctx.fillText(contextEl.textContent, rect.width / 2, rect.height - 90);
  }
  
  // 绘制品牌标识
  ctx.font = '11px "Noto Sans SC", sans-serif';
  ctx.fillStyle = 'rgba(139, 119, 101, 0.5)';
  ctx.textAlign = 'right';
  ctx.fillText('拾光剪', rect.width - 20, rect.height - 16);
  
  downloadCanvas(canvas, filename);
}

/**
 * 文本自动换行
 * @param {CanvasRenderingContext2D} ctx - Canvas 上下文
 * @param {string} text - 文本内容
 * @param {number} maxWidth - 最大宽度
 * @returns {Array} 行数组
 */
function wrapText(ctx, text, maxWidth) {
  const chars = text.split('');
  const lines = [];
  let currentLine = '';
  
  for (let i = 0; i < chars.length; i++) {
    const testLine = currentLine + chars[i];
    const metrics = ctx.measureText(testLine);
    
    if (metrics.width > maxWidth && currentLine !== '') {
      lines.push(currentLine);
      currentLine = chars[i];
    } else {
      currentLine = testLine;
    }
  }
  
  lines.push(currentLine);
  return lines;
}

/**
 * 下载 Canvas 为 PNG
 * @param {HTMLCanvasElement} canvas - Canvas 元素
 * @param {string} filename - 文件名
 */
function downloadCanvas(canvas, filename) {
  const link = document.createElement('a');
  link.download = filename;
  link.href = canvas.toDataURL('image/png', 1.0);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * 加载 html2canvas 库
 * @param {string} src - 库地址（可选）
 * @returns {Promise} 加载完成 Promise
 */
function loadHtml2Canvas(src = 'https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js') {
  return new Promise((resolve, reject) => {
    if (typeof html2canvas !== 'undefined') {
      resolve();
      return;
    }
    
    const script = document.createElement('script');
    script.src = src;
    script.onload = resolve;
    script.onerror = reject;
    document.head.appendChild(script);
  });
}

// 导出模块（支持 CommonJS 和 ES Module）
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    renderQuotes,
    exportAllQuotes,
    downloadSingleQuote,
    loadHtml2Canvas,
    mockQuotesData
  };
}

// 浏览器全局变量
if (typeof window !== 'undefined') {
  window.QuotesModule = {
    renderQuotes,
    exportAllQuotes,
    downloadSingleQuote,
    loadHtml2Canvas,
    mockQuotesData
  };
}
