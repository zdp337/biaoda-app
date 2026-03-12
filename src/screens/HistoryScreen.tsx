/**
 * UI页面模块 - 练习历史
 * 负责人：研发C
 * 
 * 职责：展示练习记录列表
 * 调用接口：storage.getRecords()
 */

import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList, PracticeRecord } from '../types';
import { getRecords } from '../modules/storage';
import { getScenarioConfig } from '../modules/scenario';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function HistoryScreen() {
  const navigation = useNavigation<NavigationProp>();
  const [records, setRecords] = useState<PracticeRecord[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadRecords = useCallback(async () => {
    const data = await getRecords({ limit: 50 });
    setRecords(data);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadRecords();
    }, [loadRecords]),
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadRecords();
    setRefreshing(false);
  }, [loadRecords]);

  const renderItem = ({ item }: { item: PracticeRecord }) => {
    const scenarioConfig = getScenarioConfig(item.scenario);
    const date = new Date(item.createdAt);
    const dateStr = `${date.getMonth() + 1}/${date.getDate()} ${date.getHours()}:${date.getMinutes().toString().padStart(2, '0')}`;
    const durationMin = Math.round(item.duration / 60000);

    return (
      <TouchableOpacity
        style={styles.recordCard}
        onPress={() => navigation.navigate('Review', { recordId: item.id })}
        activeOpacity={0.7}
      >
        <View style={styles.recordHeader}>
          <Text style={styles.recordTitle}>{scenarioConfig.title}</Text>
          <Text
            style={[
              styles.recordScore,
              {
                color:
                  item.feedback.overallScore >= 80
                    ? '#4CAF50'
                    : item.feedback.overallScore >= 60
                    ? '#FF9800'
                    : '#F44336',
              },
            ]}
          >
            {item.feedback.overallScore}分
          </Text>
        </View>
        <Text style={styles.recordSummary} numberOfLines={2}>
          {item.feedback.summary}
        </Text>
        <View style={styles.recordFooter}>
          <Text style={styles.recordMeta}>
            {item.jobLevel} · {durationMin}分钟
          </Text>
          <Text style={styles.recordDate}>{dateStr}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>练习历史</Text>
      </View>

      {records.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>还没有练习记录</Text>
          <Text style={styles.emptySubText}>去首页开始你的第一次练习吧！</Text>
        </View>
      ) : (
        <FlatList
          data={records}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        />
      )}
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
  list: {
    padding: 16,
    paddingBottom: 32,
  },
  recordCard: {
    backgroundColor: '#FFFFFF',
    padding: 18,
    borderRadius: 14,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  recordHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  recordTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1A1A1A',
  },
  recordScore: {
    fontSize: 18,
    fontWeight: '700',
  },
  recordSummary: {
    fontSize: 13,
    color: '#999999',
    lineHeight: 20,
    marginBottom: 10,
  },
  recordFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  recordMeta: {
    fontSize: 12,
    color: '#BBBBBB',
  },
  recordDate: {
    fontSize: 12,
    color: '#BBBBBB',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 18,
    color: '#999999',
    marginBottom: 8,
  },
  emptySubText: {
    fontSize: 14,
    color: '#CCCCCC',
  },
});
