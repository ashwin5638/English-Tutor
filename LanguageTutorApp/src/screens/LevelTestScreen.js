import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import BigSpeakButton from '../components/BigSpeakButton';
import LanguageSelector from '../components/LanguageSelector';
import { LANGUAGES, LEVEL_TEST_PROMPTS } from '../config/prompts';
import { startListening, stopListening } from '../services/audioStream';
import { sendTutorTurn } from '../services/llmClient';
import { speakSentence } from '../services/ttsService';

function derivePlanFromScore(completedCount, usedEnglishCount) {
  if (usedEnglishCount >= 2 && completedCount >= 2) {
    return {
      level: 'Conversational',
      dailyGoal: '10 mins daily roleplay + polite expressions',
    };
  }
  if (completedCount >= 1) {
    return {
      level: 'Elementary',
      dailyGoal: '5 short sentences daily (tenses & everyday requests)',
    };
  }
  return {
    level: 'Beginner',
    dailyGoal: '3 "Repeat After Me" phrases daily at a calm pace',
  };
}

/**
 * Friendly initial level check to personalize the learner's daily plan.
 */
export default function LevelTestScreen({
  selectedLanguage,
  onSelectLanguage,
  aiConfig,
  onComplete,
  onSkip,
}) {
  const [stepIndex, setStepIndex] = useState(0);
  const [typedAnswer, setTypedAnswer] = useState('');
  const [feedback, setFeedback] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [chunkCount, setChunkCount] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [englishCount, setEnglishCount] = useState(0);

  const currentQuestion = LEVEL_TEST_PROMPTS[stepIndex];
  const promptText =
    currentQuestion.promptByLang[selectedLanguage] ||
    currentQuestion.promptByLang.telugu;
  const langInfo = LANGUAGES[selectedLanguage] || LANGUAGES.telugu;

  const advanceOrFinish = (nextAnswered, nextEnglish) => {
    if (stepIndex + 1 < LEVEL_TEST_PROMPTS.length) {
      setStepIndex(stepIndex + 1);
      setTypedAnswer('');
      return;
    }
    onComplete(derivePlanFromScore(nextAnswered, nextEnglish));
  };

  const submitAnswer = async ({ audioChunks = [], text = '' }) => {
    setIsBusy(true);
    try {
      const reply = await sendTutorTurn({
        ...aiConfig,
        languageKey: selectedLanguage,
        mode: 'level_test',
        level: 'Assessment',
        userText: text,
        audioChunks,
        turnIndex: stepIndex,
      });

      const nextAnswered = answeredCount + 1;
      const looksEnglish = /[a-zA-Z]{3,}/.test(text) || audioChunks.length > 0;
      const nextEnglish = englishCount + (looksEnglish ? 1 : 0);

      setAnsweredCount(nextAnswered);
      setEnglishCount(nextEnglish);
      setFeedback(reply.nativeExplanation || reply.spokenReply);
      speakSentence(reply.spokenReply);
      advanceOrFinish(nextAnswered, nextEnglish);
    } catch (err) {
      setFeedback(err.message || 'Could not reach the tutor right now.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleSpeakPress = async () => {
    if (isListening) {
      setIsListening(false);
      const chunks = await stopListening();
      if (chunks.length > 0) {
        await submitAnswer({ audioChunks: chunks });
      }
      return;
    }

    try {
      setChunkCount(0);
      await startListening((_, count) => setChunkCount(count));
      setIsListening(true);
    } catch (err) {
      setFeedback(err.message || 'Microphone is not available.');
    }
  };

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled">
      <Text style={styles.kicker}>Quick Warm-Up ({stepIndex + 1}/{LEVEL_TEST_PROMPTS.length})</Text>
      <Text style={styles.heading}>Let us find your comfort level</Text>
      <Text style={styles.subtext}>
        No pressure or tests to fail. Speak in {langInfo.englishName} or English.
      </Text>

      <View style={styles.selectorWrap}>
        <LanguageSelector
          selectedLanguage={selectedLanguage}
          onSelect={onSelectLanguage}
        />
      </View>

      <View style={styles.card}>
        <Text style={styles.cardLabel}>Question {stepIndex + 1}</Text>
        <Text style={styles.promptText}>{promptText}</Text>
        <Text style={styles.targetHint}>
          Example English phrase: "{currentQuestion.targetEnglish}"
        </Text>

        <TouchableOpacity
          style={styles.listenBtn}
          onPress={() => speakSentence(promptText)}>
          <Text style={styles.listenBtnText}>Hear Question Aloud</Text>
        </TouchableOpacity>
      </View>

      {feedback ? (
        <View style={styles.feedbackBox}>
          <Text style={styles.feedbackText}>{feedback}</Text>
        </View>
      ) : null}

      <BigSpeakButton
        isListening={isListening}
        isBusy={isBusy}
        chunkCount={chunkCount}
        onPress={handleSpeakPress}
      />

      <View style={styles.typeRow}>
        <TextInput
          style={styles.input}
          value={typedAnswer}
          onChangeText={setTypedAnswer}
          placeholder="Or type a short reply here..."
          placeholderTextColor="#7A8681"
        />
        <TouchableOpacity
          style={[styles.sendBtn, !typedAnswer.trim() && styles.sendBtnDisabled]}
          disabled={!typedAnswer.trim() || isBusy}
          onPress={() => submitAnswer({ text: typedAnswer })}>
          <Text style={styles.sendBtnText}>Next</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.skipBtn} onPress={onSkip}>
        <Text style={styles.skipBtnText}>Skip to Daily Practice</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#FBF8F2',
    padding: 20,
    paddingBottom: 32,
  },
  kicker: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E5B4C',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  heading: {
    fontSize: 26,
    fontWeight: '800',
    color: '#1D2723',
    marginTop: 4,
  },
  subtext: {
    fontSize: 15,
    color: '#56635E',
    marginTop: 6,
    lineHeight: 22,
  },
  selectorWrap: {
    marginTop: 16,
    marginBottom: 16,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: '#E5DFD2',
    marginBottom: 16,
  },
  cardLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#B84A27',
    marginBottom: 8,
  },
  promptText: {
    fontSize: 19,
    lineHeight: 28,
    color: '#1D2723',
    fontWeight: '600',
  },
  targetHint: {
    fontSize: 14,
    color: '#4B5B55',
    marginTop: 12,
    fontStyle: 'italic',
  },
  listenBtn: {
    marginTop: 14,
    alignSelf: 'flex-start',
    backgroundColor: '#E6F2EE',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 12,
  },
  listenBtnText: {
    color: '#1E5B4C',
    fontWeight: '700',
    fontSize: 14,
  },
  feedbackBox: {
    backgroundColor: '#EEF6F3',
    borderRadius: 14,
    padding: 12,
    marginBottom: 14,
  },
  feedbackText: {
    color: '#1E463B',
    fontSize: 14,
    lineHeight: 20,
  },
  typeRow: {
    flexDirection: 'row',
    marginTop: 14,
    gap: 8,
  },
  input: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D8D1C3',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    color: '#1D2723',
  },
  sendBtn: {
    backgroundColor: '#1E5B4C',
    borderRadius: 14,
    paddingHorizontal: 18,
    justifyContent: 'center',
  },
  sendBtnDisabled: {
    backgroundColor: '#B5C2BD',
  },
  sendBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
  skipBtn: {
    marginTop: 18,
    alignItems: 'center',
    paddingVertical: 10,
  },
  skipBtnText: {
    color: '#5B6762',
    fontSize: 15,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
});
