/**
 * UI页面模块 - 练习页
 * 负责人：研发C
 * 
 * 职责：语音练习交互、实时显示识别文本、计时
 * 调用接口：voice.startRecognition/stopRecognition, scenario.getPromptByLevel/getGuideText,
 *          permission.hasFullPermission/requestPermission, userConfig.getUserConfig
 * 不允许修改：语音、场景模块核心代码
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Animated,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList, RecognitionResult, AIFeedback } from '../types';
import { startRecognition, stopRecognition, textToSpeech } from '../modules/voice';
import { getPromptByLevel, getGuideText, parseAIFeedback } from '../modules/scenario';
import { hasFullPermission, requestPermission } from '../modules/permission';
import { getUserConfig } from '../modules/user-config';
import { saveRecord } from '../modules/storage';
import { callAIScoring } from '../modules/ai-service';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type PracticeRouteProp = RouteProp<RootStackParamList, 'Practice'>;

type PracticePhase = 'preparing' | 'guide' | 'practicing' | 'processing' | 'done';

export default function PracticeScreen() {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<PracticeRouteProp>();
  const { scenario } = route.params;

  const [phase, setPhase] = useState<PracticePhase>('preparing');
  const [recognizedText, setRecognizedText] = useState('');
  const [elapsed, setElapsed] = useState(0); // 秒
  const [guideText, setGuideText] = useState('');
  const [feedback, setFeedback] = useState<AIFeedback | null>(null);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<number>(0);
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // 脉冲动画
  useEffect(() => {
    if (phase === 'practicing') {
      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.3,
            duration: 800,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
          }),
        ]),
      );
      pulse.start();
      return () => pulse.stop();
    }
  }, [phase, pulseAnim]);

  // 初始化：检查权限 + 加载引导语
  useEffect(() => {
    (async () => {
      // 检查权限
      const permitted = await hasFullPermission();
      if (!permitted) {
        const result = await requestPermission();
        if (result.microphone !== 'granted') {
          // 权限未授权，提供模拟模式选项
          Alert.alert(
            '权限提示',
            '未获得麦克风权限，是否以模拟模式继续练习？（模拟模式使用预设文本代替语音输入）',
            [
              { text: '返回', style: 'cancel', onPress: () => navigation.goBack() },
              { text: '模拟模式', onPress: async () => {
                const config = await getUserConfig();
                const guide = getGuideText(config.jobLevel, scenario);
                setGuideText(guide);
                setPhase('guide');
                textToSpeech(guide, undefined, () => {});
              }},
            ],
          );
          return;
        }
      }

      // 加载引导语
      const config = await getUserConfig();
      const guide = getGuideText(config.jobLevel, scenario);
      setGuideText(guide);
      setPhase('guide');

      // 播放引导语
      textToSpeech(guide, undefined, () => {
        // 引导语播放完毕，可以开始练习
      });
    })();

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [scenario, navigation]);

  // 计时器
  useEffect(() => {
    if (phase === 'practicing') {
      startTimeRef.current = Date.now();
      timerRef.current = setInterval(() => {
        setElapsed(Math.floor((Date.now() - startTimeRef.current) / 1000));
      }, 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
  }, [phase]);

  // 开始练习
  const handleStart = useCallback(async () => {
    setPhase('practicing');
    setRecognizedText('');
    setElapsed(0);

    await startRecognition(
      (result: RecognitionResult) => {
        setRecognizedText(result.text);
      },
      (error: Error) => {
        console.error('[练习页] 识别错误:', error);
        Alert.alert('识别错误', error.message);
        setPhase('guide');
      },
    );
  }, []);

  // 结束练习
  const handleStop = useCallback(async () => {
    setPhase('processing');

    const result = await stopRecognition();
    const finalText = result?.text || recognizedText;
    const duration = Date.now() - startTimeRef.current;

    // 调用AI评分（真实API或本地智能评分）
    const config = await getUserConfig();
    const template = getPromptByLevel(config.jobLevel, scenario);

    let aiResponse: string;
    try {
      aiResponse = await callAIScoring(
        template.systemPrompt,
        finalText,
        config.jobLevel,
        scenario,
        duration,
      );
    } catch (error: any) {
      console.error('[练习页] AI评分调用异常:', error);
      // callAIScoring 内部已有降级，这里是额外兜底
      aiResponse = JSON.stringify({
        overallScore: 65,
        dimensions: template.scoreDimensions.map(name => ({
          name, score: 65, weight: 1, feedback: '评分服务暂时不可用，请稍后重试。',
        })),
        summary: '评分服务暂时不可用，已使用默认评分。',
        suggestions: ['建议稍后重试以获取更准确的评分'],
      });
    }

    const parsedFeedback = parseAIFeedback(aiResponse, config.jobLevel, scenario);
    setFeedback(parsedFeedback);

    // 保存记录
    await saveRecord({
      userId: 'default_user',
      scenario,
      jobLevel: config.jobLevel,
      spokenText: finalText,
      duration,
      feedback: parsedFeedback,
    });

    setPhase('done');
  }, [recognizedText, scenario]);

  // 格式化时间
  const formatTime = (seconds: number): string => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <View style={styles.container}>
      {/* 顶部状态栏 */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backBtn}>← 返回</Text>
        </TouchableOpacity>
        <Text style={styles.timer}>{formatTime(elapsed)}</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.contentInner}>
        {/* 引导语阶段 */}
        {phase === 'guide' && (
          <View style={styles.guideSection}>
            <Text style={styles.phaseTitle}>准备开始</Text>
            <View style={styles.guideCard}>
              <Text style={styles.guideText}>{guideText}</Text>
            </View>
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={handleStart}
              activeOpacity={0.8}
            >
              <Text style={styles.primaryBtnText}>开始练习</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* 练习进行中 */}
        {phase === 'practicing' && (
          <View style={styles.practicingSection}>
            <View style={styles.micArea}>
              <Animated.View
                style={[
                  styles.micPulse,
                  { transform: [{ scale: pulseAnim }] },
                ]}
              />
              <View style={styles.micIcon}>
                <Text style={styles.micEmoji}>🎙️</Text>
              </View>
              <Text style={styles.listeningText}>正在倾听...</Text>
            </View>

            <View style={styles.textArea}>
              <Text style={styles.recognizedText}>
                {recognizedText || '请开始说话...'}
              </Text>
            </View>

            <TouchableOpacity
              style={styles.stopBtn}
              onPress={handleStop}
              activeOpacity={0.8}
            >
              <Text style={styles.stopBtnText}>结束练习</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* 处理中 */}
        {phase === 'processing' && (
          <View style={styles.processingSection}>
            <Text style={styles.processingText}>正在分析你的表达...</Text>
          </View>
        )}

        {/* 结果展示 */}
        {phase === 'done' && feedback && (
          <View style={styles.resultSection}>
            <Text style={styles.phaseTitle}>练习报告</Text>

            {/* 总分 */}
            <View style={styles.scoreCard}>
              <Text style={styles.totalScore}>{feedback.overallScore}</Text>
              <Text style={styles.totalScoreLabel}>综合得分</Text>
            </View>

            {/* 维度评分 */}
            {feedback.dimensions.map((dim, index) => (
              <View key={index} style={styles.dimensionRow}>
                <Text style={styles.dimensionName}>{dim.name}</Text>
                <View style={styles.scoreBar}>
                  <View
                    style={[
                      styles.scoreBarFill,
                      {
                        width: `${dim.score}%`,
                        backgroundColor:
                          dim.score >= 80
                            ? '#4CAF50'
                            : dim.score >= 60
                            ? '#FF9800'
                            : '#F44336',
                      },
                    ]}
                  />
                </View>
                <Text style={styles.dimensionScore}>{dim.score}</Text>
              </View>
            ))}

            {/* 总结 */}
            <View style={styles.summaryCard}>
              <Text style={styles.summaryTitle}>总结</Text>
              <Text style={styles.summaryText}>{feedback.summary}</Text>
            </View>

            {/* 建议 */}
            <View style={styles.suggestionsCard}>
              <Text style={styles.summaryTitle}>改进建议</Text>
              {feedback.suggestions.map((sug, i) => (
                <Text key={i} style={styles.suggestionItem}>
                  {i + 1}. {sug}
                </Text>
              ))}
            </View>

            {/* 操作按钮 */}
            <View style={styles.actionRow}>
              <TouchableOpacity
                style={styles.secondaryBtn}
                onPress={() => navigation.goBack()}
              >
                <Text style={styles.secondaryBtnText}>返回首页</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={() => {
                  setPhase('guide');
                  setRecognizedText('');
                  setElapsed(0);
                  setFeedback(null);
                }}
              >
                <Text style={styles.primaryBtnText}>再练一次</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* 准备阶段 */}
        {phase === 'preparing' && (
          <View style={styles.processingSection}>
            <Text style={styles.processingText}>正在检查权限...</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7FA',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 50,
    paddingBottom: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
  },
  backBtn: {
    fontSize: 16,
    color: '#2196F3',
  },
  timer: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1A1A1A',
    fontVariant: ['tabular-nums'],
  },
  headerSpacer: {
    width: 50,
  },
  content: {
    flex: 1,
  },
  contentInner: {
    padding: 16,
    paddingBottom: 40,
  },
  phaseTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1A1A1A',
    textAlign: 'center',
    marginBottom: 20,
  },
  // 引导语阶段
  guideSection: {
    alignItems: 'center',
    paddingTop: 40,
  },
  guideCard: {
    backgroundColor: '#FFFFFF',
    padding: 24,
    borderRadius: 16,
    width: '100%',
    marginBottom: 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  guideText: {
    fontSize: 16,
    color: '#333333',
    lineHeight: 26,
  },
  // 练习中
  practicingSection: {
    alignItems: 'center',
    paddingTop: 20,
  },
  micArea: {
    alignItems: 'center',
    marginBottom: 32,
  },
  micPulse: {
    position: 'absolute',
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(33, 150, 243, 0.15)',
  },
  micIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#2196F3',
    justifyContent: 'center',
    alignItems: 'center',
  },
  micEmoji: {
    fontSize: 36,
  },
  listeningText: {
    marginTop: 12,
    fontSize: 16,
    color: '#2196F3',
    fontWeight: '500',
  },
  textArea: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 16,
    width: '100%',
    minHeight: 200,
    marginBottom: 32,
  },
  recognizedText: {
    fontSize: 16,
    color: '#333333',
    lineHeight: 26,
  },
  stopBtn: {
    backgroundColor: '#F44336',
    paddingHorizontal: 48,
    paddingVertical: 16,
    borderRadius: 30,
  },
  stopBtnText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
  // 处理中
  processingSection: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 100,
  },
  processingText: {
    fontSize: 18,
    color: '#666666',
  },
  // 结果
  resultSection: {
    paddingTop: 10,
  },
  scoreCard: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 32,
    borderRadius: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  totalScore: {
    fontSize: 56,
    fontWeight: '800',
    color: '#2196F3',
  },
  totalScoreLabel: {
    fontSize: 16,
    color: '#999999',
    marginTop: 4,
  },
  dimensionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 12,
    marginBottom: 8,
  },
  dimensionName: {
    width: 90,
    fontSize: 14,
    color: '#333333',
    fontWeight: '500',
  },
  scoreBar: {
    flex: 1,
    height: 8,
    backgroundColor: '#F0F0F0',
    borderRadius: 4,
    marginHorizontal: 12,
    overflow: 'hidden',
  },
  scoreBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  dimensionScore: {
    width: 30,
    fontSize: 14,
    fontWeight: '600',
    color: '#333333',
    textAlign: 'right',
  },
  summaryCard: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 16,
    marginTop: 12,
    marginBottom: 12,
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 10,
  },
  summaryText: {
    fontSize: 14,
    color: '#666666',
    lineHeight: 22,
  },
  suggestionsCard: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 16,
    marginBottom: 24,
  },
  suggestionItem: {
    fontSize: 14,
    color: '#666666',
    lineHeight: 22,
    marginBottom: 6,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  primaryBtn: {
    flex: 1,
    backgroundColor: '#2196F3',
    paddingVertical: 16,
    borderRadius: 30,
    alignItems: 'center',
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryBtn: {
    flex: 1,
    backgroundColor: '#F0F0F0',
    paddingVertical: 16,
    borderRadius: 30,
    alignItems: 'center',
  },
  secondaryBtnText: {
    color: '#333333',
    fontSize: 16,
    fontWeight: '600',
  },
});
