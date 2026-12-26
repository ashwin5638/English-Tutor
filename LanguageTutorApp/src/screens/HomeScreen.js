import React, { useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import BigSpeakButton from '../components/BigSpeakButton';
import LanguageSelector from '../components/LanguageSelector';
import { OFFLINE_PRACTICE_CARDS, PRACTICE_MODES } from '../config/prompts';
import { startListening, stopListening } from '../services/audioStream';
import { sendTutorTurn } from '../services/llmClient';
import { speakSentence, speakTutorTurn } from '../services/ttsService';

const PROVIDER_OPTIONS = [
  { key: 'auto', label: 'Auto (Gemini + Groq)' },
  { key: 'gemini', label: 'Gemini' },
  { key: 'groq', label: 'Groq' },
];

function getStatusBadge(aiConfig) {
  if (aiConfig.proxyUrl) {
    return 'Proxy Ready';
  }
  if (aiConfig.geminiApiKey && aiConfig.groqApiKey) {
    return aiConfig.provider === 'groq'
      ? 'Groq'
      : aiConfig.provider === 'gemini'
        ? 'Gemini'
        : 'Gemini + Groq';
  }
  if (aiConfig.geminiApiKey) {
    return 'Gemini';
  }
  if (aiConfig.groqApiKey) {
    return 'Groq';
  }
  return 'API Keys';
}

/**
 * Main voice-first conversation and practice screen.
 */
export default function HomeScreen({
  selectedLanguage,
  onSelectLanguage,
  learningPlan,
  aiConfig,
  onSaveConnection,
  onRetakeLevelTest,
}) {
  const [mode, setMode] = useState(PRACTICE_MODES.repeat.key);
  const [messages, setMessages] = useState(() => {
    const starter = OFFLINE_PRACTICE_CARDS[0];
    return [
      {
        id: 'welcome-1',
        role: 'assistant',
        nativeExplanation: starter[selectedLanguage] || starter.telugu,
        englishPhrase: starter.english,
        correction: '',
        text: `${starter[selectedLanguage] || starter.telugu} — ${starter.english}`,
      },
    ];
  });
  const [draftText, setDraftText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [chunkCount, setChunkCount] = useState(0);
  const [errorText, setErrorText] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [providerDraft, setProviderDraft] = useState(aiConfig.provider);
  const [geminiDraft, setGeminiDraft] = useState(aiConfig.geminiApiKey);
  const [groqDraft, setGroqDraft] = useState(aiConfig.groqApiKey);
  const [proxyDraft, setProxyDraft] = useState(aiConfig.proxyUrl);

  const latestTutorMessage = [...messages]
    .reverse()
    .find(msg => msg.role === 'assistant');

  const handleLanguageChange = nextLang => {
    onSelectLanguage(nextLang);
    const starter = OFFLINE_PRACTICE_CARDS[0];
    if (messages.length === 1 && messages[0].id === 'welcome-1') {
      const nativePhrase = starter[nextLang] || starter.english;
      setMessages([
        {
          id: 'welcome-1',
          role: 'assistant',
          nativeExplanation: nativePhrase,
          englishPhrase: starter.english,
          correction: '',
          text: `${nativePhrase} — ${starter.english}`,
        },
      ]);
    }
  };

  const runTutorTurn = async ({ audioChunks = [], text = '' }) => {
    setIsBusy(true);
    setErrorText('');

    const userEntry = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: text.trim() || '(Spoken voice response)',
    };
    const nextHistory = [...messages, userEntry];
    setMessages(nextHistory);

    try {
      const turn = await sendTutorTurn({
        ...aiConfig,
        languageKey: selectedLanguage,
        mode,
        level: learningPlan.level,
        userText: text,
        audioChunks,
        history: nextHistory,
        turnIndex: nextHistory.length,
      });

      const assistantEntry = {
        id: `tutor-${Date.now()}`,
        role: 'assistant',
        nativeExplanation: turn.nativeExplanation || turn.spokenReply,
        englishPhrase: turn.englishPhrase,
        correction: turn.correction,
        providerUsed: turn.providerUsed,
        text: [turn.nativeExplanation, turn.englishPhrase]
          .filter(Boolean)
          .join(' — '),
      };

      setMessages(prev => [...prev, assistantEntry]);
      await speakTutorTurn({
        nativeLanguageKey: selectedLanguage,
        nativeExplanation: turn.spokenReply || turn.nativeExplanation,
        englishPhrase: turn.englishPhrase,
      });
    } catch (err) {
      setErrorText(err.message || 'Unable to connect to the AI tutor.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleSpeakPress = async () => {
    if (isListening) {
      setIsListening(false);
      const chunks = await stopListening();
      if (chunks.length === 0) {
        setErrorText('No audio captured. Hold or speak clearly and tap again.');
        return;
      }
      await runTutorTurn({ audioChunks: chunks });
      return;
    }

    try {
      setErrorText('');
      setChunkCount(0);
      await startListening((_, count) => setChunkCount(count));
      setIsListening(true);
    } catch (err) {
      setErrorText(err.message || 'Could not start microphone.');
    }
  };

  const handleSendText = async () => {
    const clean = draftText.trim();
    if (!clean || isBusy) {
      return;
    }
    setDraftText('');
    await runTutorTurn({ text: clean });
  };

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          <View style={styles.headerTitleWrap}>
            <Text style={styles.appTitle}>My English Tutor</Text>
            <Text style={styles.planBadge}>
              {learningPlan.level} • {learningPlan.dailyGoal}
            </Text>
          </View>
          <View style={styles.headerActions}>
            <TouchableOpacity
              style={styles.smallPillBtn}
              onPress={onRetakeLevelTest}>
              <Text style={styles.smallPillText}>Level</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.smallPillBtn}
              onPress={() => {
                setProviderDraft(aiConfig.provider);
                setGeminiDraft(aiConfig.geminiApiKey);
                setGroqDraft(aiConfig.groqApiKey);
                setProxyDraft(aiConfig.proxyUrl);
                setSettingsOpen(true);
              }}>
              <Text style={styles.smallPillText}>
                {getStatusBadge(aiConfig)}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <LanguageSelector
          selectedLanguage={selectedLanguage}
          onSelect={handleLanguageChange}
        />

        <View style={styles.modeRow}>
          {Object.values(PRACTICE_MODES).map(item => {
            const active = mode === item.key;
            return (
              <TouchableOpacity
                key={item.key}
                style={[styles.modeChip, active && styles.modeChipActive]}
                onPress={() => setMode(item.key)}>
                <Text
                  style={[
                    styles.modeChipText,
                    active && styles.modeChipTextActive,
                  ]}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <ScrollView
        style={styles.feed}
        contentContainerStyle={styles.feedContent}
        keyboardShouldPersistTaps="handled">
        {latestTutorMessage ? (
          <View style={styles.spotlightCard}>
            <Text style={styles.spotlightTag}>Current Practice Phrase</Text>
            {latestTutorMessage.englishPhrase ? (
              <Text style={styles.englishPhrase}>
                "{latestTutorMessage.englishPhrase}"
              </Text>
            ) : null}
            <Text style={styles.nativeExplanation}>
              {latestTutorMessage.nativeExplanation}
            </Text>
            {latestTutorMessage.correction ? (
              <Text style={styles.correctionText}>
                Tip: {latestTutorMessage.correction}
              </Text>
            ) : null}
            <TouchableOpacity
              style={styles.replayBtn}
              onPress={() =>
                speakTutorTurn({
                  nativeLanguageKey: selectedLanguage,
                  nativeExplanation: latestTutorMessage.nativeExplanation,
                  englishPhrase: latestTutorMessage.englishPhrase,
                })
              }>
              <Text style={styles.replayBtnText}>Listen Again</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {messages.map(msg => (
          <View
            key={msg.id}
            style={[
              styles.bubble,
              msg.role === 'user' ? styles.userBubble : styles.tutorBubble,
            ]}>
            <Text
              style={[
                styles.bubbleRole,
                msg.role === 'user' && styles.userBubbleRole,
              ]}>
              {msg.role === 'user'
                ? 'You'
                : msg.providerUsed
                  ? `Tutor (${msg.providerUsed})`
                  : 'Tutor'}
            </Text>
            <Text
              style={[
                styles.bubbleText,
                msg.role === 'user' && styles.userBubbleText,
              ]}>
              {msg.text}
            </Text>
            {msg.role === 'assistant' && msg.englishPhrase ? (
              <TouchableOpacity
                onPress={() => speakSentence(msg.englishPhrase)}
                style={styles.speakPhraseLink}>
                <Text style={styles.speakPhraseLinkText}>
                  Play English Sentence
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>
        ))}

        {errorText ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{errorText}</Text>
          </View>
        ) : null}
      </ScrollView>

      <View style={styles.footer}>
        <BigSpeakButton
          isListening={isListening}
          isBusy={isBusy}
          chunkCount={chunkCount}
          onPress={handleSpeakPress}
        />

        <View style={styles.textRow}>
          <TextInput
            style={styles.textInput}
            value={draftText}
            onChangeText={setDraftText}
            placeholder="Or type in Telugu, Malayalam, or English..."
            placeholderTextColor="#7A8681"
          />
          <TouchableOpacity
            style={[
              styles.sendBtn,
              (!draftText.trim() || isBusy) && styles.sendBtnDisabled,
            ]}
            disabled={!draftText.trim() || isBusy}
            onPress={handleSendText}>
            <Text style={styles.sendBtnText}>Send</Text>
          </TouchableOpacity>
        </View>
      </View>

      <Modal
        visible={settingsOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setSettingsOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Gemini & Groq Setup</Text>
            <Text style={styles.modalHelp}>
              Add your free-tier Gemini and/or Groq API keys. In Auto mode, the
              app tries Gemini Flash first and falls back to Groq automatically.
            </Text>

            <Text style={styles.fieldLabel}>Preferred Mode</Text>
            <View style={styles.providerRow}>
              {PROVIDER_OPTIONS.map(opt => {
                const active = providerDraft === opt.key;
                return (
                  <TouchableOpacity
                    key={opt.key}
                    style={[
                      styles.providerChip,
                      active && styles.providerChipActive,
                    ]}
                    onPress={() => setProviderDraft(opt.key)}>
                    <Text
                      style={[
                        styles.providerChipText,
                        active && styles.providerChipTextActive,
                      ]}>
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.fieldLabel}>Gemini API Key (Optional)</Text>
            <TextInput
              style={styles.modalInput}
              value={geminiDraft}
              onChangeText={setGeminiDraft}
              placeholder="AIza..."
              placeholderTextColor="#8B9691"
              autoCapitalize="none"
            />

            <Text style={styles.fieldLabel}>Groq API Key (Optional)</Text>
            <TextInput
              style={styles.modalInput}
              value={groqDraft}
              onChangeText={setGroqDraft}
              placeholder="gsk_..."
              placeholderTextColor="#8B9691"
              autoCapitalize="none"
            />

            <Text style={styles.fieldLabel}>Backend Proxy URL (Optional)</Text>
            <TextInput
              style={styles.modalInput}
              value={proxyDraft}
              onChangeText={setProxyDraft}
              placeholder="https://your-tutor-proxy.example.com/turn"
              placeholderTextColor="#8B9691"
              autoCapitalize="none"
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setSettingsOpen(false)}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalSaveBtn}
                onPress={() => {
                  onSaveConnection({
                    provider: providerDraft,
                    geminiApiKey: geminiDraft.trim(),
                    groqApiKey: groqDraft.trim(),
                    proxyUrl: proxyDraft.trim(),
                  });
                  setSettingsOpen(false);
                }}>
                <Text style={styles.modalSaveText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#FBF8F2',
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 10,
    backgroundColor: '#FBF8F2',
    borderBottomWidth: 1,
    borderBottomColor: '#EAE2D3',
  },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  headerTitleWrap: {
    flex: 1,
    paddingRight: 8,
  },
  appTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1D2723',
  },
  planBadge: {
    fontSize: 12,
    color: '#4F605A',
    marginTop: 2,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 6,
  },
  smallPillBtn: {
    backgroundColor: '#EAE4D8',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  smallPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1E5B4C',
  },
  modeRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  modeChip: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#D8D1C3',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
  },
  modeChipActive: {
    borderColor: '#1E5B4C',
    backgroundColor: '#E6F2EE',
  },
  modeChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#4D5A55',
  },
  modeChipTextActive: {
    color: '#1E5B4C',
    fontWeight: '700',
  },
  feed: {
    flex: 1,
  },
  feedContent: {
    padding: 16,
    gap: 10,
  },
  spotlightCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#DFD6C5',
    marginBottom: 4,
  },
  spotlightTag: {
    fontSize: 12,
    fontWeight: '700',
    color: '#B84A27',
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  englishPhrase: {
    fontSize: 21,
    fontWeight: '800',
    color: '#1D2723',
    lineHeight: 28,
  },
  nativeExplanation: {
    fontSize: 15,
    color: '#384641',
    marginTop: 8,
    lineHeight: 22,
  },
  correctionText: {
    fontSize: 14,
    color: '#1E5B4C',
    marginTop: 8,
    fontWeight: '600',
  },
  replayBtn: {
    marginTop: 12,
    alignSelf: 'flex-start',
    backgroundColor: '#E6F2EE',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 12,
  },
  replayBtnText: {
    color: '#1E5B4C',
    fontWeight: '700',
    fontSize: 14,
  },
  bubble: {
    borderRadius: 16,
    padding: 12,
    maxWidth: '88%',
  },
  tutorBubble: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E6DEC9',
  },
  userBubble: {
    alignSelf: 'flex-end',
    backgroundColor: '#1E5B4C',
  },
  bubbleRole: {
    fontSize: 11,
    fontWeight: '700',
    color: '#6A7772',
    marginBottom: 3,
  },
  userBubbleRole: {
    color: '#CDE8DF',
  },
  bubbleText: {
    fontSize: 15,
    color: '#1D2723',
    lineHeight: 21,
  },
  userBubbleText: {
    color: '#FFFFFF',
  },
  speakPhraseLink: {
    marginTop: 6,
  },
  speakPhraseLinkText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E5B4C',
  },
  errorBox: {
    backgroundColor: '#FCEBE6',
    borderRadius: 12,
    padding: 10,
  },
  errorText: {
    color: '#9F3314',
    fontSize: 13,
  },
  footer: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 16,
    borderTopWidth: 1,
    borderTopColor: '#EAE2D3',
    backgroundColor: '#FBF8F2',
  },
  textRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  textInput: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D8D1C3',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#1D2723',
  },
  sendBtn: {
    backgroundColor: '#1E5B4C',
    borderRadius: 14,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  sendBtnDisabled: {
    backgroundColor: '#B5C2BD',
  },
  sendBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(20, 28, 25, 0.45)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#1D2723',
  },
  modalHelp: {
    fontSize: 14,
    color: '#54625D',
    marginTop: 6,
    marginBottom: 14,
    lineHeight: 20,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#2F3A36',
    marginBottom: 6,
  },
  providerRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 12,
  },
  providerChip: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#D8D1C3',
    alignItems: 'center',
  },
  providerChipActive: {
    borderColor: '#1E5B4C',
    backgroundColor: '#E6F2EE',
  },
  providerChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4D5A55',
    textAlign: 'center',
  },
  providerChipTextActive: {
    color: '#1E5B4C',
    fontWeight: '700',
  },
  modalInput: {
    borderWidth: 1,
    borderColor: '#D8D1C3',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#1D2723',
    marginBottom: 12,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 6,
  },
  modalCancelBtn: {
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  modalCancelText: {
    color: '#5B6762',
    fontWeight: '600',
  },
  modalSaveBtn: {
    backgroundColor: '#1E5B4C',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 18,
  },
  modalSaveText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
