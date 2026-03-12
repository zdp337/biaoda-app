/**
 * UI页面模块 - 复盘页
 * 负责人：研发C
 * 
 * 职责：展示单次练习详细结果
 * 调用接口：storage.getRecordById()
 * 不允许修改：语音、场景模块核心代码
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { RootStackParamList, PracticeRecord } from '../types';
import { getRecordById } from '../modules/storage';
import { getScenarioConfig } from '../modules/scenario';

type ReviewRouteProp = RouteProp<RootStackParamList, 'Review'>;

export default function ReviewScreen() {
  const navigation = useNavigation();
  const route = useRoute<ReviewRouteProp>();
  const { recordId } = route.params;

  const [record, setRecord] = useState<PracticeRecord | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const data = await getRecordById(recordId);
      setRecord(data);
      setLoading(false);
    })();
  }, [recordId]);

  if (loading) {
    return (
      <View style={styles.centered}>
        <Text style={styles.loadingText}>加载中...</Text>
      </View>
    );
  }

  if (!record) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>记录不存在</Text>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.linkText}>返回</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const scenarioConfig = getScenarioConfig(record.scenario);
  const formattedDate = new Date(record.createdAt).toLocaleString('zh-CN');
  const durationMin = Math.round(record.duration / 60000);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backBtn}>← 返回</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>练习复盘</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
        {/* 基本信息 */}
        <View style={styles.infoCard}>
          <Text style={styles.scenarioTitle}>{scenarioConfig.title}</Text>
          <Text style={styles.infoText}>
            职级：{record.jobLevel} | 时长：{durationMin}分钟 | {formattedDate}
          </Text>
        </View>

        {/* 综合得分 */}
        <View style={styles.scoreCard}>
          <Text style={styles.totalScore}>{record.feedback.overallScore}</Text>
          <Text style={styles.totalScoreLabel}>综合得分</Text>
        </View>

        {/* 维度详情 */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>各维度评分</Text>
          {record.feedback.dimensions.map((dim, index) => (
            <View key={index} style={styles.dimensionItem}>
              <View style={styles.dimensionHeader}>
                <Text style={styles.dimensionName}>{dim.name}</Text>
                <Text
                  style={[
                    styles.dimensionScore,
                    {
                      color:
                        dim.score >= 80
                          ? '#4CAF50'
                          : dim.score >= 60
                          ? '#FF9800'
                          : '#F44336',
                    },
                  ]}
                >
                  {dim.score}分
                </Text>
              </View>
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
              <Text style={styles.dimensionFeedback}>{dim.feedback}</Text>
            </View>
          ))}
        </View>

        {/* 总结 */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>总结</Text>
          <Text style={styles.cardText}>{record.feedback.summary}</Text>
        </View>

        {/* 改进建议 */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>改进建议</Text>
          {record.feedback.suggestions.map((sug, i) => (
            <Text key={i} style={styles.suggestionItem}>
              {i + 1}. {sug}
            </Text>
          ))}
        </View>

        {/* 原文 */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>你的表达内容</Text>
          <Text style={styles.spokenText}>{record.spokenText}</Text>
        </View>

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7FA',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#999',
  },
  errorText: {
    fontSize: 16,
    color: '#F44336',
    marginBottom: 12,
  },
  linkText: {
    fontSize: 16,
    color: '#2196F3',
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
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1A1A1A',
  },
  headerSpacer: {
    width: 50,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 16,
  },
  infoCard: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 16,
    marginBottom: 12,
    alignItems: 'center',
  },
  scenarioTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 13,
    color: '#999999',
  },
  scoreCard: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 32,
    borderRadius: 16,
    marginBottom: 16,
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
  card: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 16,
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 14,
  },
  cardText: {
    fontSize: 14,
    color: '#666666',
    lineHeight: 22,
  },
  dimensionItem: {
    marginBottom: 16,
  },
  dimensionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  dimensionName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333333',
  },
  dimensionScore: {
    fontSize: 14,
    fontWeight: '600',
  },
  scoreBar: {
    height: 6,
    backgroundColor: '#F0F0F0',
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 6,
  },
  scoreBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  dimensionFeedback: {
    fontSize: 13,
    color: '#999999',
    lineHeight: 20,
  },
  suggestionItem: {
    fontSize: 14,
    color: '#666666',
    lineHeight: 22,
    marginBottom: 6,
  },
  spokenText: {
    fontSize: 14,
    color: '#666666',
    lineHeight: 24,
    fontStyle: 'italic',
  },
  bottomSpacer: {
    height: 32,
  },
});
