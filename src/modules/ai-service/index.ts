/**
 * AI服务模块 - 负责人：研发A
 *
 * 职责：调用大模型API进行语音内容评分
 * 对外接口：callAIScoring() / setAIConfig()
 * 不允许修改：其他所有模块代码
 *
 * 支持 OpenAI 兼容接口（GPT-4o / DeepSeek / 本地 Ollama 等）
 */

import { JobLevel, ScenarioType } from '../../types';

// ==================== AI 服务配置 ====================

interface AIServiceConfig {
  /** API 基础URL（OpenAI兼容接口） */
  baseURL: string;
  /** API Key */
  apiKey: string;
  /** 模型名称 */
  model: string;
  /** 超时时间（毫秒） */
  timeout: number;
  /** 最大重试次数 */
  maxRetries: number;
}

// 默认配置 - 使用 DeepSeek（性价比高，中文能力强）
let config: AIServiceConfig = {
  baseURL: 'https://api.deepseek.com/v1',
  apiKey: '',  // 需要用户设置
  model: 'deepseek-chat',
  timeout: 30000,
  maxRetries: 2,
};

// ==================== 对外接口 ====================

/**
 * 设置 AI 服务配置
 * @param newConfig 部分配置更新
 */
export function setAIConfig(newConfig: Partial<AIServiceConfig>): void {
  config = { ...config, ...newConfig };
  console.log('[AI服务] 配置已更新:', {
    baseURL: config.baseURL,
    model: config.model,
    hasKey: !!config.apiKey,
  });
}

/**
 * 获取当前 AI 服务配置（脱敏）
 */
export function getAIConfig(): { baseURL: string; model: string; hasKey: boolean } {
  return {
    baseURL: config.baseURL,
    model: config.model,
    hasKey: !!config.apiKey,
  };
}

/**
 * 调用 AI 评分服务
 * @param systemPrompt 场景评分提示词（来自 scenario 模块）
 * @param userContent 用户的语音文本
 * @param jobLevel 用户职级
 * @param scenario 场景类型
 * @param duration 发言时长（毫秒）
 * @returns AI 原始响应文本（JSON 字符串，由 parseAIFeedback 解析）
 */
export async function callAIScoring(
  systemPrompt: string,
  userContent: string,
  jobLevel: JobLevel,
  scenario: ScenarioType,
  duration: number,
): Promise<string> {
  // 如果没有配置 API Key，使用本地模拟评分
  if (!config.apiKey) {
    console.log('[AI服务] 未配置API Key，使用本地智能评分');
    return generateLocalScoring(userContent, jobLevel, scenario, duration);
  }

  const durationMin = Math.round(duration / 60000 * 10) / 10;

  const userMessage = `请对以下职场表达进行评分和反馈。

【发言者职级】：${jobLevel}
【场景】：${scenario}
【发言时长】：${durationMin}分钟
【发言内容】：
${userContent}

请严格按照以下JSON格式返回评分结果，不要包含其他内容：
{
  "overallScore": <0-100的整数>,
  "dimensions": [
    {"name": "<维度名>", "score": <0-100>, "weight": <权重>, "feedback": "<具体反馈>"}
  ],
  "summary": "<100字以内的总结评语>",
  "suggestions": ["<建议1>", "<建议2>", "<建议3>"]
}`;

  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= config.maxRetries; attempt++) {
    try {
      if (attempt > 0) {
        console.log(`[AI服务] 第${attempt}次重试...`);
        await delay(1000 * attempt);
      }

      const apiURL = `${config.baseURL}/chat/completions`;
      const requestBody = JSON.stringify({
        model: config.model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userMessage },
        ],
        temperature: 0.7,
        max_tokens: 1500,
      });

      // 使用 XMLHttpRequest 替代 fetch（iOS fetch 会干扰 Host 头导致讯飞 HMAC 验证失败）
      const data = await xhrRequest(apiURL, config.apiKey, requestBody, config.timeout);

      if (!data.choices?.[0]?.message?.content) {
        throw new Error('AI响应格式异常：无法获取content');
      }

      const aiContent = data.choices[0].message.content;
      console.log('[AI服务] 评分完成，响应长度:', aiContent.length);
      return aiContent;

    } catch (error: any) {
      lastError = error;
      console.warn(`[AI服务] 请求失败 (attempt ${attempt}):`, error.message);
    }
  }

  // 所有重试失败，降级到本地评分
  console.error('[AI服务] API调用全部失败，降级到本地评分:', lastError?.message);
  return generateLocalScoring(userContent, jobLevel, scenario, duration);
}

// ==================== 内部函数 ====================

/**
 * 使用 XMLHttpRequest 发起请求（绕过 iOS fetch 对 Host 头的干扰）
 */
function xhrRequest(
  url: string,
  apiKey: string,
  body: string,
  timeout: number,
): Promise<any> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url, true);
    xhr.setRequestHeader('Content-Type', 'application/json');
    xhr.setRequestHeader('Authorization', `Bearer ${apiKey}`);
    xhr.timeout = timeout;

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          resolve(JSON.parse(xhr.responseText));
        } catch {
          reject(new Error('响应JSON解析失败'));
        }
      } else {
        reject(new Error(`API请求失败 (${xhr.status}): ${xhr.responseText}`));
      }
    };
    xhr.onerror = () => reject(new Error('网络请求失败'));
    xhr.ontimeout = () => reject(new Error('请求超时'));
    xhr.send(body);
  });
}

/**
 * 延迟
 */
function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * 本地智能评分（无需API，基于文本分析）
 * 比之前的纯随机更智能：分析文本长度、结构、关键词
 */
function generateLocalScoring(
  userContent: string,
  jobLevel: JobLevel,
  scenario: ScenarioType,
  duration: number,
): string {
  const text = userContent.trim();
  const textLen = text.length;
  const durationSec = duration / 1000;

  // 基础分：基于文本长度（合理范围 100-500 字）
  let baseScore = 60;
  if (textLen >= 50) baseScore += 5;
  if (textLen >= 100) baseScore += 5;
  if (textLen >= 200) baseScore += 5;
  if (textLen >= 300) baseScore += 3;
  if (textLen > 600) baseScore -= 3; // 过长扣分

  // 结构分：检查是否有分段/分点
  const hasNumbering = /[1-9][.、]|第[一二三四五六七八九十]|首先|其次|最后|然后/.test(text);
  const hasParagraphs = text.split('\n').filter(l => l.trim()).length > 1;
  if (hasNumbering) baseScore += 5;
  if (hasParagraphs) baseScore += 3;

  // 关键词分：检查专业表达
  const proKeywords = ['数据', '增长', '同比', '环比', '方案', '优化', '目标', '成果', '复盘', '规划', '团队', '协作', '效率', '创新', '战略'];
  const keywordCount = proKeywords.filter(kw => text.includes(kw)).length;
  baseScore += Math.min(8, keywordCount * 2);

  // 时间匹配分：发言时长是否在合理范围（2-8分钟）
  if (durationSec >= 120 && durationSec <= 480) baseScore += 3;
  else if (durationSec < 30) baseScore -= 5;

  // 限制范围
  const overallScore = Math.max(45, Math.min(95, baseScore));

  // 职级相关的维度
  const LEVEL_DIMENSIONS: Record<string, string[]> = {
    P6: ['逻辑清晰度', '数据支撑', '结论明确', '时间控制'],
    P7: ['逻辑清晰度', '方案深度', '影响力表达', '数据支撑', '时间控制'],
    P8: ['战略视角', '数据驱动', '团队成果归纳', '跨团队协作', '前瞻规划'],
    P9: ['战略高度', '商业价值', '组织影响力', '行业洞察', '愿景传达'],
    P10: ['行业领导力', '战略前瞻', '商业变革', '组织文化', '技术愿景'],
  };

  const dimensions = (LEVEL_DIMENSIONS[jobLevel] || LEVEL_DIMENSIONS.P6).map(name => ({
    name,
    score: Math.max(40, Math.min(98, overallScore + Math.round((Math.random() - 0.5) * 20))),
    weight: 1,
    feedback: generateDimensionFeedback(name, overallScore, text),
  }));

  const summaries = [
    `整体表达${overallScore >= 75 ? '清晰流畅' : '基本通顺'}，${hasNumbering ? '逻辑结构分明' : '建议增加更清晰的逻辑框架'}。${keywordCount >= 3 ? '专业术语运用得当' : '建议适当增加专业词汇'}。`,
    `${textLen >= 200 ? '内容充实' : '内容可以更丰富'}，${hasParagraphs ? '结构化表达较好' : '建议分点分段组织内容'}。${overallScore >= 80 ? '整体表现优秀' : '持续练习可以获得更好的效果'}。`,
  ];

  const allSuggestions = [
    ...(hasNumbering ? [] : ['建议使用"第一...第二...第三..."等结构化表达']),
    ...(keywordCount < 3 ? ['尝试加入更多专业数据和术语支撑观点'] : []),
    ...(textLen < 100 ? ['内容偏短，建议充实核心论点'] : []),
    ...(textLen > 500 ? ['内容较长，建议精简，突出重点'] : []),
    '注意控制语速，给听众留出思考时间',
    '可以在结尾加入明确的行动号召或总结',
    '开场可以用一个吸引注意力的问题或数据',
    '适当使用对比和类比增强说服力',
  ];

  return JSON.stringify({
    overallScore,
    dimensions,
    summary: summaries[Math.floor(Math.random() * summaries.length)],
    suggestions: allSuggestions.slice(0, 3),
  });
}

/**
 * 生成单个维度的反馈话术
 */
function generateDimensionFeedback(name: string, overallScore: number, text: string): string {
  const level = overallScore >= 80 ? '优秀' : overallScore >= 65 ? '良好' : '一般';
  const feedbacks: Record<string, string[]> = {
    优秀: [
      `在"${name}"维度表现出色，体现了较高的专业水准。`,
      `"${name}"方面做得很好，继续保持这个水准。`,
    ],
    良好: [
      `在"${name}"维度表现良好，仍有提升空间。`,
      `"${name}"方面基本达标，可以进一步深入和优化。`,
    ],
    一般: [
      `在"${name}"维度需要加强，建议多加练习。`,
      `"${name}"方面还有较大提升空间，建议参考优秀案例学习。`,
    ],
  };
  const pool = feedbacks[level];
  return pool[Math.floor(Math.random() * pool.length)];
}
