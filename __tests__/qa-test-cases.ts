/**
 * QA 测试用例库 + 全量回归清单
 * 负责人：QA
 * 
 * 按模块分类，覆盖功能测试、边界测试、集成测试、回归测试
 */

// ==================== 测试用例类型定义 ====================
interface TestCase {
  id: string;
  module: string;
  name: string;
  type: 'functional' | 'boundary' | 'integration' | 'regression';
  priority: 'P0' | 'P1' | 'P2';
  precondition: string;
  steps: string[];
  expected: string;
}

// ==================== 权限模块测试用例 ====================
export const permissionTestCases: TestCase[] = [
  {
    id: 'PERM-001',
    module: '权限模块',
    name: '首次打开App应弹窗申请麦克风权限',
    type: 'functional',
    priority: 'P0',
    precondition: '首次安装App，未授权任何权限',
    steps: ['打开App', '观察是否弹出系统权限申请弹窗'],
    expected: '弹出麦克风权限申请弹窗',
  },
  {
    id: 'PERM-002',
    module: '权限模块',
    name: '拒绝权限后应提示"无权限无法使用"',
    type: 'functional',
    priority: 'P0',
    precondition: '权限弹窗已弹出',
    steps: ['点击"拒绝"', '观察提示信息'],
    expected: '显示提示"需要麦克风和语音识别权限才能正常使用"',
  },
  {
    id: 'PERM-003',
    module: '权限模块',
    name: '永久拒绝后应引导去设置页',
    type: 'functional',
    priority: 'P0',
    precondition: '权限已被永久拒绝（blocked）',
    steps: ['触发权限申请', '观察弹窗'],
    expected: '弹窗显示"去设置"按钮，点击后跳转系统设置页',
  },
  {
    id: 'PERM-004',
    module: '权限模块',
    name: '授权后再次检查应返回granted',
    type: 'boundary',
    priority: 'P1',
    precondition: '已授权麦克风权限',
    steps: ['调用checkPermission()', '检查返回值'],
    expected: 'microphone字段为"granted"',
  },
];

// ==================== 用户配置模块测试用例 ====================
export const userConfigTestCases: TestCase[] = [
  {
    id: 'CONF-001',
    module: '用户配置模块',
    name: '首次打开应显示默认P6职级',
    type: 'functional',
    priority: 'P0',
    precondition: '首次安装，无本地配置',
    steps: ['打开App', '进入个人中心', '查看当前职级'],
    expected: '显示P6 - 高级工程师/高级产品经理',
  },
  {
    id: 'CONF-002',
    module: '用户配置模块',
    name: '修改职级后重启App应保持',
    type: 'functional',
    priority: 'P0',
    precondition: '已打开App',
    steps: ['进入设置', '选择P8职级', '保存', '杀死App', '重新打开', '检查职级'],
    expected: '重启后职级仍为P8',
  },
  {
    id: 'CONF-003',
    module: '用户配置模块',
    name: '昵称应限制20字以内',
    type: 'boundary',
    priority: 'P1',
    precondition: '在设置页',
    steps: ['输入21个字符', '检查输入框'],
    expected: '最多只能输入20个字符',
  },
  {
    id: 'CONF-004',
    module: '用户配置模块',
    name: '所有职级选项都应可选',
    type: 'functional',
    priority: 'P1',
    precondition: '在设置页',
    steps: ['逐个点击P6到P10', '每次检查保存后的值'],
    expected: 'P6/P7/P8/P9/P10都能正常选择和保存',
  },
];

// ==================== 语音交互模块测试用例 ====================
export const voiceTestCases: TestCase[] = [
  {
    id: 'YUYIN-001',
    module: '语音交互模块',
    name: '点击开始练习后说10个字应实时显示文字',
    type: 'functional',
    priority: 'P0',
    precondition: '已授权麦克风权限，在练习页',
    steps: ['点击"开始练习"', '说10个字', '观察屏幕文字'],
    expected: '实时显示识别的文字，无明显延迟',
  },
  {
    id: 'YUYIN-002',
    module: '语音交互模块',
    name: '文字转语音应正常播放',
    type: 'functional',
    priority: 'P0',
    precondition: '在练习页',
    steps: ['触发引导语播放', '听语音输出'],
    expected: '正常播放引导语音频，语速适中',
  },
  {
    id: 'YUYIN-003',
    module: '语音交互模块',
    name: '无声音输入3秒后应自动处理',
    type: 'boundary',
    priority: 'P1',
    precondition: '正在识别中',
    steps: ['开始识别后保持沉默3秒'],
    expected: '不崩溃，保持监听状态或提示用户',
  },
  {
    id: 'YUYIN-004',
    module: '语音交互模块',
    name: '连续开始/停止识别不应崩溃',
    type: 'boundary',
    priority: 'P1',
    precondition: '在练习页',
    steps: ['快速点击"开始"-"停止"-"开始"-"停止"'],
    expected: '不崩溃，状态正确切换',
  },
];

// ==================== 场景逻辑模块测试用例 ====================
export const scenarioTestCases: TestCase[] = [
  {
    id: 'SCENE-001',
    module: '场景逻辑模块',
    name: '选择P6职级进入工作汇报场景应显示P6引导语',
    type: 'functional',
    priority: 'P0',
    precondition: '用户职级设为P6',
    steps: ['首页选择"工作汇报"', '进入练习页', '查看引导语'],
    expected: '引导语包含P6相关内容（背景→进展→成果→计划）',
  },
  {
    id: 'SCENE-002',
    module: '场景逻辑模块',
    name: '不同职级应返回不同评分维度',
    type: 'functional',
    priority: 'P0',
    precondition: '无',
    steps: ['分别以P6和P9完成练习', '对比评分维度'],
    expected: 'P6有"逻辑清晰度/数据支撑"等，P9有"战略高度/商业价值"等',
  },
  {
    id: 'SCENE-003',
    module: '场景逻辑模块',
    name: '4个练习场景都应可进入',
    type: 'functional',
    priority: 'P0',
    precondition: '在首页',
    steps: ['逐个点击4个场景卡片'],
    expected: '都能正常进入练习页，显示对应引导语',
  },
];

// ==================== UI页面模块测试用例 ====================
export const uiTestCases: TestCase[] = [
  {
    id: 'UI-001',
    module: 'UI页面模块',
    name: '首页应显示4个场景卡片',
    type: 'functional',
    priority: 'P0',
    precondition: '打开App',
    steps: ['查看首页'],
    expected: '显示工作汇报、项目复盘、团队会议、晋升答辩4个卡片',
  },
  {
    id: 'UI-002',
    module: 'UI页面模块',
    name: '底部Tab切换应正常',
    type: 'functional',
    priority: 'P0',
    precondition: '在主页面',
    steps: ['点击"首页"Tab', '点击"历史"Tab', '点击"我的"Tab'],
    expected: '各页面正常切换，内容正确显示',
  },
  {
    id: 'UI-003',
    module: 'UI页面模块',
    name: '练习完成后复盘页应显示完整报告',
    type: 'functional',
    priority: 'P0',
    precondition: '完成一次练习',
    steps: ['结束练习', '查看结果页/从历史进入复盘页'],
    expected: '显示总分、各维度评分条、总结、改进建议',
  },
  {
    id: 'UI-004',
    module: 'UI页面模块',
    name: '下拉刷新应更新数据',
    type: 'functional',
    priority: 'P1',
    precondition: '在首页或历史页',
    steps: ['下拉页面'],
    expected: '触发刷新动画，数据更新',
  },
];

// ==================== 数据存储模块测试用例 ====================
export const storageTestCases: TestCase[] = [
  {
    id: 'DATA-001',
    module: '数据存储模块',
    name: '练习记录应正确保存和查询',
    type: 'functional',
    priority: 'P0',
    precondition: '完成一次练习',
    steps: ['结束练习', '进入历史页', '查看记录列表'],
    expected: '能看到刚完成的练习记录，信息完整',
  },
  {
    id: 'DATA-002',
    module: '数据存储模块',
    name: '杀死App后记录应保持',
    type: 'functional',
    priority: 'P0',
    precondition: '已有练习记录',
    steps: ['杀死App', '重新打开', '查看历史页'],
    expected: '记录完好保存，无数据丢失',
  },
  {
    id: 'DATA-003',
    module: '数据存储模块',
    name: '清除记录功能应生效',
    type: 'functional',
    priority: 'P1',
    precondition: '已有练习记录',
    steps: ['进入个人中心', '点击"清除所有练习记录"', '确认'],
    expected: '所有记录被清除，历史页显示空状态',
  },
];

// ==================== 全量回归测试清单（每次迭代必跑） ====================
export const regressionTestCases: TestCase[] = [
  {
    id: 'REG-001',
    module: '集成',
    name: '选择P6职级，完整完成一次工作汇报练习',
    type: 'regression',
    priority: 'P0',
    precondition: '用户职级为P6，已授权权限',
    steps: [
      '首页选择"工作汇报"',
      '查看引导语（应为P6版本）',
      '点击开始，说话10秒',
      '点击结束',
      '查看评分报告',
      '返回首页',
    ],
    expected: '全流程正常：引导语为P6版本，语音识别正常，评分报告显示完整，返回首页正常',
  },
  {
    id: 'REG-002',
    module: '集成',
    name: '保存复盘记录后在历史页可查看',
    type: 'regression',
    priority: 'P0',
    precondition: '刚完成一次练习',
    steps: [
      '从结果页返回',
      '切换到"历史"Tab',
      '点击刚完成的记录',
    ],
    expected: '能看到保存的记录，信息完整（场景、分数、文本、建议）',
  },
  {
    id: 'REG-003',
    module: '集成',
    name: '修改职级后练习场景引导语应更新',
    type: 'regression',
    priority: 'P0',
    precondition: '当前P6',
    steps: [
      '进入设置，改为P9',
      '返回首页',
      '选择"工作汇报"',
      '查看引导语',
    ],
    expected: '引导语变为P9版本（包含战略、商业价值等关键词）',
  },
  {
    id: 'REG-004',
    module: '集成',
    name: 'Tab切换不丢失状态',
    type: 'regression',
    priority: 'P1',
    precondition: '已有练习记录',
    steps: [
      '在首页查看统计数字',
      '切换到历史页',
      '切换到个人中心',
      '切回首页',
    ],
    expected: '各页面数据正常，统计数字未变化',
  },
  {
    id: 'REG-005',
    module: '集成',
    name: '4个场景都能完整走通',
    type: 'regression',
    priority: 'P0',
    precondition: '已授权权限',
    steps: [
      '分别进入工作汇报/项目复盘/团队会议/晋升答辩',
      '每个场景开始→说话→结束→查看结果',
    ],
    expected: '4个场景都能正常完成，引导语和评分维度各不相同',
  },
];

// ==================== 导出全部用例 ====================
export const allTestCases: TestCase[] = [
  ...permissionTestCases,
  ...userConfigTestCases,
  ...voiceTestCases,
  ...scenarioTestCases,
  ...uiTestCases,
  ...storageTestCases,
  ...regressionTestCases,
];

// 统计
export const testSummary = {
  total: allTestCases.length,
  byModule: {
    '权限模块': permissionTestCases.length,
    '用户配置模块': userConfigTestCases.length,
    '语音交互模块': voiceTestCases.length,
    '场景逻辑模块': scenarioTestCases.length,
    'UI页面模块': uiTestCases.length,
    '数据存储模块': storageTestCases.length,
    '全量回归': regressionTestCases.length,
  },
  byPriority: {
    P0: allTestCases.filter(t => t.priority === 'P0').length,
    P1: allTestCases.filter(t => t.priority === 'P1').length,
    P2: allTestCases.filter(t => t.priority === 'P2').length,
  },
};
