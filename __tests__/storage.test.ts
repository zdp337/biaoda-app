/**
 * 数据存储模块 - 单元测试
 * 负责人：研发C
 */

import {
  saveRecord,
  getRecords,
  getRecordById,
  deleteRecord,
  getStats,
  clearAllRecords,
} from '../src/modules/storage';

// Mock AsyncStorage
const mockStorage: Record<string, string> = {};
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn((key: string) => Promise.resolve(mockStorage[key] || null)),
  setItem: jest.fn((key: string, value: string) => {
    mockStorage[key] = value;
    return Promise.resolve();
  }),
  removeItem: jest.fn((key: string) => {
    delete mockStorage[key];
    return Promise.resolve();
  }),
}));

const mockFeedback = {
  overallScore: 75,
  dimensions: [
    { name: '逻辑清晰度', score: 80, weight: 1, feedback: '好' },
    { name: '数据支撑', score: 70, weight: 1, feedback: '一般' },
  ],
  summary: '测试总结',
  suggestions: ['建议1'],
};

describe('数据存储模块', () => {
  beforeEach(async () => {
    Object.keys(mockStorage).forEach(key => delete mockStorage[key]);
    jest.clearAllMocks();
    // 需要清除模块内部缓存 — 通过clearAllRecords
    await clearAllRecords();
  });

  describe('saveRecord', () => {
    it('应保存记录并自动生成id和时间', async () => {
      const record = await saveRecord({
        userId: 'user1',
        scenario: 'work_report',
        jobLevel: 'P6',
        spokenText: '测试文本',
        duration: 60000,
        feedback: mockFeedback,
      });

      expect(record.id).toBeTruthy();
      expect(record.id).toMatch(/^rec_/);
      expect(record.createdAt).toBeTruthy();
      expect(record.spokenText).toBe('测试文本');
    });

    it('新记录应排在前面', async () => {
      await saveRecord({
        userId: 'user1',
        scenario: 'work_report',
        jobLevel: 'P6',
        spokenText: '第一条',
        duration: 60000,
        feedback: mockFeedback,
      });

      await saveRecord({
        userId: 'user1',
        scenario: 'team_meeting',
        jobLevel: 'P7',
        spokenText: '第二条',
        duration: 120000,
        feedback: mockFeedback,
      });

      const records = await getRecords();
      expect(records[0].spokenText).toBe('第二条');
      expect(records[1].spokenText).toBe('第一条');
    });
  });

  describe('getRecords', () => {
    it('无记录时返回空数组', async () => {
      const records = await getRecords();
      expect(records).toEqual([]);
    });

    it('应支持按场景过滤', async () => {
      await saveRecord({
        userId: 'user1', scenario: 'work_report', jobLevel: 'P6',
        spokenText: 'a', duration: 1000, feedback: mockFeedback,
      });
      await saveRecord({
        userId: 'user1', scenario: 'team_meeting', jobLevel: 'P6',
        spokenText: 'b', duration: 1000, feedback: mockFeedback,
      });

      const records = await getRecords({ scenario: 'work_report' });
      expect(records.length).toBe(1);
      expect(records[0].scenario).toBe('work_report');
    });

    it('应支持分页', async () => {
      for (let i = 0; i < 5; i++) {
        await saveRecord({
          userId: 'user1', scenario: 'work_report', jobLevel: 'P6',
          spokenText: `record_${i}`, duration: 1000, feedback: mockFeedback,
        });
      }

      const page = await getRecords({ limit: 2, offset: 1 });
      expect(page.length).toBe(2);
    });
  });

  describe('getRecordById', () => {
    it('应能根据ID查找记录', async () => {
      const saved = await saveRecord({
        userId: 'user1', scenario: 'work_report', jobLevel: 'P6',
        spokenText: '测试', duration: 1000, feedback: mockFeedback,
      });

      const found = await getRecordById(saved.id);
      expect(found).not.toBeNull();
      expect(found!.spokenText).toBe('测试');
    });

    it('ID不存在时返回null', async () => {
      const found = await getRecordById('non_existent');
      expect(found).toBeNull();
    });
  });

  describe('deleteRecord', () => {
    it('应能删除记录', async () => {
      const saved = await saveRecord({
        userId: 'user1', scenario: 'work_report', jobLevel: 'P6',
        spokenText: '删除测试', duration: 1000, feedback: mockFeedback,
      });

      const deleted = await deleteRecord(saved.id);
      expect(deleted).toBe(true);

      const found = await getRecordById(saved.id);
      expect(found).toBeNull();
    });

    it('删除不存在的记录应返回false', async () => {
      const result = await deleteRecord('non_existent');
      expect(result).toBe(false);
    });
  });

  describe('getStats', () => {
    it('无记录时返回零值统计', async () => {
      const stats = await getStats();
      expect(stats.totalCount).toBe(0);
      expect(stats.averageScore).toBe(0);
    });

    it('应正确计算统计数据', async () => {
      await saveRecord({
        userId: 'user1', scenario: 'work_report', jobLevel: 'P6',
        spokenText: 'a', duration: 60000,
        feedback: { ...mockFeedback, overallScore: 80 },
      });
      await saveRecord({
        userId: 'user1', scenario: 'work_report', jobLevel: 'P6',
        spokenText: 'b', duration: 120000,
        feedback: { ...mockFeedback, overallScore: 60 },
      });

      const stats = await getStats();
      expect(stats.totalCount).toBe(2);
      expect(stats.totalDuration).toBe(180000);
      expect(stats.averageScore).toBe(70);
      expect(stats.recentScores).toEqual([60, 80]); // 最新的在前
    });
  });

  describe('clearAllRecords', () => {
    it('应清除所有记录', async () => {
      await saveRecord({
        userId: 'user1', scenario: 'work_report', jobLevel: 'P6',
        spokenText: '测试', duration: 1000, feedback: mockFeedback,
      });

      await clearAllRecords();
      const records = await getRecords();
      expect(records).toEqual([]);
    });
  });
});
