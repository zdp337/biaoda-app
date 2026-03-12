/**
 * UI页面模块 - 个人中心 / 设置页
 * 负责人：研发C
 * 
 * 职责：用户信息管理、设置
 * 调用接口：userConfig.getUserConfig/setUserConfig, storage.getStats/clearAllRecords
 */

import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import {
  getUserConfig,
  setUserConfig,
  JOB_LEVELS,
  COMPANY_TYPES,
  getJobLevelLabel,
  getCompanyTypeLabel,
} from '../modules/user-config';
import { getStats, clearAllRecords } from '../modules/storage';
import { UserConfig, PracticeStats, JobLevel, CompanyType } from '../types';

export default function ProfileScreen() {
  const [config, setConfig] = useState<UserConfig | null>(null);
  const [stats, setStats] = useState<PracticeStats | null>(null);
  const [showLevelPicker, setShowLevelPicker] = useState(false);
  const [showCompanyPicker, setShowCompanyPicker] = useState(false);

  const loadData = useCallback(async () => {
    const [userConfig, practiceStats] = await Promise.all([
      getUserConfig(),
      getStats(),
    ]);
    setConfig(userConfig);
    setStats(practiceStats);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData]),
  );

  const handleLevelChange = async (level: JobLevel) => {
    const updated = await setUserConfig({ jobLevel: level });
    setConfig(updated);
    setShowLevelPicker(false);
  };

  const handleCompanyChange = async (type: CompanyType) => {
    const updated = await setUserConfig({ companyType: type });
    setConfig(updated);
    setShowCompanyPicker(false);
  };

  const handleClearRecords = () => {
    Alert.alert(
      '确认清除',
      '确定要清除所有练习记录吗？此操作不可恢复。',
      [
        { text: '取消', style: 'cancel' },
        {
          text: '清除',
          style: 'destructive',
          onPress: async () => {
            await clearAllRecords();
            await loadData();
            Alert.alert('已清除', '所有练习记录已清除');
          },
        },
      ],
    );
  };

  const totalMinutes = stats ? Math.round(stats.totalDuration / 60000) : 0;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>个人中心</Text>
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
        {/* 统计卡片 */}
        <View style={styles.statsCard}>
          <View style={styles.statRow}>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{stats?.totalCount || 0}</Text>
              <Text style={styles.statLabel}>练习次数</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{totalMinutes}</Text>
              <Text style={styles.statLabel}>累计分钟</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{stats?.averageScore || '--'}</Text>
              <Text style={styles.statLabel}>平均分</Text>
            </View>
          </View>
        </View>

        {/* 设置项 */}
        <Text style={styles.sectionTitle}>设置</Text>

        {/* 职级选择 */}
        <TouchableOpacity
          style={styles.settingItem}
          onPress={() => setShowLevelPicker(!showLevelPicker)}
        >
          <Text style={styles.settingLabel}>当前职级</Text>
          <Text style={styles.settingValue}>
            {config ? config.jobLevel : '未设置'} ▼
          </Text>
        </TouchableOpacity>

        {showLevelPicker && (
          <View style={styles.pickerContainer}>
            {JOB_LEVELS.map((item) => (
              <TouchableOpacity
                key={item.value}
                style={[
                  styles.pickerItem,
                  config?.jobLevel === item.value && styles.pickerItemActive,
                ]}
                onPress={() => handleLevelChange(item.value)}
              >
                <Text
                  style={[
                    styles.pickerText,
                    config?.jobLevel === item.value && styles.pickerTextActive,
                  ]}
                >
                  {item.label} - {item.description}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* 公司类型 */}
        <TouchableOpacity
          style={styles.settingItem}
          onPress={() => setShowCompanyPicker(!showCompanyPicker)}
        >
          <Text style={styles.settingLabel}>公司类型</Text>
          <Text style={styles.settingValue}>
            {config ? getCompanyTypeLabel(config.companyType) : '未设置'} ▼
          </Text>
        </TouchableOpacity>

        {showCompanyPicker && (
          <View style={styles.pickerContainer}>
            {COMPANY_TYPES.map((item) => (
              <TouchableOpacity
                key={item.value}
                style={[
                  styles.pickerItem,
                  config?.companyType === item.value && styles.pickerItemActive,
                ]}
                onPress={() => handleCompanyChange(item.value)}
              >
                <Text
                  style={[
                    styles.pickerText,
                    config?.companyType === item.value && styles.pickerTextActive,
                  ]}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* 维度得分统计 */}
        {stats && Object.keys(stats.scoreByDimension).length > 0 && (
          <>
            <Text style={styles.sectionTitle}>各维度平均分</Text>
            <View style={styles.dimensionCard}>
              {Object.entries(stats.scoreByDimension).map(([name, score]) => (
                <View key={name} style={styles.dimensionRow}>
                  <Text style={styles.dimensionName}>{name}</Text>
                  <View style={styles.scoreBar}>
                    <View
                      style={[
                        styles.scoreBarFill,
                        {
                          width: `${score}%`,
                          backgroundColor:
                            score >= 80
                              ? '#4CAF50'
                              : score >= 60
                              ? '#FF9800'
                              : '#F44336',
                        },
                      ]}
                    />
                  </View>
                  <Text style={styles.dimensionScore}>{score}</Text>
                </View>
              ))}
            </View>
          </>
        )}

        {/* 危险操作 */}
        <Text style={styles.sectionTitle}>数据管理</Text>
        <TouchableOpacity
          style={styles.dangerItem}
          onPress={handleClearRecords}
        >
          <Text style={styles.dangerText}>清除所有练习记录</Text>
        </TouchableOpacity>

        {/* 关于 */}
        <View style={styles.aboutSection}>
          <Text style={styles.aboutText}>表达力 v1.0.0</Text>
          <Text style={styles.aboutSubText}>
            帮助职场人提升工作汇报表达能力
          </Text>
        </View>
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
    paddingHorizontal: 16,
    paddingTop: 50,
    paddingBottom: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1A1A1A',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  statsCard: {
    backgroundColor: '#FFFFFF',
    padding: 24,
    borderRadius: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 28,
    fontWeight: '700',
    color: '#2196F3',
  },
  statLabel: {
    fontSize: 12,
    color: '#999999',
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 10,
    marginTop: 8,
  },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
  },
  settingLabel: {
    fontSize: 15,
    color: '#333333',
  },
  settingValue: {
    fontSize: 15,
    color: '#2196F3',
    fontWeight: '500',
  },
  pickerContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    marginBottom: 8,
    overflow: 'hidden',
  },
  pickerItem: {
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
  },
  pickerItemActive: {
    backgroundColor: '#E3F2FD',
  },
  pickerText: {
    fontSize: 14,
    color: '#333333',
  },
  pickerTextActive: {
    color: '#2196F3',
    fontWeight: '600',
  },
  dimensionCard: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  dimensionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  dimensionName: {
    width: 90,
    fontSize: 13,
    color: '#333',
  },
  scoreBar: {
    flex: 1,
    height: 6,
    backgroundColor: '#F0F0F0',
    borderRadius: 3,
    overflow: 'hidden',
    marginHorizontal: 10,
  },
  scoreBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  dimensionScore: {
    width: 28,
    fontSize: 13,
    fontWeight: '600',
    color: '#333',
    textAlign: 'right',
  },
  dangerItem: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
  },
  dangerText: {
    fontSize: 15,
    color: '#F44336',
    textAlign: 'center',
  },
  aboutSection: {
    alignItems: 'center',
    marginTop: 32,
  },
  aboutText: {
    fontSize: 14,
    color: '#CCCCCC',
  },
  aboutSubText: {
    fontSize: 12,
    color: '#DDDDDD',
    marginTop: 4,
  },
});
