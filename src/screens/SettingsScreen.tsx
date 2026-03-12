/**
 * UI页面模块 - 设置页（独立页面，从首页进入）
 * 负责人：研发C
 * 
 * 职责：初始职级/公司设置
 * 调用接口：userConfig.getUserConfig/setUserConfig
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  getUserConfig,
  setUserConfig,
  JOB_LEVELS,
  COMPANY_TYPES,
} from '../modules/user-config';
import { setAIConfig, getAIConfig } from '../modules/ai-service';
import { setWhisperConfig } from '../modules/voice';
import { JobLevel, CompanyType } from '../types';
import AsyncStorage from '@react-native-async-storage/async-storage';

const AI_CONFIG_KEY = '@biaoda_ai_config';

// AI服务预设
const AI_PRESETS = [
  { label: '硅基流动(免费)', baseURL: 'https://api.siliconflow.cn/v1', model: 'Qwen/Qwen2.5-7B-Instruct' },
  { label: 'DeepSeek', baseURL: 'https://api.deepseek.com/v1', model: 'deepseek-chat' },
  { label: 'OpenAI', baseURL: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
  { label: '自定义', baseURL: '', model: '' },
];

export default function SettingsScreen() {
  const navigation = useNavigation();
  const [nickname, setNickname] = useState('');
  const [selectedLevel, setSelectedLevel] = useState<JobLevel>('P6');
  const [selectedCompany, setSelectedCompany] = useState<CompanyType>('internet');

  // AI 配置状态
  const [aiApiKey, setAiApiKey] = useState('');
  const [aiBaseURL, setAiBaseURL] = useState('https://api.siliconflow.cn/v1');
  const [aiModel, setAiModel] = useState('Qwen/Qwen2.5-7B-Instruct');
  const [selectedPreset, setSelectedPreset] = useState(0);

  useEffect(() => {
    (async () => {
      const config = await getUserConfig();
      setNickname(config.nickname);
      setSelectedLevel(config.jobLevel);
      setSelectedCompany(config.companyType);

      // 加载 AI 配置
      try {
        const savedAI = await AsyncStorage.getItem(AI_CONFIG_KEY);
        if (savedAI) {
          const parsed = JSON.parse(savedAI);
          setAiApiKey(parsed.apiKey || '');
          setAiBaseURL(parsed.baseURL || 'https://api.siliconflow.cn/v1');
          setAiModel(parsed.model || 'Qwen/Qwen2.5-7B-Instruct');
          // 找到匹配的预设
          const idx = AI_PRESETS.findIndex(p => p.baseURL === parsed.baseURL);
          setSelectedPreset(idx >= 0 ? idx : 3);
        }
      } catch {}
    })();
  }, []);

  const handleSelectPreset = (index: number) => {
    setSelectedPreset(index);
    if (index < 3) {
      setAiBaseURL(AI_PRESETS[index].baseURL);
      setAiModel(AI_PRESETS[index].model);
    }
  };

  const handleSave = async () => {
    await setUserConfig({
      nickname,
      jobLevel: selectedLevel,
      companyType: selectedCompany,
    });

    // 保存 AI 配置
    const aiConfig = { apiKey: aiApiKey, baseURL: aiBaseURL, model: aiModel };
    await AsyncStorage.setItem(AI_CONFIG_KEY, JSON.stringify(aiConfig));
    setAIConfig(aiConfig);

    // 同步 Whisper 语音识别配置（复用同一个 API Key 和 baseURL）
    if (aiApiKey) {
      setWhisperConfig({
        baseURL: aiBaseURL,
        apiKey: aiApiKey,
        model: 'FunAudioLLM/SenseVoiceSmall',
      });
    }

    Alert.alert(
      '保存成功',
      aiApiKey
        ? '设置已更新，AI评分 + 语音识别已启用'
        : '设置已更新，使用本地智能评分和模拟语音',
      [{ text: '好的', onPress: () => navigation.goBack() }],
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backBtn}>← 返回</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>设置</Text>
        <TouchableOpacity onPress={handleSave}>
          <Text style={styles.saveBtn}>保存</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
        {/* 昵称 */}
        <Text style={styles.sectionTitle}>昵称</Text>
        <TextInput
          style={styles.input}
          value={nickname}
          onChangeText={setNickname}
          placeholder="输入你的昵称"
          placeholderTextColor="#CCCCCC"
          maxLength={20}
        />

        {/* 职级 */}
        <Text style={styles.sectionTitle}>选择职级</Text>
        <View style={styles.optionsGrid}>
          {JOB_LEVELS.map((item) => (
            <TouchableOpacity
              key={item.value}
              style={[
                styles.optionCard,
                selectedLevel === item.value && styles.optionCardActive,
              ]}
              onPress={() => setSelectedLevel(item.value)}
            >
              <Text
                style={[
                  styles.optionLabel,
                  selectedLevel === item.value && styles.optionLabelActive,
                ]}
              >
                {item.label}
              </Text>
              <Text
                style={[
                  styles.optionDesc,
                  selectedLevel === item.value && styles.optionDescActive,
                ]}
              >
                {item.description}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* 公司类型 */}
        <Text style={styles.sectionTitle}>公司类型</Text>
        <View style={styles.companyGrid}>
          {COMPANY_TYPES.map((item) => (
            <TouchableOpacity
              key={item.value}
              style={[
                styles.companyChip,
                selectedCompany === item.value && styles.companyChipActive,
              ]}
              onPress={() => setSelectedCompany(item.value)}
            >
              <Text
                style={[
                  styles.companyChipText,
                  selectedCompany === item.value && styles.companyChipTextActive,
                ]}
              >
                {item.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* AI 服务配置 */}
        <View style={styles.aiSection}>
          <Text style={styles.sectionTitle}>AI 评分服务</Text>
          <Text style={styles.aiHint}>
            配置 API Key 后启用 AI 大模型评分，未配置则使用本地智能评分{'\n'}
            推荐硅基流动（注册送2000万tokens免费）：https://cloud.siliconflow.cn
          </Text>

          {/* 服务商选择 */}
          <View style={styles.companyGrid}>
            {AI_PRESETS.map((preset, index) => (
              <TouchableOpacity
                key={preset.label}
                style={[
                  styles.companyChip,
                  selectedPreset === index && styles.companyChipActive,
                ]}
                onPress={() => handleSelectPreset(index)}
              >
                <Text
                  style={[
                    styles.companyChipText,
                    selectedPreset === index && styles.companyChipTextActive,
                  ]}
                >
                  {preset.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* API Key */}
          <Text style={styles.fieldLabel}>API Key</Text>
          <TextInput
            style={styles.input}
            value={aiApiKey}
            onChangeText={setAiApiKey}
            placeholder="输入 API Key（选填）"
            placeholderTextColor="#CCCCCC"
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
          />

          {/* 自定义URL和模型（仅"自定义"时展开） */}
          {selectedPreset === 3 && (
            <>
              <Text style={styles.fieldLabel}>API 地址</Text>
              <TextInput
                style={styles.input}
                value={aiBaseURL}
                onChangeText={setAiBaseURL}
                placeholder="https://api.example.com/v1"
                placeholderTextColor="#CCCCCC"
                autoCapitalize="none"
                autoCorrect={false}
              />
              <Text style={styles.fieldLabel}>模型名称</Text>
              <TextInput
                style={styles.input}
                value={aiModel}
                onChangeText={setAiModel}
                placeholder="model-name"
                placeholderTextColor="#CCCCCC"
                autoCapitalize="none"
                autoCorrect={false}
              />
            </>
          )}

          {/* 状态指示 */}
          <View style={styles.aiStatus}>
            <View style={[styles.statusDot, { backgroundColor: aiApiKey ? '#51CF66' : '#FFD43B' }]} />
            <Text style={styles.statusText}>
              {aiApiKey ? `已配置 ${AI_PRESETS[selectedPreset]?.label || '自定义'} AI 评分` : '本地智能评分模式'}
            </Text>
          </View>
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
  saveBtn: {
    fontSize: 16,
    color: '#2196F3',
    fontWeight: '600',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 12,
    marginTop: 16,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#333333',
  },
  optionsGrid: {
    gap: 8,
  },
  optionCard: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  optionCardActive: {
    borderColor: '#2196F3',
    backgroundColor: '#E3F2FD',
  },
  optionLabel: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333333',
    marginBottom: 4,
  },
  optionLabelActive: {
    color: '#2196F3',
  },
  optionDesc: {
    fontSize: 13,
    color: '#999999',
  },
  optionDescActive: {
    color: '#64B5F6',
  },
  companyGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  companyChip: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  companyChipActive: {
    borderColor: '#2196F3',
    backgroundColor: '#E3F2FD',
  },
  companyChipText: {
    fontSize: 14,
    color: '#666666',
  },
  companyChipTextActive: {
    color: '#2196F3',
    fontWeight: '600',
  },
  aiSection: {
    marginTop: 24,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#EEEEEE',
  },
  aiHint: {
    fontSize: 13,
    color: '#999999',
    marginBottom: 12,
    lineHeight: 18,
  },
  fieldLabel: {
    fontSize: 13,
    color: '#666666',
    marginTop: 12,
    marginBottom: 6,
    fontWeight: '500',
  },
  aiStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    paddingVertical: 10,
    paddingHorizontal: 14,
    backgroundColor: '#F8F9FA',
    borderRadius: 10,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  statusText: {
    fontSize: 13,
    color: '#666666',
  },
});
