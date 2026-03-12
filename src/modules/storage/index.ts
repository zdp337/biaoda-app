/**
 * 数据存储模块 - 负责人：研发C
 * 
 * 职责：练习记录保存/查询
 * 对外接口：saveRecord() / getRecords() / getRecordById()
 * 不允许修改：所有业务模块代码
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  PracticeRecord,
  RecordQuery,
  PracticeStats,
  ScenarioType,
} from '../../types';

// ==================== 常量 ====================
const RECORDS_KEY = '@biaoda_practice_records';
const MAX_RECORDS = 500; // 最大记录数

// ==================== 内存缓存 ====================
let recordsCache: PracticeRecord[] | null = null;

// ==================== 内部工具 ====================

/**
 * 生成唯一ID
 */
function generateId(): string {
  return `rec_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

/**
 * 加载全部记录到缓存
 */
async function loadRecords(): Promise<PracticeRecord[]> {
  if (recordsCache !== null) {
    return recordsCache;
  }

  try {
    const jsonStr = await AsyncStorage.getItem(RECORDS_KEY);
    if (jsonStr !== null) {
      recordsCache = JSON.parse(jsonStr) as PracticeRecord[];
      return recordsCache;
    }
  } catch (error) {
    console.error('[数据存储模块] 加载记录失败:', error);
  }

  recordsCache = [];
  return [];
}

/**
 * 持久化记录到存储
 */
async function persistRecords(records: PracticeRecord[]): Promise<void> {
  try {
    const jsonStr = JSON.stringify(records);
    await AsyncStorage.setItem(RECORDS_KEY, jsonStr);
    recordsCache = records;
  } catch (error) {
    console.error('[数据存储模块] 持久化记录失败:', error);
    throw new Error('保存练习记录失败');
  }
}

// ==================== 对外接口 ====================

/**
 * 保存一条练习记录
 * @param record 练习记录（不含id和createdAt，自动生成）
 * @returns 保存后的完整记录
 */
export async function saveRecord(
  record: Omit<PracticeRecord, 'id' | 'createdAt'>,
): Promise<PracticeRecord> {
  const records = await loadRecords();

  const newRecord: PracticeRecord = {
    ...record,
    id: generateId(),
    createdAt: new Date().toISOString(),
  };

  // 插入到头部（最新的在前面）
  records.unshift(newRecord);

  // 超过上限时删除最旧的记录
  if (records.length > MAX_RECORDS) {
    records.splice(MAX_RECORDS);
  }

  await persistRecords(records);
  return newRecord;
}

/**
 * 查询练习记录列表
 * @param query 查询参数
 * @returns 匹配的记录列表
 */
export async function getRecords(query?: RecordQuery): Promise<PracticeRecord[]> {
  let records = await loadRecords();

  if (query) {
    // 按场景过滤
    if (query.scenario) {
      records = records.filter(r => r.scenario === query.scenario);
    }

    // 按职级过滤
    if (query.jobLevel) {
      records = records.filter(r => r.jobLevel === query.jobLevel);
    }

    // 按日期范围过滤
    if (query.startDate) {
      records = records.filter(r => r.createdAt >= query.startDate!);
    }
    if (query.endDate) {
      records = records.filter(r => r.createdAt <= query.endDate!);
    }

    // 分页
    const offset = query.offset || 0;
    const limit = query.limit || 20;
    records = records.slice(offset, offset + limit);
  }

  return records.map(r => ({ ...r })); // 返回副本，避免外部修改缓存
}

/**
 * 根据ID获取单条练习记录
 * @param recordId 记录ID
 * @returns 记录对象，不存在返回null
 */
export async function getRecordById(recordId: string): Promise<PracticeRecord | null> {
  const records = await loadRecords();
  const found = records.find(r => r.id === recordId);
  return found ? { ...found } : null;
}

/**
 * 删除一条练习记录
 * @param recordId 记录ID
 * @returns 是否删除成功
 */
export async function deleteRecord(recordId: string): Promise<boolean> {
  const records = await loadRecords();
  const index = records.findIndex(r => r.id === recordId);

  if (index === -1) {
    return false;
  }

  records.splice(index, 1);
  await persistRecords(records);
  return true;
}

/**
 * 获取练习统计数据
 * @returns 统计数据
 */
export async function getStats(): Promise<PracticeStats> {
  const records = await loadRecords();

  if (records.length === 0) {
    return {
      totalCount: 0,
      totalDuration: 0,
      averageScore: 0,
      scoreByDimension: {},
      recentScores: [],
    };
  }

  const totalCount = records.length;
  const totalDuration = records.reduce((sum, r) => sum + r.duration, 0);

  // 平均分
  const scores = records.map(r => r.feedback.overallScore);
  const averageScore = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);

  // 按维度平均分
  const dimensionScores: Record<string, number[]> = {};
  records.forEach(r => {
    r.feedback.dimensions.forEach(d => {
      if (!dimensionScores[d.name]) {
        dimensionScores[d.name] = [];
      }
      dimensionScores[d.name].push(d.score);
    });
  });

  const scoreByDimension: Record<string, number> = {};
  Object.entries(dimensionScores).forEach(([name, scores]) => {
    scoreByDimension[name] = Math.round(
      scores.reduce((a, b) => a + b, 0) / scores.length,
    );
  });

  // 最近10次得分
  const recentScores = scores.slice(0, 10);

  return {
    totalCount,
    totalDuration,
    averageScore,
    scoreByDimension,
    recentScores,
  };
}

/**
 * 清除所有练习记录（慎用）
 */
export async function clearAllRecords(): Promise<void> {
  try {
    await AsyncStorage.removeItem(RECORDS_KEY);
    recordsCache = [];
  } catch (error) {
    console.error('[数据存储模块] 清除记录失败:', error);
    throw new Error('清除练习记录失败');
  }
}
