/**
 * 拾光剪 - 思维导图渲染模块
 * Mind Map Renderer Module for Light Picker
 */

// 复古牛皮纸配色方案
const VINTAGE_STYLES = {
  background: '#F5F0E1',
  borderColor: '#8B4513',
  textColor: '#3D2914',
  accentColor: '#8B4513',
  secondaryText: '#6B4423',
  bulletColor: '#A0522D'
};

/**
 * 渲染思维导图
 * @param {Object} jsonData - 思维导图数据
 * @param {string} jsonData.title - 标题（可包含emoji）
 * @param {string} jsonData.one_liner - 一句话总结
 * @param {Array} jsonData.structure - 章节结构数组
 * @param {string} jsonData.structure[].emoji - 章节emoji
 * @param {string} jsonData.structure[].heading - 章节标题
 * @param {Array} jsonData.structure[].bullet_points - 要点列表
 * @returns {HTMLElement} 渲染好的思维导图容器
 */
function renderMindMap(jsonData) {
  // 创建主容器 - 小红书比例 540x720
  const container = document.createElement('div');
  container.id = 'mindmap-container';
  container.style.cssText = `
    width: 540px;
    height: 720px;
    background-color: ${VINTAGE_STYLES.background};
    border: 1px solid ${VINTAGE_STYLES.borderColor};
    border-radius: 4px;
    padding: 40px;
    box-sizing: border-box;
    overflow: hidden;
    font-family: 'Noto Serif SC', 'Songti SC', 'SimSun', serif;
    display: flex;
    flex-direction: column;
    position: relative;
  `;

  // 添加牛皮纸纹理效果（可选）
  const textureOverlay = document.createElement('div');
  textureOverlay.style.cssText = `
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background-image: 
      radial-gradient(circle at 20% 50%, rgba(139, 69, 19, 0.03) 0%, transparent 50%),
      radial-gradient(circle at 80% 80%, rgba(139, 69, 19, 0.02) 0%, transparent 50%);
    pointer-events: none;
    border-radius: 4px;
  `;
  container.appendChild(textureOverlay);

  // 内容包装器
  const contentWrapper = document.createElement('div');
  contentWrapper.style.cssText = `
    position: relative;
    z-index: 1;
    height: 100%;
    display: flex;
    flex-direction: column;
  `;

  // 1. 渲染标题
  const titleElement = document.createElement('h1');
  titleElement.textContent = jsonData.title || '';
  titleElement.style.cssText = `
    margin: 0 0 16px 0;
    font-size: 28px;
    font-weight: 700;
    color: ${VINTAGE_STYLES.textColor};
    text-align: center;
    line-height: 1.4;
    letter-spacing: 2px;
  `;
  contentWrapper.appendChild(titleElement);

  // 2. 渲染一句话总结
  if (jsonData.one_liner) {
    const oneLinerElement = document.createElement('div');
    oneLinerElement.textContent = jsonData.one_liner;
    oneLinerElement.style.cssText = `
      margin: 0 0 24px 0;
      font-size: 16px;
      color: ${VINTAGE_STYLES.secondaryText};
      text-align: center;
      font-style: italic;
      line-height: 1.6;
      padding-bottom: 16px;
      border-bottom: 1px dashed ${VINTAGE_STYLES.borderColor};
    `;
    contentWrapper.appendChild(oneLinerElement);
  }

  // 3. 渲染章节列表
  const sectionsContainer = document.createElement('div');
  sectionsContainer.style.cssText = `
    flex: 1;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 20px;
  `;

  if (jsonData.structure && Array.isArray(jsonData.structure)) {
    jsonData.structure.forEach((section, index) => {
      const sectionElement = createSectionElement(section, index);
      sectionsContainer.appendChild(sectionElement);
    });
  }

  contentWrapper.appendChild(sectionsContainer);
  container.appendChild(contentWrapper);

  return container;
}

/**
 * 创建章节元素
 * @param {Object} section - 章节数据
 * @param {number} index - 章节索引
 * @returns {HTMLElement} 章节元素
 */
function createSectionElement(section, index) {
  const sectionDiv = document.createElement('div');
  sectionDiv.style.cssText = `
    display: flex;
    flex-direction: column;
    gap: 8px;
  `;

  // 章节标题（emoji + 标题）
  const headingDiv = document.createElement('div');
  headingDiv.style.cssText = `
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 18px;
    font-weight: 600;
    color: ${VINTAGE_STYLES.accentColor};
  `;

  const emojiSpan = document.createElement('span');
  emojiSpan.textContent = section.emoji || '📌';
  emojiSpan.style.cssText = `
    font-size: 20px;
    line-height: 1;
  `;

  const headingText = document.createElement('span');
  headingText.textContent = section.heading || '';

  headingDiv.appendChild(emojiSpan);
  headingDiv.appendChild(headingText);
  sectionDiv.appendChild(headingDiv);

  // 要点列表
  if (section.bullet_points && Array.isArray(section.bullet_points)) {
    const bulletList = document.createElement('ul');
    bulletList.style.cssText = `
      margin: 0;
      padding-left: 28px;
      list-style: none;
    `;

    section.bullet_points.forEach(point => {
      const li = document.createElement('li');
      li.textContent = point;
      li.style.cssText = `
        position: relative;
        font-size: 14px;
        color: ${VINTAGE_STYLES.textColor};
        line-height: 1.8;
        margin-bottom: 4px;
      `;

      // 自定义项目符号
      const bullet = document.createElement('span');
      bullet.textContent = '◆';
      bullet.style.cssText = `
        position: absolute;
        left: -18px;
        color: ${VINTAGE_STYLES.bulletColor};
        font-size: 8px;
        top: 4px;
      `;
      li.appendChild(bullet);

      bulletList.appendChild(li);
    });

    sectionDiv.appendChild(bulletList);
  }

  return sectionDiv;
}

/**
 * 导出思维导图为PNG
 * @param {HTMLElement} container - 思维导图容器（可选，默认使用#mindmap-container）
 * @param {string} filename - 导出文件名（可选）
 * @returns {Promise<void>}
 */
async function exportMindMap(container, filename) {
  const targetContainer = container || document.getElementById('mindmap-container');
  
  if (!targetContainer) {
    console.error('Mind map container not found');
    throw new Error('Mind map container not found');
  }

  // 检查 html2canvas 是否已加载
  if (typeof html2canvas === 'undefined') {
    console.error('html2canvas is not loaded. Please include it via CDN.');
    throw new Error('html2canvas is not loaded');
  }

  try {
    // 使用 html2canvas 渲染
    const canvas = await html2canvas(targetContainer, {
      backgroundColor: VINTAGE_STYLES.background,
      scale: 2, // 高清输出
      useCORS: true,
      allowTaint: true,
      logging: false,
      onclone: (clonedDoc) => {
        // 确保克隆的文档中字体已加载
        const clonedContainer = clonedDoc.getElementById('mindmap-container');
        if (clonedContainer) {
          clonedContainer.style.fontFamily = "'Noto Serif SC', 'Songti SC', 'SimSun', serif";
        }
      }
    });

    // 转换为PNG并下载
    const dataUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = filename || `mindmap_${Date.now()}.png`;
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    console.log('Mind map exported successfully');
    return dataUrl;
  } catch (error) {
    console.error('Failed to export mind map:', error);
    throw error;
  }
}

/**
 * 快速渲染并导出（便捷函数）
 * @param {Object} jsonData - 思维导图数据
 * @param {string} filename - 导出文件名
 */
async function renderAndExport(jsonData, filename) {
  // 清除之前的内容
  const existingContainer = document.getElementById('mindmap-container');
  if (existingContainer && existingContainer.parentNode) {
    existingContainer.parentNode.removeChild(existingContainer);
  }

  // 渲染新的思维导图
  const container = renderMindMap(jsonData);
  document.body.appendChild(container);

  // 等待字体加载完成
  await document.fonts.ready;

  // 短暂延迟确保渲染完成
  await new Promise(resolve => setTimeout(resolve, 500));

  // 导出
  return exportMindMap(container, filename);
}

// Mock数据（用于测试）
const MOCK_DATA = {
  "title": "🎯 如何制定年度计划",
  "one_liner": "从愿景到行动，让目标不再落空",
  "structure": [
    {
      "emoji": "🌟",
      "heading": "明确愿景",
      "bullet_points": ["想象年末回顾", "写下3个核心目标"]
    },
    {
      "emoji": "📊",
      "heading": "拆解行动",
      "bullet_points": ["季度里程碑", "月度检查点"]
    }
  ]
};

// 导出模块（支持ES6和CommonJS）
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    renderMindMap,
    exportMindMap,
    renderAndExport,
    MOCK_DATA,
    VINTAGE_STYLES
  };
}

// 浏览器环境全局暴露
if (typeof window !== 'undefined') {
  window.LightPickerMindMap = {
    renderMindMap,
    exportMindMap,
    renderAndExport,
    MOCK_DATA,
    VINTAGE_STYLES
  };
}
