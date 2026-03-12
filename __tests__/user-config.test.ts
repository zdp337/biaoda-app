/**
 * 用户配置模块 - 单元测试
 * 负责人：研发A
 */

import {
  getUserConfig,
  setUserConfig,
  isConfigured,
  clearUserConfig,
  getJobLevelLabel,
  getCompanyTypeLabel,
} from '../src/modules/user-config';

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

describe('用户配置模块', () => {
  beforeEach(() => {
    Object.keys(mockStorage).forEach(key => delete mockStorage[key]);
    jest.clearAllMocks();
  });

  describe('getUserConfig', () => {
    it('没有配置时应返回默认值', async () => {
      const config = await getUserConfig();
      expect(config.jobLevel).toBe('P6');
      expect(config.companyType).toBe('internet');
      expect(config.nickname).toBe('');
    });
  });

  describe('setUserConfig', () => {
    it('应该能保存并读取配置', async () => {
      await setUserConfig({
        jobLevel: 'P8',
        nickname: '张三',
        companyType: 'finance',
      });

      const config = await getUserConfig();
      expect(config.jobLevel).toBe('P8');
      expect(config.nickname).toBe('张三');
      expect(config.companyType).toBe('finance');
    });

    it('应该保留未修改的字段', async () => {
      await setUserConfig({ jobLevel: 'P7' });
      await setUserConfig({ nickname: '李四' });

      const config = await getUserConfig();
      expect(config.jobLevel).toBe('P7');
      expect(config.nickname).toBe('李四');
    });

    it('应该自动设置时间戳', async () => {
      const result = await setUserConfig({ jobLevel: 'P9' });
      expect(result.createdAt).toBeTruthy();
      expect(result.updatedAt).toBeTruthy();
    });
  });

  describe('isConfigured', () => {
    it('未设置时返回false', async () => {
      const result = await isConfigured();
      expect(result).toBe(false);
    });

    it('设置后返回true', async () => {
      await setUserConfig({ jobLevel: 'P6' });
      const result = await isConfigured();
      expect(result).toBe(true);
    });
  });

  describe('clearUserConfig', () => {
    it('清除后应恢复默认', async () => {
      await setUserConfig({ jobLevel: 'P10', nickname: '测试' });
      await clearUserConfig();
      const config = await getUserConfig();
      expect(config.nickname).toBe('');
    });
  });

  describe('辅助函数', () => {
    it('getJobLevelLabel应返回正确标签', () => {
      expect(getJobLevelLabel('P6')).toContain('P6');
      expect(getJobLevelLabel('P10')).toContain('P10');
    });

    it('getCompanyTypeLabel应返回正确标签', () => {
      expect(getCompanyTypeLabel('internet')).toBe('互联网');
      expect(getCompanyTypeLabel('finance')).toBe('金融');
    });
  });
});
