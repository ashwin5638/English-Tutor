/**
 * @format
 */

import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import App from '../src/App';
import { ENV } from '../src/config/env';
import { buildSystemPrompt } from '../src/config/prompts';
import {
  parseTutorResponse,
  pcmChunksToWavBase64,
  resolveProviderOrder,
  sendTutorTurn,
} from '../src/services/llmClient';

jest.mock('react-native-live-audio-stream', () => ({
  init: jest.fn(),
  start: jest.fn(),
  stop: jest.fn(),
  on: jest.fn(() => ({ remove: jest.fn() })),
}));

jest.mock('react-native-permissions', () => ({
  PERMISSIONS: { ANDROID: { RECORD_AUDIO: 'android.permission.RECORD_AUDIO' } },
  RESULTS: { GRANTED: 'granted', LIMITED: 'limited' },
  check: jest.fn(async () => 'granted'),
  request: jest.fn(async () => 'granted'),
}));

jest.mock('react-native-tts', () => ({
  getInitStatus: jest.fn(async () => 'success'),
  setDefaultLanguage: jest.fn(async () => 'success'),
  setDefaultRate: jest.fn(async () => 'success'),
  setDefaultPitch: jest.fn(async () => 'success'),
  speak: jest.fn(),
  stop: jest.fn(),
}));

afterEach(() => {
  jest.restoreAllMocks();
});

test('renders LanguageTutorApp root screen correctly', async () => {
  await ReactTestRenderer.act(() => {
    ReactTestRenderer.create(<App />);
  });
});

test('builds localized system prompt for Telugu and Malayalam', () => {
  const prompt = buildSystemPrompt('malayalam', 'repeat', 'Beginner');
  expect(prompt).toContain('Malayalam');
  expect(prompt).toContain('Repeat After Me');
});

test('wraps raw PCM chunks into a valid RIFF/WAV base64 payload', () => {
  const wavBase64 = pcmChunksToWavBase64(['AAAAAA=='], 16000);
  expect(wavBase64.startsWith('UklGR')).toBe(true);
});

test('parses fenced JSON tutor responses and supports offline fallback', async () => {
  const parsed = parseTutorResponse(
    '```json\n{"spokenReply":"Nice try!","englishPhrase":"How are you?","nativeExplanation":"బాగుంది","correction":""}\n```',
  );
  expect(parsed.englishPhrase).toBe('How are you?');
  expect(parsed.nativeExplanation).toBe('బాగుంది');

  const offline = await sendTutorTurn({
    languageKey: 'telugu',
    userText: 'Hello',
    turnIndex: 0,
  });
  expect(offline.isOfflineDemo).toBe(true);
  expect(offline.englishPhrase).toBeTruthy();
});

test('resolves Gemini + Groq fallback order and falls back to Groq on Gemini error', async () => {
  expect(
    resolveProviderOrder({
      provider: 'auto',
      geminiApiKey: 'g-key',
      groqApiKey: 'q-key',
    }).map(p => p.name),
  ).toEqual(['gemini', 'groq']);

  const fetchMock = jest
    .spyOn(global, 'fetch')
    .mockResolvedValueOnce({
      ok: false,
      status: 429,
      text: async () => 'quota exceeded',
    })
    .mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content: JSON.stringify({
                spokenReply: 'Well done!',
                englishPhrase: 'Good morning!',
                nativeExplanation: 'శుభోదయం అని చెప్పండి.',
                correction: '',
              }),
            },
          },
        ],
      }),
    });

  const turn = await sendTutorTurn({
    provider: 'auto',
    geminiApiKey: 'g-key',
    groqApiKey: 'q-key',
    languageKey: 'telugu',
    userText: 'Good morning',
  });

  expect(fetchMock).toHaveBeenCalledTimes(2);
  expect(turn.providerUsed).toBe('groq');
  expect(turn.englishPhrase).toBe('Good morning!');
});

test('exposes ENV config object with string fields from .env', () => {
  expect(typeof ENV.geminiApiKey).toBe('string');
  expect(typeof ENV.groqApiKey).toBe('string');
  expect(typeof ENV.proxyUrl).toBe('string');
});
