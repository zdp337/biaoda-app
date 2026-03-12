/**
 * 语音交互模块 - 单元测试
 * 负责人：研发B
 */

import {
  startRecognition,
  stopRecognition,
  textToSpeech,
  stopSpeech,
  getRecognitionState,
  getTTSState,
} from '../src/modules/voice';

// Mock react-native
jest.mock('react-native', () => ({
  NativeModules: {}, // 不提供XFYunSpeech，触发模拟模式
  NativeEventEmitter: jest.fn(() => ({
    addListener: jest.fn(),
    removeAllListeners: jest.fn(),
  })),
  Platform: { OS: 'ios' },
}));

describe('语音交互模块', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('getRecognitionState', () => {
    it('初始状态应为idle', () => {
      expect(getRecognitionState()).toBe('idle');
    });
  });

  describe('getTTSState', () => {
    it('初始状态应为idle', () => {
      expect(getTTSState()).toBe('idle');
    });
  });

  describe('startRecognition（模拟模式）', () => {
    it('应调用回调返回模拟文本', async () => {
      const results: string[] = [];
      await startRecognition((result) => {
        results.push(result.text);
      });

      // 推进定时器，触发模拟回调
      jest.advanceTimersByTime(2000);
      expect(results.length).toBeGreaterThan(0);
      expect(results[0].length).toBeGreaterThan(0);
    });
  });

  describe('stopRecognition', () => {
    it('应返回最终结果', async () => {
      await startRecognition(() => {});
      jest.advanceTimersByTime(4000);

      const result = await stopRecognition();
      expect(result).not.toBeNull();
      expect(result!.isPartial).toBe(false);
      expect(result!.text.length).toBeGreaterThan(0);
    });
  });

  describe('textToSpeech（模拟模式）', () => {
    it('应在播放完成后调用回调', async () => {
      const onComplete = jest.fn();
      await textToSpeech('测试文本', undefined, onComplete);

      // 推进定时器等待模拟播放完成
      jest.advanceTimersByTime(5000);
      expect(onComplete).toHaveBeenCalled();
    });
  });
});
