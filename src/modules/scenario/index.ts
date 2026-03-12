/**
 * 场景逻辑模块 - 负责人：研发B
 * 
 * 职责：工作汇报场景引导语、Prompt模板
 * 对外接口：getPromptByLevel() / getScenarioConfig()
 * 不允许修改：语音交互模块核心逻辑
 */

import {
  JobLevel,
  ScenarioType,
  PromptTemplate,
  ScenarioConfig,
  AIFeedback,
  ScoreDimension,
} from '../../types';

// ==================== 场景配置 ====================

const SCENARIO_CONFIGS: Record<ScenarioType, ScenarioConfig> = {
  work_report: {
    type: 'work_report',
    title: '工作汇报',
    description: '模拟向上级汇报工作进展、成果和规划',
    duration: 180,
    difficulty: 'medium',
  },
  project_review: {
    type: 'project_review',
    title: '项目复盘',
    description: '模拟项目复盘会议，总结经验教训',
    duration: 240,
    difficulty: 'medium',
  },
  team_meeting: {
    type: 'team_meeting',
    title: '团队会议',
    description: '模拟团队周会发言，同步进展和计划',
    duration: 120,
    difficulty: 'easy',
  },
  promotion_defense: {
    type: 'promotion_defense',
    title: '晋升答辩',
    description: '模拟晋升评审答辩，展示能力和成果',
    duration: 300,
    difficulty: 'hard',
  },
};

// ==================== 评分维度定义 ====================

const SCORE_DIMENSIONS: Record<JobLevel, string[]> = {
  P6: ['逻辑清晰度', '数据支撑', '结论明确', '时间控制'],
  P7: ['逻辑清晰度', '数据支撑', '方案深度', '影响力表达', '时间控制'],
  P8: ['战略视角', '数据驱动', '团队成果归纳', '跨团队协作', '前瞻规划'],
  P9: ['战略高度', '商业价值', '组织影响力', '行业洞察', '愿景传达'],
  P10: ['行业领导力', '战略前瞻', '商业变革', '组织文化', '技术愿景'],
};

// ==================== Prompt 模板 ====================

const PROMPT_TEMPLATES: Record<JobLevel, Record<ScenarioType, PromptTemplate>> = {
  P6: {
    work_report: {
      level: 'P6',
      scenario: 'work_report',
      systemPrompt: `你是一位资深的职场导师，专门辅导P6级别（高级工程师/高级产品经理）的工作汇报能力。
请根据用户的汇报内容，从以下维度进行评分和反馈：
1. 逻辑清晰度（权重30%）：汇报结构是否清晰，是否有明确的起承转合
2. 数据支撑（权重25%）：是否用数据说话，数据引用是否准确合理
3. 结论明确（权重25%）：结论是否明确，建议是否可执行
4. 时间控制（权重20%）：汇报是否在合理时间内完成，节奏是否适当

请给出0-100分的评分和具体改进建议，用JSON格式返回。`,
      guidePrompt: '请开始你的工作汇报。建议按照"背景→进展→成果→计划"的结构进行，尽量用数据说话，控制在3分钟左右。',
      scoreDimensions: ['逻辑清晰度', '数据支撑', '结论明确', '时间控制'],
    },
    project_review: {
      level: 'P6',
      scenario: 'project_review',
      systemPrompt: `你是一位项目管理专家，辅导P6级别的项目复盘能力。请从逻辑清晰度、数据支撑、问题分析、改进方案四个维度评估。`,
      guidePrompt: '请开始项目复盘。建议按照"项目目标→执行过程→结果对比→经验教训→改进计划"的结构进行。',
      scoreDimensions: ['逻辑清晰度', '数据支撑', '问题分析', '改进方案'],
    },
    team_meeting: {
      level: 'P6',
      scenario: 'team_meeting',
      systemPrompt: `你是一位团队协作专家，辅导P6级别的会议发言能力。请从条理性、简洁度、信息量、互动意识四个维度评估。`,
      guidePrompt: '请开始你的周会发言。建议简洁明了，按"本周完成→下周计划→需要支持"的结构进行，控制在2分钟内。',
      scoreDimensions: ['条理性', '简洁度', '信息量', '互动意识'],
    },
    promotion_defense: {
      level: 'P6',
      scenario: 'promotion_defense',
      systemPrompt: `你是一位晋升评审专家，辅导P6级别的答辩能力。请从技术深度、项目贡献、成长展示、表达说服力四个维度评估。`,
      guidePrompt: '请开始你的晋升答辩。建议按"个人介绍→核心项目→技术贡献→成长规划"的结构进行，控制在5分钟内。',
      scoreDimensions: ['技术深度', '项目贡献', '成长展示', '表达说服力'],
    },
  },
  P7: {
    work_report: {
      level: 'P7',
      scenario: 'work_report',
      systemPrompt: `你是一位资深职场导师，辅导P7级别（专家工程师/专家产品经理）的工作汇报。
评分维度：
1. 逻辑清晰度（25%）：结构化表达能力
2. 数据支撑（20%）：数据驱动决策能力
3. 方案深度（25%）：技术/业务方案的深度和可行性
4. 影响力表达（20%）：对团队和业务的影响力展示
5. 时间控制（10%）：节奏把控能力`,
      guidePrompt: '请开始你的工作汇报。作为P7，建议突出你的专业深度和对团队的影响，按"背景→核心工作→技术方案→业务价值→规划"结构进行。',
      scoreDimensions: ['逻辑清晰度', '数据支撑', '方案深度', '影响力表达', '时间控制'],
    },
    project_review: {
      level: 'P7',
      scenario: 'project_review',
      systemPrompt: `你是一位项目管理专家，辅导P7级别的项目复盘。评估维度：逻辑清晰度、技术方案深度、团队协作、方法论沉淀、改进规划。`,
      guidePrompt: '请开始项目复盘。作为P7，除了项目本身，还要展示你的技术判断力和方法论沉淀。',
      scoreDimensions: ['逻辑清晰度', '技术方案深度', '团队协作', '方法论沉淀', '改进规划'],
    },
    team_meeting: {
      level: 'P7',
      scenario: 'team_meeting',
      systemPrompt: `你是一位团队协作专家，辅导P7级别的会议发言。评估维度：全局视角、技术引领、问题预判、资源协调、决策建议。`,
      guidePrompt: '请开始周会发言。作为P7，除了同步进展，还要展示技术判断和问题预判能力。',
      scoreDimensions: ['全局视角', '技术引领', '问题预判', '资源协调', '决策建议'],
    },
    promotion_defense: {
      level: 'P7',
      scenario: 'promotion_defense',
      systemPrompt: `你是一位晋升评审专家，辅导P7级别的答辩。评估维度：技术领导力、业务理解、团队赋能、方法论输出、战略思维。`,
      guidePrompt: '请开始晋升答辩。作为P7晋升P8，需要展示技术领导力、业务洞察和团队赋能能力。',
      scoreDimensions: ['技术领导力', '业务理解', '团队赋能', '方法论输出', '战略思维'],
    },
  },
  P8: {
    work_report: {
      level: 'P8',
      scenario: 'work_report',
      systemPrompt: `你是一位高管教练，辅导P8级别（总监）的工作汇报。
评分维度：战略视角、数据驱动、团队成果归纳、跨团队协作、前瞻规划。
P8汇报需要跳出执行层面，展示战略思维和组织影响力。`,
      guidePrompt: '请开始你的工作汇报。作为P8/总监，建议从战略高度出发，按"战略对齐→核心成果→团队建设→跨团队协作→下阶段规划"结构进行。',
      scoreDimensions: ['战略视角', '数据驱动', '团队成果归纳', '跨团队协作', '前瞻规划'],
    },
    project_review: {
      level: 'P8',
      scenario: 'project_review',
      systemPrompt: `你是一位高管教练，辅导P8级别的项目复盘。评估维度：战略对齐、组织效能、技术判断、风险管控、经验沉淀。`,
      guidePrompt: '请开始项目复盘。作为P8，需要从组织和战略层面审视项目，展示你的管理智慧。',
      scoreDimensions: ['战略对齐', '组织效能', '技术判断', '风险管控', '经验沉淀'],
    },
    team_meeting: {
      level: 'P8',
      scenario: 'team_meeting',
      systemPrompt: `你是一位高管教练，辅导P8级别的会议发言。评估维度：战略传达、团队激励、方向指引、资源统筹、文化塑造。`,
      guidePrompt: '请开始会议发言。作为P8，要在会议中传达战略方向、激励团队、统筹资源。',
      scoreDimensions: ['战略传达', '团队激励', '方向指引', '资源统筹', '文化塑造'],
    },
    promotion_defense: {
      level: 'P8',
      scenario: 'promotion_defense',
      systemPrompt: `你是一位晋升评审专家，辅导P8级别的答辩。评估维度：战略视野、商业嗅觉、组织建设、行业影响、创新突破。`,
      guidePrompt: '请开始晋升答辩。作为P8晋升P9，需要展示战略视野、商业价值创造和组织建设能力。',
      scoreDimensions: ['战略视野', '商业嗅觉', '组织建设', '行业影响', '创新突破'],
    },
  },
  P9: {
    work_report: {
      level: 'P9',
      scenario: 'work_report',
      systemPrompt: `你是一位CEO级别的教练，辅导P9级别（副总裁）的工作汇报。
评分维度：战略高度、商业价值、组织影响力、行业洞察、愿景传达。`,
      guidePrompt: '请开始你的工作汇报。作为P9/VP，建议从公司战略和行业趋势出发，展示你带领的业务线的价值创造。',
      scoreDimensions: ['战略高度', '商业价值', '组织影响力', '行业洞察', '愿景传达'],
    },
    project_review: {
      level: 'P9',
      scenario: 'project_review',
      systemPrompt: `你是一位CEO级别的教练，辅导P9级别的项目复盘。评估维度：战略决策、商业回报、组织成长、技术壁垒、行业标杆。`,
      guidePrompt: '请开始项目复盘。作为P9，要从战略决策层面审视，展示项目的商业价值和行业意义。',
      scoreDimensions: ['战略决策', '商业回报', '组织成长', '技术壁垒', '行业标杆'],
    },
    team_meeting: {
      level: 'P9',
      scenario: 'team_meeting',
      systemPrompt: `你是一位CEO级别的教练，辅导P9级别的会议发言。评估维度：愿景传达、战略决策、生态思维、人才战略、行业引领。`,
      guidePrompt: '请开始会议发言。作为P9，要传达愿景、做出战略决策、展示行业引领力。',
      scoreDimensions: ['愿景传达', '战略决策', '生态思维', '人才战略', '行业引领'],
    },
    promotion_defense: {
      level: 'P9',
      scenario: 'promotion_defense',
      systemPrompt: `你是一位CEO级别的教练，辅导P9级别的答辩。评估维度：行业领导力、战略前瞻、商业变革、组织文化、技术愿景。`,
      guidePrompt: '请开始晋升答辩。作为P9晋升P10，需要展示行业领导力和对公司战略的深远影响。',
      scoreDimensions: ['行业领导力', '战略前瞻', '商业变革', '组织文化', '技术愿景'],
    },
  },
  P10: {
    work_report: {
      level: 'P10',
      scenario: 'work_report',
      systemPrompt: `你是一位顶级商业顾问，辅导P10级别（杰出科学家/高级副总裁）的工作汇报。
评分维度：行业领导力、战略前瞻、商业变革、组织文化、技术愿景。`,
      guidePrompt: '请开始你的工作汇报。作为P10，你的汇报应该展示行业洞察、战略引领和对整个组织的深远影响。',
      scoreDimensions: ['行业领导力', '战略前瞻', '商业变革', '组织文化', '技术愿景'],
    },
    project_review: {
      level: 'P10',
      scenario: 'project_review',
      systemPrompt: `你是一位顶级商业顾问，辅导P10级别的项目复盘。评估维度：行业变革、技术突破、商业模式创新、人才梯队、生态构建。`,
      guidePrompt: '请开始项目复盘。作为P10，要从行业和生态层面审视项目的突破性价值。',
      scoreDimensions: ['行业变革', '技术突破', '商业模式创新', '人才梯队', '生态构建'],
    },
    team_meeting: {
      level: 'P10',
      scenario: 'team_meeting',
      systemPrompt: `你是一位顶级商业顾问，辅导P10级别的会议发言。评估维度：行业引领、技术愿景、战略布局、组织进化、生态共建。`,
      guidePrompt: '请开始会议发言。作为P10，你的发言应该传达技术愿景和行业引领方向。',
      scoreDimensions: ['行业引领', '技术愿景', '战略布局', '组织进化', '生态共建'],
    },
    promotion_defense: {
      level: 'P10',
      scenario: 'promotion_defense',
      systemPrompt: `你是一位顶级商业顾问。P10已是最高技术职级，此场景用于述职。评估维度：行业影响力、技术里程碑、人才培养、学术贡献、社会价值。`,
      guidePrompt: '请开始述职。作为P10，展示你在行业中的标杆作用和对技术发展的深远贡献。',
      scoreDimensions: ['行业影响力', '技术里程碑', '人才培养', '学术贡献', '社会价值'],
    },
  },
};

// ==================== 对外接口 ====================

/**
 * 获取指定职级和场景的Prompt模板
 * @param level 职级
 * @param scenario 场景类型
 * @returns Prompt模板
 */
export function getPromptByLevel(
  level: JobLevel,
  scenario: ScenarioType,
): PromptTemplate {
  return PROMPT_TEMPLATES[level][scenario];
}

/**
 * 获取场景配置
 * @param scenario 场景类型
 * @returns 场景配置
 */
export function getScenarioConfig(scenario: ScenarioType): ScenarioConfig {
  return SCENARIO_CONFIGS[scenario];
}

/**
 * 获取所有可用场景列表
 * @returns 场景配置数组
 */
export function getAllScenarios(): ScenarioConfig[] {
  return Object.values(SCENARIO_CONFIGS);
}

/**
 * 获取指定职级的评分维度
 * @param level 职级
 * @returns 维度名称列表
 */
export function getScoreDimensions(level: JobLevel): string[] {
  return SCORE_DIMENSIONS[level];
}

/**
 * 解析AI返回的评分JSON为AIFeedback
 * @param aiResponse AI原始响应文本
 * @param level 职级
 * @param scenario 场景
 * @returns 结构化反馈，解析失败返回默认反馈
 */
export function parseAIFeedback(
  aiResponse: string,
  level: JobLevel,
  scenario: ScenarioType,
): AIFeedback {
  try {
    // 尝试从响应中提取JSON
    const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return generateDefaultFeedback(level, scenario);
    }

    const parsed = JSON.parse(jsonMatch[0]);

    const dimensions: ScoreDimension[] = (parsed.dimensions || []).map(
      (d: any) => ({
        name: d.name || '未知维度',
        score: Math.max(0, Math.min(100, Number(d.score) || 60)),
        weight: Number(d.weight) || 1,
        feedback: d.feedback || '暂无反馈',
      }),
    );

    return {
      overallScore: Math.max(0, Math.min(100, Number(parsed.overallScore) || 60)),
      dimensions,
      summary: parsed.summary || '暂无总结',
      suggestions: parsed.suggestions || ['继续加油！'],
    };
  } catch (error) {
    console.warn('[场景逻辑模块] AI反馈解析失败，使用默认反馈:', error);
    return generateDefaultFeedback(level, scenario);
  }
}

/**
 * 生成引导语文本（用于TTS播放）
 * @param level 职级
 * @param scenario 场景
 * @returns 引导语文本
 */
export function getGuideText(level: JobLevel, scenario: ScenarioType): string {
  const template = getPromptByLevel(level, scenario);
  return template.guidePrompt;
}

// ==================== 内部函数 ====================

function generateDefaultFeedback(
  level: JobLevel,
  scenario: ScenarioType,
): AIFeedback {
  const template = getPromptByLevel(level, scenario);
  const dimensions: ScoreDimension[] = template.scoreDimensions.map(
    (name) => ({
      name,
      score: 65,
      weight: 1,
      feedback: '表现尚可，建议在此维度上多加练习。',
    }),
  );

  return {
    overallScore: 65,
    dimensions,
    summary: '整体表现中等，建议针对各维度进行有针对性的练习。',
    suggestions: [
      '建议更多使用数据来支撑你的观点',
      '注意控制汇报节奏和时间',
      '尝试用更结构化的方式组织内容',
    ],
  };
}
