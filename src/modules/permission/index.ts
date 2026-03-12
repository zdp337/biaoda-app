/**
 * 权限模块 - 负责人：研发A
 * 
 * 职责：麦克风/语音权限申请、权限状态管理
 * 对外接口：checkPermission() / requestPermission()
 * 不允许修改：其他所有模块代码
 */

import { Platform, Alert, Linking } from 'react-native';
import { PermissionStatus, PermissionResult } from '../../types';

// ==================== 权限状态缓存 ====================
let cachedPermissionResult: PermissionResult | null = null;

// ==================== 平台适配层 ====================

/**
 * iOS 权限检查实现
 */
async function checkIOSPermission(): Promise<PermissionResult> {
  try {
    // React Native Permissions 库检查
    const { check, PERMISSIONS, RESULTS } = require('react-native-permissions');

    const micResult = await check(PERMISSIONS.IOS.MICROPHONE);
    const speechResult = await check(PERMISSIONS.IOS.SPEECH_RECOGNITION);

    return {
      microphone: mapPermissionResult(micResult),
      speechRecognition: mapPermissionResult(speechResult),
    };
  } catch (error) {
    console.warn('[权限模块] iOS 权限检查失败，回退到默认状态:', error);
    return { microphone: 'undetermined', speechRecognition: 'undetermined' };
  }
}

/**
 * Android 权限检查实现
 */
async function checkAndroidPermission(): Promise<PermissionResult> {
  try {
    const { check, PERMISSIONS, RESULTS } = require('react-native-permissions');

    const micResult = await check(PERMISSIONS.ANDROID.RECORD_AUDIO);

    return {
      microphone: mapPermissionResult(micResult),
      speechRecognition: mapPermissionResult(micResult), // Android 语音识别复用录音权限
    };
  } catch (error) {
    console.warn('[权限模块] Android 权限检查失败，回退到默认状态:', error);
    return { microphone: 'undetermined', speechRecognition: 'undetermined' };
  }
}

/**
 * iOS 权限申请实现
 */
async function requestIOSPermission(): Promise<PermissionResult> {
  try {
    const { request, PERMISSIONS } = require('react-native-permissions');

    const micResult = await request(PERMISSIONS.IOS.MICROPHONE);
    const speechResult = await request(PERMISSIONS.IOS.SPEECH_RECOGNITION);

    return {
      microphone: mapPermissionResult(micResult),
      speechRecognition: mapPermissionResult(speechResult),
    };
  } catch (error) {
    console.error('[权限模块] iOS 权限申请失败:', error);
    return { microphone: 'denied', speechRecognition: 'denied' };
  }
}

/**
 * Android 权限申请实现
 */
async function requestAndroidPermission(): Promise<PermissionResult> {
  try {
    const { request, PERMISSIONS } = require('react-native-permissions');

    const micResult = await request(PERMISSIONS.ANDROID.RECORD_AUDIO);

    return {
      microphone: mapPermissionResult(micResult),
      speechRecognition: mapPermissionResult(micResult),
    };
  } catch (error) {
    console.error('[权限模块] Android 权限申请失败:', error);
    return { microphone: 'denied', speechRecognition: 'denied' };
  }
}

// ==================== 工具函数 ====================

/**
 * 将第三方库的权限结果映射为统一枚举
 */
function mapPermissionResult(result: string): PermissionStatus {
  const { RESULTS } = require('react-native-permissions');
  switch (result) {
    case RESULTS.GRANTED:
    case RESULTS.LIMITED:
      return 'granted';
    case RESULTS.UNAVAILABLE:
      // 设备不支持该权限（如模拟器无麦克风），视为已授权，由上层走模拟模式
      console.log('[权限模块] 权限UNAVAILABLE，降级为granted（模拟器/设备不支持）');
      return 'granted';
    case RESULTS.DENIED:
      return 'denied';
    case RESULTS.BLOCKED:
      return 'blocked';
    default:
      return 'undetermined';
  }
}

// ==================== 对外接口 ====================

/**
 * 检查当前权限状态
 * @returns 权限检查结果
 */
export async function checkPermission(): Promise<PermissionResult> {
  const result = Platform.OS === 'ios'
    ? await checkIOSPermission()
    : await checkAndroidPermission();

  cachedPermissionResult = result;
  return result;
}

/**
 * 申请权限（首次弹窗 或 引导用户去设置页）
 * @returns 权限申请结果
 */
export async function requestPermission(): Promise<PermissionResult> {
  // 先检查当前状态
  const currentStatus = await checkPermission();

  // 如果已经授权，直接返回
  if (
    currentStatus.microphone === 'granted' &&
    currentStatus.speechRecognition === 'granted'
  ) {
    return currentStatus;
  }

  // 如果被永久拒绝，引导用户去设置页
  if (
    currentStatus.microphone === 'blocked' ||
    currentStatus.speechRecognition === 'blocked'
  ) {
    showSettingsAlert();
    return currentStatus;
  }

  // 首次申请或被拒绝过（非永久），尝试弹窗申请
  const result = Platform.OS === 'ios'
    ? await requestIOSPermission()
    : await requestAndroidPermission();

  cachedPermissionResult = result;
  return result;
}

/**
 * 获取缓存的权限状态（同步，不重新检查）
 * @returns 缓存的权限结果，可能为null（未检查过）
 */
export function getCachedPermission(): PermissionResult | null {
  return cachedPermissionResult;
}

/**
 * 检查是否拥有所有必要权限
 * @returns 是否有完整权限
 */
export async function hasFullPermission(): Promise<boolean> {
  const result = await checkPermission();
  return (
    result.microphone === 'granted' &&
    result.speechRecognition === 'granted'
  );
}

/**
 * 引导用户打开系统设置页
 */
export function openSettings(): void {
  Linking.openSettings().catch(() => {
    console.warn('[权限模块] 无法打开系统设置');
  });
}

// ==================== 内部函数 ====================

/**
 * 显示引导去设置页的弹窗
 */
function showSettingsAlert(): void {
  Alert.alert(
    '需要权限',
    '表达力需要麦克风和语音识别权限才能正常使用。请前往系统设置开启权限。',
    [
      { text: '取消', style: 'cancel' },
      { text: '去设置', onPress: () => openSettings() },
    ],
  );
}
