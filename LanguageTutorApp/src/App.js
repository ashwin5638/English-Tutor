import React, { useEffect, useState } from 'react';
import { StatusBar, StyleSheet } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import HomeScreen from './screens/HomeScreen';
import LevelTestScreen from './screens/LevelTestScreen';
import { ENV } from './config/env';
import { setupTTS } from './services/ttsService';

const DEFAULT_PLAN = {
  level: 'Beginner',
  dailyGoal: '3 "Repeat After Me" phrases daily at a calm pace',
};

const DEFAULT_AI_CONFIG = {
  provider: 'auto',
  geminiApiKey: ENV.geminiApiKey,
  groqApiKey: ENV.groqApiKey,
  proxyUrl: ENV.proxyUrl,
};

export default function App() {
  const [selectedLanguage, setSelectedLanguage] = useState('telugu');
  const [hasCompletedLevelTest, setHasCompletedLevelTest] = useState(false);
  const [learningPlan, setLearningPlan] = useState(DEFAULT_PLAN);
  const [aiConfig, setAiConfig] = useState(DEFAULT_AI_CONFIG);

  useEffect(() => {
    setupTTS(selectedLanguage).catch(() => {
      // Ignore missing regional voice packs at startup; HomeScreen shows playback state.
    });
  }, [selectedLanguage]);

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" backgroundColor="#FBF8F2" />
      <SafeAreaView style={styles.safeArea}>
        {hasCompletedLevelTest ? (
          <HomeScreen
            selectedLanguage={selectedLanguage}
            onSelectLanguage={setSelectedLanguage}
            learningPlan={learningPlan}
            aiConfig={aiConfig}
            onSaveConnection={setAiConfig}
            onRetakeLevelTest={() => setHasCompletedLevelTest(false)}
          />
        ) : (
          <LevelTestScreen
            selectedLanguage={selectedLanguage}
            onSelectLanguage={setSelectedLanguage}
            aiConfig={aiConfig}
            onComplete={plan => {
              setLearningPlan(plan);
              setHasCompletedLevelTest(true);
            }}
            onSkip={() => setHasCompletedLevelTest(true)}
          />
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FBF8F2',
  },
});
