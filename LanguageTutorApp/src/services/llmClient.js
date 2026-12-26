/* eslint-disable no-bitwise */
import {
  buildSystemPrompt,
  LANGUAGES,
  OFFLINE_PRACTICE_CARDS,
} from '../config/prompts';

const GEMINI_DEFAULT_MODEL = 'gemini-2.5-flash';
const GROQ_CHAT_MODELS = [
  'llama-3.3-70b-versatile',
  'llama-3.1-8b-instant',
  'openai/gpt-oss-20b',
];
const GROQ_WHISPER_MODEL = 'whisper-large-v3-turbo';

const BASE64_CHARS =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function base64ToBytes(base64) {
  const clean = base64.replace(/[^A-Za-z0-9+/=]/g, '');
  const len = clean.length;
  if (!len) {
    return new Uint8Array(0);
  }

  let padding = 0;
  if (clean[len - 1] === '=') {
    padding += 1;
  }
  if (clean[len - 2] === '=') {
    padding += 1;
  }

  const outputLength = Math.floor((len * 3) / 4) - padding;
  const bytes = new Uint8Array(outputLength);
  let byteIndex = 0;

  for (let i = 0; i < len; i += 4) {
    const c1 = BASE64_CHARS.indexOf(clean[i]);
    const c2 = BASE64_CHARS.indexOf(clean[i + 1]);
    const c3 = BASE64_CHARS.indexOf(clean[i + 2]);
    const c4 = BASE64_CHARS.indexOf(clean[i + 3]);

    const triplet = (c1 << 18) | (c2 << 12) | ((c3 & 63) << 6) | (c4 & 63);
    if (byteIndex < outputLength) {
      bytes[byteIndex++] = (triplet >> 16) & 0xff;
    }
    if (byteIndex < outputLength) {
      bytes[byteIndex++] = (triplet >> 8) & 0xff;
    }
    if (byteIndex < outputLength) {
      bytes[byteIndex++] = triplet & 0xff;
    }
  }

  return bytes;
}

function bytesToBase64(bytes) {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b1 = bytes[i];
    const hasB2 = i + 1 < bytes.length;
    const hasB3 = i + 2 < bytes.length;
    const b2 = hasB2 ? bytes[i + 1] : 0;
    const b3 = hasB3 ? bytes[i + 2] : 0;

    const triplet = (b1 << 16) | (b2 << 8) | b3;
    out += BASE64_CHARS[(triplet >> 18) & 63];
    out += BASE64_CHARS[(triplet >> 12) & 63];
    out += hasB2 ? BASE64_CHARS[(triplet >> 6) & 63] : '=';
    out += hasB3 ? BASE64_CHARS[triplet & 63] : '=';
  }
  return out;
}

function writeAscii(view, offset, text) {
  for (let i = 0; i < text.length; i += 1) {
    view.setUint8(offset + i, text.charCodeAt(i));
  }
}

/**
 * Wraps raw 16kHz 16-bit mono PCM chunks in a 44-byte RIFF/WAV header for LLM audio upload.
 */
export function pcmChunksToWavBase64(base64Chunks, sampleRate = 16000) {
  const decoded = (base64Chunks || []).map(base64ToBytes);
  const pcmLength = decoded.reduce((sum, arr) => sum + arr.length, 0);
  const wavBytes = new Uint8Array(44 + pcmLength);
  const view = new DataView(wavBytes.buffer);

  writeAscii(view, 0, 'RIFF');
  view.setUint32(4, 36 + pcmLength, true);
  writeAscii(view, 8, 'WAVE');
  writeAscii(view, 12, 'fmt ');
  view.setUint32(16, 16, true); // PCM subchunk size
  view.setUint16(20, 1, true); // Linear PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // Byte rate = sampleRate * channels * 2
  view.setUint16(32, 2, true); // Block align
  view.setUint16(34, 16, true); // Bits per sample
  writeAscii(view, 36, 'data');
  view.setUint32(40, pcmLength, true);

  let offset = 44;
  for (const chunk of decoded) {
    wavBytes.set(chunk, offset);
    offset += chunk.length;
  }

  return bytesToBase64(wavBytes);
}

/**
 * Parses JSON tutor payloads while gracefully handling markdown fences or plain text.
 */
export function parseTutorResponse(rawText) {
  const cleaned = (rawText || '')
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```$/i, '')
    .trim();

  try {
    const parsed = JSON.parse(cleaned);
    return {
      spokenReply: parsed.spokenReply || parsed.nativeExplanation || cleaned,
      englishPhrase: parsed.englishPhrase || '',
      nativeExplanation: parsed.nativeExplanation || parsed.spokenReply || '',
      correction: parsed.correction || '',
    };
  } catch {
    return {
      spokenReply: cleaned || 'Great effort! Let us try another short sentence.',
      englishPhrase: '',
      nativeExplanation: cleaned,
      correction: '',
    };
  }
}

function buildOfflineTurn({ languageKey, userText, turnIndex = 0 }) {
  const card = OFFLINE_PRACTICE_CARDS[turnIndex % OFFLINE_PRACTICE_CARDS.length];
  const lang = LANGUAGES[languageKey] || LANGUAGES.telugu;
  const nativePhrase = card[languageKey] || card.english;
  const tip = card.tipByLang[languageKey] || card.tipByLang.english;

  const praise =
    languageKey === 'telugu'
      ? 'చాలా బాగుంది! మీరు ప్రయత్నించినందుకు సంతోషం.'
      : languageKey === 'malayalam'
        ? 'വളരെ നന്നായി! നിങ്ങൾ ശ്രമിച്ചത് കണ്ടതിൽ സന്തോഷം.'
        : 'Great effort! Keep speaking step by step.';

  const userNote = userText
    ? ` (${lang.englishName} offline mode heard: "${userText}")`
    : '';

  return {
    spokenReply: `${praise} ${tip}`,
    englishPhrase: card.english,
    nativeExplanation: `${nativePhrase} — ${tip}${userNote}`,
    correction: '',
    isOfflineDemo: true,
    providerUsed: 'offline',
  };
}

function extractAudioPayload(audioChunks) {
  const first = Array.isArray(audioChunks) ? audioChunks[0] : null;
  if (first && typeof first === 'object' && first.base64) {
    return {
      base64: first.base64,
      mimeType: first.mimeType || 'audio/mp4',
      uri: first.uri || `data:${first.mimeType || 'audio/mp4'};base64,${first.base64}`,
      fileName: 'speech.m4a',
    };
  }
  const wavBase64 = pcmChunksToWavBase64(audioChunks);
  return {
    base64: wavBase64,
    mimeType: 'audio/wav',
    uri: `data:audio/wav;base64,${wavBase64}`,
    fileName: 'speech.wav',
  };
}

async function callGeminiTurn({
  apiKey,
  systemPrompt,
  userText,
  audioChunks,
  history,
}) {
  const hasAudio = Array.isArray(audioChunks) && audioChunks.length > 0;
  const parts = [];
  if (userText && userText.trim()) {
    parts.push({ text: userText.trim() });
  }
  if (hasAudio) {
    const audio = extractAudioPayload(audioChunks);
    parts.push({
      inlineData: {
        mimeType: audio.mimeType,
        data: audio.base64,
      },
    });
    if (!userText.trim()) {
      parts.push({
        text: 'Listen to the learner audio above, gently correct any English mistake, and reply in JSON.',
      });
    }
  }
  if (!parts.length) {
    parts.push({
      text: 'Give the learner one short, friendly English practice sentence now.',
    });
  }

  const contents = [
    ...history.slice(-6).map(item => ({
      role: item.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: item.text }],
    })),
    { role: 'user', parts },
  ];

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_DEFAULT_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents,
      generationConfig: {
        temperature: 0.6,
        maxOutputTokens: 256,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Gemini API error (${response.status}): ${errText.slice(0, 140)}`);
  }

  const data = await response.json();
  const candidateText =
    data?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
  return {
    ...parseTutorResponse(candidateText),
    providerUsed: 'gemini',
  };
}

async function transcribeWithGroq({ apiKey, audioChunks }) {
  const audio = extractAudioPayload(audioChunks);
  const formData = new FormData();
  formData.append('file', {
    uri: audio.uri,
    name: audio.fileName,
    type: audio.mimeType,
    bytes: async () => base64ToBytes(audio.base64),
  });
  formData.append('model', GROQ_WHISPER_MODEL);
  formData.append('response_format', 'json');

  const response = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
    },
    body: formData,
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Groq Whisper error (${response.status}): ${errText.slice(0, 140)}`);
  }

  const data = await response.json();
  return (data.text || '').trim();
}

async function callGroqTurn({
  apiKey,
  systemPrompt,
  userText,
  audioChunks,
  history,
}) {
  const hasAudio = Array.isArray(audioChunks) && audioChunks.length > 0;
  let learnerInput = (userText || '').trim();

  if (hasAudio && !learnerInput) {
    learnerInput = await transcribeWithGroq({ apiKey, audioChunks });
  }

  const promptMessage =
    learnerInput ||
    'Give the learner one short, friendly English practice sentence now.';

  const messages = [
    { role: 'system', content: systemPrompt },
    ...history.slice(-6).map(item => ({
      role: item.role === 'assistant' ? 'assistant' : 'user',
      content: item.text,
    })),
    { role: 'user', content: promptMessage },
  ];

  let lastError = null;
  for (const model of GROQ_CHAT_MODELS) {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.6,
        max_tokens: 512,
      }),
    });

    if (response.ok) {
      const data = await response.json();
      const content = data?.choices?.[0]?.message?.content || '';
      return {
        ...parseTutorResponse(content),
        transcript: learnerInput,
        providerUsed: 'groq',
      };
    }

    const errText = await response.text();
    lastError = new Error(`Groq API error (${response.status}): ${errText.slice(0, 140)}`);
    if (response.status !== 404 && !/model_not_found|does not exist/i.test(errText)) {
      throw lastError;
    }
  }

  throw lastError;
}

/**
 * Resolves provider call order based on user selection and configured API keys.
 */
export function resolveProviderOrder({
  provider = 'auto',
  apiKey = '',
  geminiApiKey = '',
  groqApiKey = '',
}) {
  const geminiKey = (geminiApiKey || apiKey || '').trim();
  const groqKey = (groqApiKey || '').trim();

  if (provider === 'gemini') {
    return geminiKey ? [{ name: 'gemini', key: geminiKey }] : [];
  }
  if (provider === 'groq') {
    return groqKey ? [{ name: 'groq', key: groqKey }] : [];
  }

  const order = [];
  if (geminiKey) {
    order.push({ name: 'gemini', key: geminiKey });
  }
  if (groqKey) {
    order.push({ name: 'groq', key: groqKey });
  }
  return order;
}

/**
 * Sends a learner voice/text turn to a proxy, Gemini Flash, and/or Groq (with auto-fallback).
 */
export async function sendTutorTurn({
  provider = 'auto',
  apiKey = '',
  geminiApiKey = '',
  groqApiKey = '',
  proxyUrl = '',
  languageKey = 'telugu',
  mode = 'repeat',
  level = 'Beginner',
  userText = '',
  audioChunks = [],
  history = [],
  turnIndex = 0,
}) {
  const hasAudio = Array.isArray(audioChunks) && audioChunks.length > 0;
  const systemPrompt = buildSystemPrompt(languageKey, mode, level);

  if (proxyUrl && proxyUrl.trim()) {
    const response = await fetch(proxyUrl.trim(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        provider,
        languageKey,
        mode,
        level,
        systemPrompt,
        userText,
        audioWavBase64: hasAudio ? extractAudioPayload(audioChunks).base64 : null,
        history: history.slice(-6),
      }),
    });

    if (!response.ok) {
      throw new Error(`Tutor proxy error (${response.status})`);
    }

    const payload = await response.json();
    if (payload.text || payload.reply) {
      return {
        ...parseTutorResponse(payload.text || payload.reply),
        providerUsed: 'proxy',
      };
    }
    return {
      spokenReply: payload.spokenReply || '',
      englishPhrase: payload.englishPhrase || '',
      nativeExplanation: payload.nativeExplanation || '',
      correction: payload.correction || '',
      providerUsed: 'proxy',
    };
  }

  const providers = resolveProviderOrder({
    provider,
    apiKey,
    geminiApiKey,
    groqApiKey,
  });

  if (providers.length === 0) {
    return buildOfflineTurn({ languageKey, userText, turnIndex });
  }

  let lastError = null;
  for (const target of providers) {
    try {
      if (target.name === 'gemini') {
        return await callGeminiTurn({
          apiKey: target.key,
          systemPrompt,
          userText,
          audioChunks,
          history,
        });
      }
      return await callGroqTurn({
        apiKey: target.key,
        systemPrompt,
        userText,
        audioChunks,
        history,
      });
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError || new Error('Unable to reach any configured AI provider.');
}
