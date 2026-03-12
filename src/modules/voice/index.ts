/**
 * 语音交互模块 - 负责人：研发B
 *
 * 职责：语音识别（录音+Whisper API）、语音合成（系统TTS）
 * 对外接口：startRecognition() / stopRecognition() / textToSpeech() / stopSpeech()
 * 不允许修改：权限模块、用户配置模块代码
 *
 * 语音方案：
 * - TTS：react-native 内置 TTS（iOS AVSpeechSynthesizer / Android TextToSpeech）
 * - 语音识别：react-native-audio-recorder-player 录音 + Whisper API 转文字
 *   无 API 时使用模拟模式
 */

import { NativeModules, NativeEventEmitter, Platform } from 'react-native';
import AudioRecorderPlayer, {
  AudioEncoderAndroidType,
  AudioSourceAndroidType,
  AVEncoderAudioQualityIOSType,
  AVEncodingOption,
} from 'react-native-audio-recorder-player';
import {
  RecognitionState,
  RecognitionResult,
  TTSConfig,
  TTSState,
} from '../../types';

// ==================== 录音实例 ====================

const audioRecorderPlayer = new AudioRecorderPlayer();
let currentRecordingPath = '';
let isRealRecording = false;

// ==================== 语音识别配置 ====================

interface WhisperConfig {
  /** OpenAI 兼容的 Whisper API 地址（如硅基流动） */
  baseURL: string;
  /** API Key */
  apiKey: string;
  /** 模型名称 */
  model: string;
}

let whisperConfig: WhisperConfig = {
  baseURL: 'https://api.siliconflow.cn/v1',
  apiKey: '', // 未配置时使用模拟模式
  model: 'FunAudioLLM/SenseVoiceSmall',
};

/**
 * 设置 Whisper 语音识别配置
 */
export function setWhisperConfig(config: Partial<WhisperConfig>): void {
  whisperConfig = { ...whisperConfig, ...config };
  console.log('[语音模块] Whisper配置已更新, hasKey:', !!whisperConfig.apiKey);
}

// ==================== 默认配置 ====================

const DEFAULT_TTS_CONFIG: TTSConfig = {
  speed: 0.5,
  pitch: 1.0,
  volume: 1.0,
  voice: undefined,
};

// ==================== 状态管理 ====================

let recognitionState: RecognitionState = 'idle';
let ttsState: TTSState = 'idle';
let recognitionCallback: ((result: RecognitionResult) => void) | null = null;
let recognitionErrorCallback: ((error: Error) => void) | null = null;
let ttsCompleteCallback: (() => void) | null = null;

// 模拟用的累积文本（开发阶段/无API时使用）
let simulatedText = '';
let simulationTimer: ReturnType<typeof setInterval> | null = null;

// 录音开始时间
let recordingStartTime = 0;

// ==================== TTS 实现（模拟模式） ====================

/**
 * 获取系统 TTS 模块
 * 注意：expo-speech / react-native-tts 均未安装，
 * Metro bundler 在编译期解析 require()，未安装的包即使在 try-catch 里也会崩溃。
 * 因此当前直接返回 null，使用模拟 TTS。
 * 安装 TTS 包后可取消注释对应代码。
 */
function getSystemTTS(): any {
  // 当前未安装任何 TTS 包，直接返回 null 使用模拟模式
  // 如果安装了 expo-speech，取消下面的注释：
  // try {
  //   const Speech = require('expo-speech');
  //   if (Speech?.speak) return { type: 'expo', module: Speech };
  // } catch {}

  // 如果安装了 react-native-tts，取消下面的注释：
  // try {
  //   const Tts = require('react-native-tts');
  //   if (Tts?.speak) return { type: 'rn-tts', module: Tts.default || Tts };
  // } catch {}

  return null;
}

// ==================== 对外接口 ====================

/**
 * 开始语音识别
 * 策略：有 Whisper API Key → 真实录音；无 Key → 模拟模式
 * @param onResult 识别结果回调（实时返回部分结果和最终结果）
 * @param onError 错误回调
 */
export async function startRecognition(
  onResult: (result: RecognitionResult) => void,
  onError?: (error: Error) => void,
): Promise<void> {
  if (recognitionState === 'listening') {
    console.warn('[语音模块] 正在识别中，请先停止当前识别');
    return;
  }

  recognitionCallback = onResult;
  recognitionErrorCallback = onError || null;
  recognitionState = 'listening';
  recordingStartTime = Date.now();

  try {
    // 优先：讯飞原生模块（如已集成）
    if (NativeModules.XFYunSpeech) {
      const emitter = new NativeEventEmitter(NativeModules.XFYunSpeech);

      emitter.addListener('onRecognitionResult', (data: any) => {
        const result: RecognitionResult = {
          text: data.text || '',
          confidence: data.confidence || 0,
          duration: data.duration || 0,
          isPartial: data.isPartial !== false,
        };
        recognitionCallback?.(result);
      });

      emitter.addListener('onRecognitionError', (data: any) => {
        recognitionState = 'error';
        recognitionErrorCallback?.(new Error(data.message || '语音识别错误'));
      });

      await NativeModules.XFYunSpeech.startRecognition({
        language: 'zh_cn',
        accent: 'mandarin',
        vadEos: 3000,
      });

      return;
    }

    // 有 Whisper API Key → 真实录音
    if (whisperConfig.apiKey) {
      console.log('[语音模块] 开始真实录音，录音完成后调用 Whisper API 转文字');
      isRealRecording = true;

      const fileName = Platform.OS === 'ios' ? 'recording.m4a' : 'recording.mp4';
      const result = await audioRecorderPlayer.startRecorder(undefined, {
        AudioEncoderAndroid: AudioEncoderAndroidType.AAC,
        AudioSourceAndroid: AudioSourceAndroidType.VOICE_RECOGNITION,
        AVEncoderAudioQualityKeyIOS: AVEncoderAudioQualityIOSType.max,
        AVNumberOfChannelsKeyIOS: 1,
        AVFormatIDKeyIOS: AVEncodingOption.aac,
      });
      currentRecordingPath = result;
      console.log('[语音模块] 录音已开始，路径:', currentRecordingPath);

      // 录音过程中给一个提示性回调（告诉用户正在录音）
      audioRecorderPlayer.addRecordBackListener((e: any) => {
        const durSec = Math.floor((e.currentPosition || 0) / 1000);
        recognitionCallback?.({
          text: `🎙️ 录音中... ${durSec}秒（结束后自动识别）`,
          confidence: 0,
          duration: e.currentPosition || 0,
          isPartial: true,
        });
      });

      return;
    }

    // 无 API Key → 模拟模式
    console.log('[语音模块] Whisper API 未配置，使用模拟识别模式');
    isRealRecording = false;
    startSimulatedRecognition(onResult);

  } catch (error) {
    recognitionState = 'error';
    isRealRecording = false;
    const err = error instanceof Error ? error : new Error('启动语音识别失败');
    recognitionErrorCallback?.(err);
  }
}

/**
 * 停止语音识别
 * 真实录音模式：停止录音 → 上传音频到 Whisper API → 返回转文字结果
 * @returns 最终识别结果
 */
export async function stopRecognition(): Promise<RecognitionResult | null> {
  if (recognitionState !== 'listening') {
    return null;
  }

  recognitionState = 'processing';
  const recordingDuration = Date.now() - recordingStartTime;

  try {
    // 讯飞原生模块
    if (NativeModules.XFYunSpeech) {
      const result = await NativeModules.XFYunSpeech.stopRecognition();
      recognitionState = 'idle';
      const finalResult: RecognitionResult = {
        text: result.text || '',
        confidence: result.confidence || 0,
        duration: result.duration || 0,
        isPartial: false,
      };
      recognitionCallback?.(finalResult);
      return finalResult;
    }

    // 真实录音模式：停止录音 + Whisper API 转文字
    if (isRealRecording && currentRecordingPath) {
      console.log('[语音模块] 停止录音，开始上传到 Whisper API...');
      
      // 通知 UI：正在识别中
      recognitionCallback?.({
        text: '🔄 录音结束，正在识别文字...',
        confidence: 0,
        duration: recordingDuration,
        isPartial: true,
      });

      const audioPath = await audioRecorderPlayer.stopRecorder();
      audioRecorderPlayer.removeRecordBackListener();
      console.log('[语音模块] 录音已停止，文件:', audioPath);

      // 调用 Whisper API 转文字
      const transcribedText = await callWhisperAPI(audioPath || currentRecordingPath);

      isRealRecording = false;
      currentRecordingPath = '';
      recognitionState = 'idle';

      const finalResult: RecognitionResult = {
        text: transcribedText,
        confidence: 0.95,
        duration: recordingDuration,
        isPartial: false,
      };
      recognitionCallback?.(finalResult);
      return finalResult;
    }

    // 模拟模式：停止模拟
    stopSimulatedRecognition();
    recognitionState = 'idle';
    const finalResult: RecognitionResult = {
      text: simulatedText || '这是一段模拟的语音识别文本，用于开发测试。',
      confidence: 0.95,
      duration: recordingDuration,
      isPartial: false,
    };
    recognitionCallback?.(finalResult);
    simulatedText = '';
    return finalResult;

  } catch (error) {
    console.error('[语音模块] 停止识别失败:', error);
    // 录音失败时尝试清理
    try {
      await audioRecorderPlayer.stopRecorder();
      audioRecorderPlayer.removeRecordBackListener();
    } catch {}
    isRealRecording = false;
    currentRecordingPath = '';
    recognitionState = 'error';

    // 降级返回模拟文本
    const fallbackResult: RecognitionResult = {
      text: simulatedText || '语音识别失败，请检查 API 配置后重试。',
      confidence: 0,
      duration: recordingDuration,
      isPartial: false,
    };
    recognitionCallback?.(fallbackResult);
    return fallbackResult;
  } finally {
    recognitionCallback = null;
    recognitionErrorCallback = null;
  }
}

/**
 * 文字转语音（使用系统TTS）
 * @param text 要播放的文字
 * @param config TTS配置（可选）
 * @param onComplete 播放完成回调
 */
export async function textToSpeech(
  text: string,
  config?: Partial<TTSConfig>,
  onComplete?: () => void,
): Promise<void> {
  if (ttsState === 'speaking') {
    await stopSpeech();
  }

  const ttsConfig = { ...DEFAULT_TTS_CONFIG, ...config };
  ttsCompleteCallback = onComplete || null;
  ttsState = 'speaking';

  try {
    const systemTTS = getSystemTTS();

    if (systemTTS?.type === 'expo') {
      // expo-speech
      systemTTS.module.speak(text, {
        language: 'zh-CN',
        rate: ttsConfig.speed,
        pitch: ttsConfig.pitch,
        volume: ttsConfig.volume,
        onDone: () => {
          ttsState = 'idle';
          ttsCompleteCallback?.();
        },
        onError: () => {
          ttsState = 'error';
          console.warn('[语音模块] expo-speech TTS 播放失败');
        },
      });
      return;
    }

    if (systemTTS?.type === 'rn-tts') {
      // react-native-tts
      const tts = systemTTS.module;
      tts.setDefaultLanguage('zh-CN');
      tts.setDefaultRate(ttsConfig.speed);
      tts.setDefaultPitch(ttsConfig.pitch);
      tts.addEventListener('tts-finish', () => {
        ttsState = 'idle';
        ttsCompleteCallback?.();
      });
      tts.speak(text);
      return;
    }

    // 回退：模拟TTS（打印日志+延时回调）
    console.log('[语音模块] TTS模拟播放:', text.substring(0, 50) + (text.length > 50 ? '...' : ''));
    const duration = Math.max(1500, text.length * 80);
    setTimeout(() => {
      ttsState = 'idle';
      ttsCompleteCallback?.();
    }, duration);

  } catch (error) {
    ttsState = 'error';
    console.error('[语音模块] TTS失败:', error);
    // 失败也触发回调，避免流程卡住
    setTimeout(() => {
      ttsCompleteCallback?.();
    }, 500);
  }
}

/**
 * 停止语音播放
 */
export async function stopSpeech(): Promise<void> {
  if (ttsState !== 'speaking') return;

  try {
    const systemTTS = getSystemTTS();
    if (systemTTS?.type === 'expo') {
      systemTTS.module.stop();
    } else if (systemTTS?.type === 'rn-tts') {
      systemTTS.module.stop();
    }
    if (NativeModules.XFYunSpeech) {
      await NativeModules.XFYunSpeech.stopSpeech();
    }
  } catch (error) {
    console.warn('[语音模块] 停止播放失败:', error);
  } finally {
    ttsState = 'idle';
    ttsCompleteCallback = null;
  }
}

/**
 * 获取当前语音识别状态
 */
export function getRecognitionState(): RecognitionState {
  return recognitionState;
}

/**
 * 获取当前TTS状态
 */
export function getTTSState(): TTSState {
  return ttsState;
}

// ==================== Whisper API 语音转文字 ====================

/**
 * 调用 Whisper 兼容 API 将音频文件转为文字
 * 支持硅基流动 SenseVoice / OpenAI Whisper 等 OpenAI 兼容接口
 */
async function callWhisperAPI(audioFilePath: string): Promise<string> {
  const { baseURL, apiKey, model } = whisperConfig;

  if (!apiKey) {
    throw new Error('Whisper API Key 未配置');
  }

  const apiURL = `${baseURL}/audio/transcriptions`;
  console.log('[语音模块] 调用 Whisper API:', apiURL, '模型:', model);

  // 使用 XMLHttpRequest 上传音频文件（FormData + multipart）
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', apiURL, true);
    xhr.setRequestHeader('Authorization', `Bearer ${apiKey}`);
    xhr.timeout = 60000; // 语音转文字可能较慢，给 60 秒

    const formData = new FormData();

    // React Native 的 FormData 支持 uri 方式上传文件
    const fileUri = audioFilePath.startsWith('file://') ? audioFilePath : `file://${audioFilePath}`;
    const fileName = Platform.OS === 'ios' ? 'recording.m4a' : 'recording.mp4';
    const fileType = Platform.OS === 'ios' ? 'audio/m4a' : 'audio/mp4';

    formData.append('file', {
      uri: fileUri,
      name: fileName,
      type: fileType,
    } as any);
    formData.append('model', model);

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const data = JSON.parse(xhr.responseText);
          const text = data.text || '';
          console.log('[语音模块] Whisper 转文字成功，长度:', text.length);
          if (!text) {
            reject(new Error('语音识别结果为空，请确保录音音量足够'));
            return;
          }
          resolve(text);
        } catch {
          reject(new Error('Whisper API 响应解析失败'));
        }
      } else {
        console.error('[语音模块] Whisper API 错误:', xhr.status, xhr.responseText);
        reject(new Error(`语音识别失败 (${xhr.status}): ${xhr.responseText}`));
      }
    };
    xhr.onerror = () => reject(new Error('语音识别网络请求失败'));
    xhr.ontimeout = () => reject(new Error('语音识别请求超时（60秒）'));
    xhr.send(formData);
  });
}

// ==================== 模拟识别（开发阶段） ====================

const SIMULATED_TEXTS = [
  '各位领导好，下面我汇报一下本季度的工作进展。',
  '本季度我们团队主要完成了三个核心项目。',
  '首先是用户增长方面，通过精细化运营策略，DAU提升了15%，MAU突破了200万。',
  '其次是技术架构升级，完成了微服务改造，系统稳定性从99.5%提升到99.9%，P99延迟降低了40%。',
  '第三是团队建设方面，新招入3名高级工程师，组织了12次技术分享会，团队整体技术能力显著提升。',
  '展望下季度，我们计划在AI能力建设、国际化拓展和技术降本增效三个方向持续发力。',
];

function startSimulatedRecognition(
  onResult: (result: RecognitionResult) => void,
): void {
  let index = 0;
  simulatedText = '';

  simulationTimer = setInterval(() => {
    if (index < SIMULATED_TEXTS.length) {
      simulatedText += SIMULATED_TEXTS[index];
      onResult({
        text: simulatedText,
        confidence: 0.88 + Math.random() * 0.12,
        duration: (index + 1) * 2500,
        isPartial: true,
      });
      index++;
    } else {
      stopSimulatedRecognition();
    }
  }, 2500);
}

function stopSimulatedRecognition(): void {
  if (simulationTimer) {
    clearInterval(simulationTimer);
    simulationTimer = null;
  }
}
