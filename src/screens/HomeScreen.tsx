/**
 * UI页面模块 - 首页
 * 负责人：研发C
 * 
 * 职责：场景选择、快速开始练习
 * 调用接口：scenario.getAllScenarios(), userConfig.getUserConfig()
 * 不允许修改：语音、场景模块核心代码
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  RefreshControl,
  SafeAreaView,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList, ScenarioType, UserConfig, ScenarioConfig } from '../types';
import { getAllScenarios, getScenarioConfig } from '../modules/scenario';
import { getUserConfig, getJobLevelLabel } from '../modules/user-config';
import { getStats } from '../modules/storage';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const DIFFICULTY_COLORS = {
  easy: '#4CAF50',
  medium: '#FF9800',
  hard: '#F44336',
};

const DIFFICULTY_LABELS = {
  easy: '简单',
  medium: '中等',
  hard: '困难',
};

const SCENARIO_ICONS: Record<string, string> = {
  work_report: '📊',
  project_review: '🔍',
  team_meeting: '👥',
  promotion_defense: '🏆',
};

export default function HomeScreen() {
  const navigation = useNavigation<NavigationProp>();
  const [scenarios, setScenarios] = useState<ScenarioConfig[]>([]);
  const [userConfig, setUserConfig] = useState<UserConfig | null>(null);
  const [totalCount, setTotalCount] = useState(0);
  const [averageScore, setAverageScore] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [config, stats, allScenarios] = await Promise.all([
        getUserConfig(),
        getStats(),
        Promise.resolve(getAllScenarios()),
      ]);
      setUserConfig(config);
      setTotalCount(stats.totalCount);
      setAverageScore(stats.averageScore);
      setScenarios(allScenarios);
    } catch (error) {
      console.error('[首页] 加载数据失败:', error);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData]),
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }, [loadData]);

  const handleStartPractice = (scenario: ScenarioType) => {
    navigation.navigate('Practice', { scenario });
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F8FAFE" />

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#4A90D9" />
        }
      >
        {/* 顶部标题 */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>
              你好{userConfig?.nickname ? `，${userConfig.nickname}` : ''}！
            </Text>
            <Text style={styles.subtitle}>今天也来练习表达力吧</Text>
          </View>
          <TouchableOpacity
            style={styles.settingsBtn}
            onPress={() => navigation.navigate('Settings')}
          >
            <Text style={styles.settingsBtnText}>⚙️</Text>
          </TouchableOpacity>
        </View>

        {/* 用户信息卡片 */}
        <View style={styles.userCard}>
          <View style={styles.userCardInner}>
            <View style={styles.avatarContainer}>
              <Text style={styles.avatarText}>
                {userConfig?.nickname ? userConfig.nickname[0] : '你'}
              </Text>
            </View>
            <View style={styles.userMeta}>
              <Text style={styles.userName}>
                {userConfig?.nickname || '新用户'}
              </Text>
              <View style={styles.levelTag}>
                <Text style={styles.levelTagText}>
                  {userConfig ? getJobLevelLabel(userConfig.jobLevel) : '未设置职级'}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* 统计概览 */}
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{totalCount}</Text>
            <Text style={styles.statLabel}>练习次数</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={[styles.statNumber, { color: '#FF6B6B' }]}>
              {averageScore > 0 ? averageScore : '--'}
            </Text>
            <Text style={styles.statLabel}>平均得分</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={[styles.statNumber, { color: '#51CF66' }]}>
              {totalCount > 0 ? Math.round(totalCount * 3.5) : 0}
            </Text>
            <Text style={styles.statLabel}>练习分钟</Text>
          </View>
        </View>

        {/* 场景列表 */}
        <Text style={styles.sectionTitle}>选择练习场景</Text>

        {scenarios.map((scenario, index) => (
          <TouchableOpacity
            key={scenario.type}
            style={[styles.scenarioCard, { borderLeftColor: index % 2 === 0 ? '#4A90D9' : '#FF6B6B' }]}
            onPress={() => handleStartPractice(scenario.type)}
            activeOpacity={0.7}
          >
            <View style={styles.scenarioHeader}>
              <View style={styles.scenarioTitleRow}>
                <Text style={styles.scenarioIcon}>
                  {SCENARIO_ICONS[scenario.type] || '📌'}
                </Text>
                <Text style={styles.scenarioTitle}>{scenario.title}</Text>
              </View>
              <View
                style={[
                  styles.difficultyBadge,
                  { backgroundColor: DIFFICULTY_COLORS[scenario.difficulty] + '20' },
                ]}
              >
                <Text style={[styles.difficultyText, { color: DIFFICULTY_COLORS[scenario.difficulty] }]}>
                  {DIFFICULTY_LABELS[scenario.difficulty]}
                </Text>
              </View>
            </View>
            <Text style={styles.scenarioDesc}>{scenario.description}</Text>
            <View style={styles.scenarioFooter}>
              <Text style={styles.scenarioDuration}>
                ⏱ {Math.round(scenario.duration / 60)}分钟
              </Text>
              <View style={styles.startBtn}>
                <Text style={styles.startText}>开始练习</Text>
              </View>
            </View>
          </TouchableOpacity>
        ))}

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFE',
  },
  scrollView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 8,
  },
  greeting: {
    fontSize: 26,
    fontWeight: '800',
    color: '#1A1A2E',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    color: '#8E8EA0',
    marginTop: 4,
  },
  settingsBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 3,
  },
  settingsBtnText: {
    fontSize: 20,
  },
  userCard: {
    marginHorizontal: 20,
    marginTop: 12,
    backgroundColor: '#4A90D9',
    borderRadius: 20,
    padding: 20,
    shadowColor: '#4A90D9',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 8,
  },
  userCardInner: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarContainer: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(255,255,255,0.25)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  avatarText: {
    fontSize: 22,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  userMeta: {
    flex: 1,
  },
  userName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 6,
  },
  levelTag: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  levelTagText: {
    fontSize: 12,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  statsRow: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    marginTop: 16,
    padding: 20,
    borderRadius: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statDivider: {
    width: 1,
    backgroundColor: '#F0F0F5',
    marginVertical: 4,
  },
  statNumber: {
    fontSize: 28,
    fontWeight: '800',
    color: '#4A90D9',
  },
  statLabel: {
    fontSize: 12,
    color: '#AAAAAA',
    marginTop: 6,
    fontWeight: '500',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1A1A2E',
    marginHorizontal: 20,
    marginTop: 28,
    marginBottom: 14,
  },
  scenarioCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    marginBottom: 12,
    padding: 18,
    borderRadius: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#4A90D9',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  scenarioHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  scenarioTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  scenarioIcon: {
    fontSize: 22,
    marginRight: 8,
  },
  scenarioTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1A1A2E',
  },
  difficultyBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  difficultyText: {
    fontSize: 11,
    fontWeight: '700',
  },
  scenarioDesc: {
    fontSize: 14,
    color: '#8E8EA0',
    lineHeight: 20,
    marginBottom: 14,
  },
  scenarioFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  scenarioDuration: {
    fontSize: 13,
    color: '#AAAAAA',
  },
  startBtn: {
    backgroundColor: '#4A90D9',
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 14,
  },
  startText: {
    fontSize: 13,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  bottomSpacer: {
    height: 32,
  },
});
