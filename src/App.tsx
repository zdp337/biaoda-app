/**
 * App主入口 - 导航配置
 * 负责人：研发PM（公共文件，修改需PM审批）
 */

import React, { useEffect } from 'react';
import { Text } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { RootStackParamList, MainTabParamList } from './types';
import { setAIConfig } from './modules/ai-service';
import { setWhisperConfig } from './modules/voice';

import HomeScreen from './screens/HomeScreen';
import PracticeScreen from './screens/PracticeScreen';
import ReviewScreen from './screens/ReviewScreen';
import HistoryScreen from './screens/HistoryScreen';
import ProfileScreen from './screens/ProfileScreen';
import SettingsScreen from './screens/SettingsScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

const TabIcon = ({ icon, color }: { icon: string; color: string }) => (
  <Text style={{ fontSize: 22, color }}>{icon}</Text>
);

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#4A90D9',
        tabBarInactiveTintColor: '#AAAAAA',
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopColor: '#F0F0F0',
          borderTopWidth: 0.5,
          paddingBottom: 8,
          paddingTop: 6,
          height: 60,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.05,
          shadowRadius: 8,
          elevation: 10,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          marginTop: 2,
        },
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          tabBarLabel: '首页',
          tabBarIcon: ({ color }) => <TabIcon icon="🏠" color={color} />,
        }}
      />
      <Tab.Screen
        name="History"
        component={HistoryScreen}
        options={{
          tabBarLabel: '历史',
          tabBarIcon: ({ color }) => <TabIcon icon="📋" color={color} />,
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          tabBarLabel: '我的',
          tabBarIcon: ({ color }) => <TabIcon icon="👤" color={color} />,
        }}
      />
    </Tab.Navigator>
  );
}

export default function App() {
  // 启动时加载已保存的 AI 配置
  useEffect(() => {
    (async () => {
      try {
        const saved = await AsyncStorage.getItem('@biaoda_ai_config');
        if (saved) {
          const parsed = JSON.parse(saved);
          setAIConfig({
            apiKey: parsed.apiKey || '',
            baseURL: parsed.baseURL || 'https://api.siliconflow.cn/v1',
            model: parsed.model || 'Qwen/Qwen2.5-7B-Instruct',
          });
          // 同步 Whisper 语音识别配置
          if (parsed.apiKey) {
            setWhisperConfig({
              baseURL: parsed.baseURL || 'https://api.siliconflow.cn/v1',
              apiKey: parsed.apiKey,
              model: 'FunAudioLLM/SenseVoiceSmall',
            });
          }
        }
      } catch (e) {
        console.warn('[App] 加载AI配置失败:', e);
      }
    })();
  }, []);

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="Main" component={MainTabs} />
        <Stack.Screen name="Practice" component={PracticeScreen} />
        <Stack.Screen name="Review" component={ReviewScreen} />
        <Stack.Screen name="Settings" component={SettingsScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
