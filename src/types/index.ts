/**
 * 表达力App - 全局类型定义
 * 所有模块必须基于此类型文件开发，确保接口一致
 */

// ==================== 用户配置类型 ====================

/** 职级枚举 */
export type JobLevel = 'P6' | 'P7' | 'P8' | 'P9' | 'P10';

/** 公司类型 */
export type CompanyType = 'internet' | 'finance' | 'manufacturing' | 'government' | 'education' | 'other';

/** 用户配置 */
export interface UserConfig {
  jobLevel: JobLevel;
  companyType: CompanyType;
  nickname: string;
  createdAt: string;
  updatedAt: string;
}

// ==================== 权限类型 ====================

/** 权限状态 */
export type PermissionStatus = 'granted' | 'denied' | 'blocked' | 'undetermined';

/** 权限检查结果 */
export interface PermissionResult {
  microphone: PermissionStatus;
  speechRecognition: PermissionStatus;
}

// ==================== 语音交互类型 ====================

/** 语音识别状态 */
export type RecognitionState = 'idle' | 'listening' | 'processing' | 'error';

/** 语音识别结果 */
export interface RecognitionResult {
  text: string;
  confidence: number;
  duration: number; // 毫秒
  isPartial: boolean;
}

/** 语音合成配置 */
export interface TTSConfig {
  speed: number;    // 0.5 - 2.0
  pitch: number;    // 0.5 - 2.0
  volume: number;   // 0.0 - 1.0
  voice?: string;   // 声音类型
}

/** 语音合成状态 */
export type TTSState = 'idle' | 'speaking' | 'paused' | 'error';

// ==================== 场景逻辑类型 ====================

/** 练习场景 */
export type ScenarioType = 'work_report' | 'project_review' | 'team_meeting' | 'promotion_defense';

/** 评分维度 */
export interface ScoreDimension {
  name: string;
  score: number;       // 0 - 100
  weight: number;      // 权重
  feedback: string;    // 反馈话术
}

/** Prompt模板 */
export interface PromptTemplate {
  level: JobLevel;
  scenario: ScenarioType;
  systemPrompt: string;
  guidePrompt: string;
  scoreDimensions: string[];  // 评分维度名称列表
}

/** 场景配置 */
export interface ScenarioConfig {
  type: ScenarioType;
  title: string;
  description: string;
  duration: number;     // 建议时长（秒）
  difficulty: 'easy' | 'medium' | 'hard';
}

/** AI反馈结果 */
export interface AIFeedback {
  overallScore: number;
  dimensions: ScoreDimension[];
  summary: string;
  suggestions: string[];
}

// ==================== 数据存储类型 ====================

/** 练习记录 */
export interface PracticeRecord {
  id: string;
  userId: string;
  scenario: ScenarioType;
  jobLevel: JobLevel;
  spokenText: string;
  duration: number;       // 毫秒
  feedback: AIFeedback;
  createdAt: string;
}

/** 练习记录查询参数 */
export interface RecordQuery {
  scenario?: ScenarioType;
  jobLevel?: JobLevel;
  startDate?: string;
  endDate?: string;
  limit?: number;
  offset?: number;
}

/** 练习统计 */
export interface PracticeStats {
  totalCount: number;
  totalDuration: number;
  averageScore: number;
  scoreByDimension: Record<string, number>;
  recentScores: number[];   // 最近10次得分
}

// ==================== 导航类型 ====================

export type RootStackParamList = {
  Main: undefined;
  Practice: { scenario: ScenarioType };
  Review: { recordId: string };
  Settings: undefined;
};

export type MainTabParamList = {
  Home: undefined;
  History: undefined;
  Profile: undefined;
};
