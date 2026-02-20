/**
 * AI 模块 Mock 测试
 * 验证各模块功能
 */

const config = require('./config');
const llm = require('./llm');

// Mock 数据
const MOCK_TRANSCRIPT = `
大家好，今天我想和大家分享一个关于深度工作的观点。
在这个充满干扰的时代，专注变得越来越难。
但是，真正的创造力往往来自于长时间的深度专注。

首先，我们需要认识到多任务处理的代价。
研究表明，每次切换任务，大脑都需要时间来重新进入状态。
这会导致效率的大幅下降。

其次，我们要学会说"不"。
不是所有的机会都值得追求。
有时候，拒绝一些事情才能让我们专注于真正重要的事。

第三，创造一个适合深度工作的环境。
这可能意味着关闭通知，找一个安静的地方，
或者设定固定的时间段来处理重要任务。

让我分享一个真实的案例。
有一位作家，每天早上4点起床，写作4个小时。
这段时间他不看手机，不回复邮件，只是专注地写作。
结果，他在一年内完成了三本书。

所以，我的建议是：找出你一天中精力最充沛的时段，
把它留给最重要、最需要创造力的工作。
保护好这段时间，就像保护你最珍贵的财产一样。

记住，忙碌不等于高效。
真正的生产力来自于专注和深度。
希望这个观点对你有所启发。
`;

const MOCK_LLM_RESPONSE = {
  title: "深度工作的艺术",
  one_liner: "在充满干扰的时代，专注和深度工作才是真正的生产力源泉。",
  structure: [
    {
      timestamp: "00:00",
      title: "引言：专注的价值",
      summary: "介绍深度工作的概念，强调在干扰时代专注的稀缺性和重要性。"
    },
    {
      timestamp: "01:30",
      title: "多任务处理的代价",
      summary: "解释任务切换对大脑的影响，以及效率下降的科学依据。"
    },
    {
      timestamp: "03:00",
      title: '学会说"不"',
      summary: "讨论选择性专注的重要性，拒绝不重要的事才能专注于核心目标。"
    },
    {
      timestamp: "04:30",
      title: "创造深度工作环境",
      summary: "提供实用的环境设置建议，包括关闭通知和设定固定时间段。"
    },
    {
      timestamp: "06:00",
      title: "真实案例与行动建议",
      summary: "分享成功作家的作息案例，给出保护高效时段的具体建议。"
    }
  ],
  quotes: [
    {
      text: "真正的创造力往往来自于长时间的深度专注。",
      timestamp: "00:45",
      category: "核心洞察"
    },
    {
      text: "在这个充满干扰的时代，专注变得越来越难。",
      timestamp: "00:20",
      category: "情感共鸣"
    },
    {
      text: "每次切换任务，大脑都需要时间来重新进入状态。",
      timestamp: "01:50",
      category: "方法论"
    },
    {
      text: "不是所有的机会都值得追求。",
      timestamp: "03:15",
      category: "金句"
    },
    {
      text: "有一位作家，每天早上4点起床，写作4个小时。",
      timestamp: "06:30",
      category: "故事/案例"
    },
    {
      text: "忙碌不等于高效。",
      timestamp: "08:00",
      category: "反常识观点"
    },
    {
      text: "找出你一天中精力最充沛的时段，把它留给最重要、最需要创造力的工作。",
      timestamp: "07:15",
      category: "行动建议"
    },
    {
      text: "保护好这段时间，就像保护你最珍贵的财产一样。",
      timestamp: "07:45",
      category: "金句"
    },
    {
      text: "真正的生产力来自于专注和深度。",
      timestamp: "08:15",
      category: "核心洞察"
    }
  ]
};

// 测试配置模块
function testConfig() {
  console.log('=== 测试配置模块 ===\n');
  
  // 测试获取默认配置
  const defaultConfig = config.getDefaultConfig();
  console.log('✓ 默认配置加载成功');
  console.log('  - 默认 LLM 提供商:', defaultConfig.llmProvider);
  console.log('  - 默认 Whisper 提供商:', defaultConfig.whisperProvider);
  
  // 测试配置更新
  const testValue = 'test-value-' + Date.now();
  config.setConfig('testKey', testValue);
  const updatedConfig = config.getConfig();
  
  if (updatedConfig.testKey === testValue) {
    console.log('✓ 配置更新成功');
  } else {
    console.log('✗ 配置更新失败');
  }
  
  // 测试 API Key 管理
  console.log('\n  API Key 配置状态:');
  ['openai', 'claude', 'groq', 'openrouter'].forEach(provider => {
    const hasKey = config.hasApiKey(provider);
    console.log(`    - ${provider}: ${hasKey ? '已配置' : '未配置'}`);
  });
  
  console.log('\n');
}

// 测试 LLM 响应验证
function testLLMValidation() {
  console.log('=== 测试 LLM 响应验证 ===\n');
  
  // 测试有效响应
  const validResult = llm.validateResponse(MOCK_LLM_RESPONSE);
  console.log('有效响应测试:');
  console.log('  - 验证结果:', validResult.valid ? '✓ 通过' : '✗ 失败');
  if (!validResult.valid) {
    console.log('  - 错误:', validResult.errors.join(', '));
  }
  
  // 测试缺少字段
  const invalidResponse = { ...MOCK_LLM_RESPONSE };
  delete invalidResponse.quotes;
  const invalidResult = llm.validateResponse(invalidResponse);
  console.log('\n缺少 quotes 字段测试:');
  console.log('  - 验证结果:', invalidResult.valid ? '✓ 通过' : '✗ 失败(预期)');
  console.log('  - 错误:', invalidResult.errors.join(', '));
  
  // 测试 quotes 数量不正确
  const wrongQuotesCount = { 
    ...MOCK_LLM_RESPONSE, 
    quotes: MOCK_LLM_RESPONSE.quotes.slice(0, 5) 
  };
  const wrongCountResult = llm.validateResponse(wrongQuotesCount);
  console.log('\nQuotes 数量错误测试 (5个而非9个):');
  console.log('  - 验证结果:', wrongCountResult.valid ? '✓ 通过' : '✗ 失败(预期)');
  console.log('  - 错误:', wrongCountResult.errors.join(', '));
  
  // 测试时间戳格式错误
  const wrongTimestamp = {
    ...MOCK_LLM_RESPONSE,
    quotes: MOCK_LLM_RESPONSE.quotes.map((q, i) => 
      i === 0 ? { ...q, timestamp: '1:30' } : q // 错误格式，应该是 01:30
    )
  };
  const wrongTimestampResult = llm.validateResponse(wrongTimestamp);
  console.log('\n时间戳格式错误测试:');
  console.log('  - 验证结果:', wrongTimestampResult.valid ? '✓ 通过' : '✗ 失败(预期)');
  console.log('  - 错误:', wrongTimestampResult.errors.join(', '));
  
  console.log('\n');
}

// 测试 Prompt 生成
function testPromptGeneration() {
  console.log('=== 测试 Prompt 生成 ===\n');
  
  const systemPrompt = llm.generateSystemPrompt();
  console.log('系统提示词:');
  console.log('-'.repeat(50));
  console.log(systemPrompt.substring(0, 300) + '...');
  console.log('-'.repeat(50));
  
  const userPrompt = llm.generateUserPrompt(MOCK_TRANSCRIPT);
  console.log('\n用户提示词长度:', userPrompt.length, '字符');
  console.log('预估 Token 数:', llm.estimateTokens(userPrompt));
  
  console.log('\n');
}

// 测试提供商配置
function testProviders() {
  console.log('=== 测试 LLM 提供商配置 ===\n');
  
  const providers = llm.getAvailableProviders();
  console.log('可用提供商:');
  providers.forEach(p => {
    console.log(`  - ${p.name} (${p.key})`);
    console.log(`    默认模型: ${p.defaultModel}`);
    console.log(`    可用状态: ${p.available ? '✓ 已配置' : '✗ 未配置'}`);
  });
  
  console.log('\n');
}

// 运行所有测试
function runAllTests() {
  console.log('\n');
  console.log('╔════════════════════════════════════════════════╗');
  console.log('║      拾光剪 AI 模块 Mock 测试                  ║');
  console.log('╚════════════════════════════════════════════════╝');
  console.log('\n');
  
  try {
    testConfig();
    testLLMValidation();
    testPromptGeneration();
    testProviders();
    
    console.log('╔════════════════════════════════════════════════╗');
    console.log('║      所有测试完成 ✓                           ║');
    console.log('╚════════════════════════════════════════════════╝');
    
    return {
      success: true,
      message: '所有 Mock 测试通过'
    };
  } catch (error) {
    console.error('测试失败:', error);
    return {
      success: false,
      message: error.message
    };
  }
}

// 如果直接运行此文件
if (require.main === module) {
  runAllTests();
}

module.exports = {
  runAllTests,
  MOCK_TRANSCRIPT,
  MOCK_LLM_RESPONSE
};
