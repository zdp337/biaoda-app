/**
 * 场景逻辑模块 - 单元测试
 * 负责人：研发B
 */

import {
  getPromptByLevel,
  getScenarioConfig,
  getAllScenarios,
  getScoreDimensions,
  parseAIFeedback,
  getGuideText,
} from '../src/modules/scenario';

describe('场景逻辑模块', () => {
  describe('getPromptByLevel', () => {
    it('应返回P6工作汇报的Prompt', () => {
      const prompt = getPromptByLevel('P6', 'work_report');
      expect(prompt.level).toBe('P6');
      expect(prompt.scenario).toBe('work_report');
      expect(prompt.systemPrompt).toBeTruthy();
      expect(prompt.guidePrompt).toBeTruthy();
      expect(prompt.scoreDimensions.length).toBeGreaterThan(0);
    });

    it('所有职级和场景的组合都应有Prompt', () => {
      const levels = ['P6', 'P7', 'P8', 'P9', 'P10'] as const;
      const scenarios = ['work_report', 'project_review', 'team_meeting', 'promotion_defense'] as const;

      levels.forEach(level => {
        scenarios.forEach(scenario => {
          const prompt = getPromptByLevel(level, scenario);
          expect(prompt).toBeTruthy();
          expect(prompt.systemPrompt.length).toBeGreaterThan(0);
          expect(prompt.guidePrompt.length).toBeGreaterThan(0);
        });
      });
    });

    it('不同职级的评分维度应该不同', () => {
      const p6 = getPromptByLevel('P6', 'work_report');
      const p9 = getPromptByLevel('P9', 'work_report');
      expect(p6.scoreDimensions).not.toEqual(p9.scoreDimensions);
    });
  });

  describe('getScenarioConfig', () => {
    it('应返回工作汇报场景配置', () => {
      const config = getScenarioConfig('work_report');
      expect(config.type).toBe('work_report');
      expect(config.title).toBe('工作汇报');
      expect(config.duration).toBeGreaterThan(0);
      expect(['easy', 'medium', 'hard']).toContain(config.difficulty);
    });

    it('所有场景配置都应完整', () => {
      const scenarios = ['work_report', 'project_review', 'team_meeting', 'promotion_defense'] as const;
      scenarios.forEach(type => {
        const config = getScenarioConfig(type);
        expect(config.title).toBeTruthy();
        expect(config.description).toBeTruthy();
        expect(config.duration).toBeGreaterThan(0);
      });
    });
  });

  describe('getAllScenarios', () => {
    it('应返回4个场景', () => {
      const scenarios = getAllScenarios();
      expect(scenarios.length).toBe(4);
    });
  });

  describe('getScoreDimensions', () => {
    it('P6应有4个评分维度', () => {
      const dims = getScoreDimensions('P6');
      expect(dims.length).toBe(4);
    });

    it('P7应有5个评分维度', () => {
      const dims = getScoreDimensions('P7');
      expect(dims.length).toBe(5);
    });
  });

  describe('parseAIFeedback', () => {
    it('应正确解析合法JSON', () => {
      const aiResponse = JSON.stringify({
        overallScore: 85,
        dimensions: [
          { name: '逻辑清晰度', score: 80, weight: 1, feedback: '很好' },
          { name: '数据支撑', score: 90, weight: 1, feedback: '优秀' },
        ],
        summary: '整体表现优秀',
        suggestions: ['继续保持', '多用数据'],
      });

      const feedback = parseAIFeedback(aiResponse, 'P6', 'work_report');
      expect(feedback.overallScore).toBe(85);
      expect(feedback.dimensions.length).toBe(2);
      expect(feedback.summary).toBe('整体表现优秀');
    });

    it('无效JSON应返回默认反馈', () => {
      const feedback = parseAIFeedback('这不是JSON', 'P6', 'work_report');
      expect(feedback.overallScore).toBe(65);
      expect(feedback.dimensions.length).toBeGreaterThan(0);
    });

    it('分数应被限制在0-100范围内', () => {
      const aiResponse = JSON.stringify({
        overallScore: 150,
        dimensions: [{ name: '测试', score: -10, weight: 1, feedback: '测试' }],
        summary: '测试',
        suggestions: [],
      });

      const feedback = parseAIFeedback(aiResponse, 'P6', 'work_report');
      expect(feedback.overallScore).toBe(100);
      expect(feedback.dimensions[0].score).toBe(0);
    });
  });

  describe('getGuideText', () => {
    it('应返回非空引导语', () => {
      const text = getGuideText('P6', 'work_report');
      expect(text.length).toBeGreaterThan(0);
    });
  });
});
