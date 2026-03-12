/**
 * 用户配置模块 - 负责人：研发A
 * 
 * 职责：职级/公司类型选择、本地存储
 * 对外接口：getUserConfig() / setUserConfig()
 * 不允许修改：其他所有模块代码
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { UserConfig, JobLevel, CompanyType } from '../../types';

// ==================== 常量 ====================
const STORAGE_KEY = '@biaoda_user_config';

// 默认配置
const DEFAULT_CONFIG: UserConfig = {
  jobLevel: 'P6',
  companyType: 'internet',
  nickname: '',
  createdAt: '',
  updatedAt: '',
};

// 职级列表（有序）
export const JOB_LEVELS: { value: JobLevel; label: string; description: string }[] = [
  { value: 'P6', label: 'P6', description: '高级工程师 / 高级产品经理' },
  { value: 'P7', label: 'P7', description: '专家工程师 / 专家产品经理' },
  { value: 'P8', label: 'P8', description: '高级专家 / 总监' },
  { value: 'P9', label: 'P9', description: '研究员 / 副总裁' },
  { value: 'P10', label: 'P10', description: '杰出科学家 / 高级副总裁' },
];

// 公司类型列表
export const COMPANY_TYPES: { value: CompanyType; label: string }[] = [
  { value: 'internet', label: '互联网' },
  { value: 'finance', label: '金融' },
  { value: 'manufacturing', label: '制造业' },
  { value: 'government', label: '政府/事业单位' },
  { value: 'education', label: '教育' },
  { value: 'other', label: '其他' },
];

// ==================== 内存缓存 ====================
let configCache: UserConfig | null = null;

// ==================== 对外接口 ====================

/**
 * 获取用户配置
 * 优先从缓存读取，缓存不存在则从本地存储读取
 * @returns 用户配置对象
 */
export async function getUserConfig(): Promise<UserConfig> {
  // 有缓存直接返回
  if (configCache !== null) {
    return { ...configCache };
  }

  try {
    const jsonStr = await AsyncStorage.getItem(STORAGE_KEY);
    if (jsonStr !== null) {
      const parsed = JSON.parse(jsonStr) as UserConfig;
      configCache = parsed;
      return { ...parsed };
    }
  } catch (error) {
    console.error('[用户配置模块] 读取配置失败:', error);
  }

  // 没有配置，返回默认
  return { ...DEFAULT_CONFIG };
}

/**
 * 保存用户配置
 * 同时更新缓存和本地存储
 * @param config 部分或完整的用户配置
 * @returns 更新后的完整配置
 */
export async function setUserConfig(config: Partial<UserConfig>): Promise<UserConfig> {
  try {
    const current = await getUserConfig();
    const now = new Date().toISOString();

    const updated: UserConfig = {
      ...current,
      ...config,
      updatedAt: now,
      createdAt: current.createdAt || now,
    };

    const jsonStr = JSON.stringify(updated);
    await AsyncStorage.setItem(STORAGE_KEY, jsonStr);
    configCache = updated;

    return { ...updated };
  } catch (error) {
    console.error('[用户配置模块] 保存配置失败:', error);
    throw new Error('保存用户配置失败');
  }
}

/**
 * 检查用户是否已完成初始设置
 * @returns 是否已设置
 */
export async function isConfigured(): Promise<boolean> {
  const config = await getUserConfig();
  return config.createdAt !== '';
}

/**
 * 清除用户配置（用于退出登录/重置）
 */
export async function clearUserConfig(): Promise<void> {
  try {
    await AsyncStorage.removeItem(STORAGE_KEY);
    configCache = null;
  } catch (error) {
    console.error('[用户配置模块] 清除配置失败:', error);
    throw new Error('清除用户配置失败');
  }
}

/**
 * 获取职级显示名称
 * @param level 职级枚举值
 * @returns 显示名称
 */
export function getJobLevelLabel(level: JobLevel): string {
  const found = JOB_LEVELS.find(item => item.value === level);
  return found ? `${found.label} - ${found.description}` : level;
}

/**
 * 获取公司类型显示名称
 * @param type 公司类型枚举值
 * @returns 显示名称
 */
export function getCompanyTypeLabel(type: CompanyType): string {
  const found = COMPANY_TYPES.find(item => item.value === type);
  return found ? found.label : type;
}
