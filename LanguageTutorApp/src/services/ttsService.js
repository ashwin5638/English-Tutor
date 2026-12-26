import * as Speech from 'expo-speech';

export const LANGUAGE_MAP = {
  telugu: 'te-IN',
  malayalam: 'ml-IN',
  english: 'en-IN',
};

let currentLocale = LANGUAGE_MAP.telugu;
let cachedVoices = [];
const selectedVoiceByLocale = {};

function normalizeLocale(locale = '') {
  return locale.replace(/_/g, '-').toLowerCase();
}

function scoreVoice(voice, targetLocale) {
  const voiceLocale = normalizeLocale(voice.language);
  const target = normalizeLocale(targetLocale);
  const targetLang = target.split('-')[0];

  if (
    voiceLocale !== target &&
    !voiceLocale.startsWith(`${targetLang}-`) &&
    voiceLocale !== targetLang
  ) {
    return -1;
  }

  let score = voiceLocale === target ? 100 : 40;
  const id = (voice.identifier || voice.name || '').toLowerCase();
  const engine = (voice.engine || '').toLowerCase();

  // Prefer Google Speech Services (com.google.android.tts) and downloaded local voices.
  if (
    engine === 'com.google.android.tts' ||
    id.includes('com.google.android.tts') ||
    id.includes('-x-')
  ) {
    score += 50;
  }
  if (voice.quality === Speech.VoiceQuality.Enhanced || voice.quality === 'Enhanced') {
    score += 30;
  }
  if (id.includes('local')) {
    score += 20;
  }
  return score;
}

async function resolveVoiceForLocale(locale) {
  if (selectedVoiceByLocale[locale] !== undefined) {
    return selectedVoiceByLocale[locale];
  }

  try {
    if (!cachedVoices.length) {
      cachedVoices = (await Speech.getAvailableVoicesAsync()) || [];
    }
  } catch {
    cachedVoices = [];
  }

  let bestVoice = null;
  let bestScore = -1;
  for (const voice of cachedVoices) {
    const s = scoreVoice(voice, locale);
    if (s > bestScore) {
      bestScore = s;
      bestVoice = voice;
    }
  }

  const identifier = bestVoice?.identifier || null;
  selectedVoiceByLocale[locale] = identifier;
  return identifier;
}

function speakUtterance(text, { language, voice }) {
  return new Promise(resolve => {
    const clean = (text || '').trim();
    if (!clean) {
      resolve();
      return;
    }

    const speakWithOptions = useVoice => {
      let settled = false;
      const done = () => {
        if (!settled) {
          settled = true;
          resolve();
        }
      };

      Speech.speak(clean, {
        language,
        ...(useVoice ? { voice: useVoice } : {}),
        rate: 0.85,
        pitch: 1.0,
        onDone: done,
        onStopped: done,
        onError: () => {
          if (useVoice) {
            // Retry with locale-only if the selected voice identifier fails on this device.
            speakWithOptions(null);
          } else {
            done();
          }
        },
      });
    };

    speakWithOptions(voice);
  });
}

/**
 * Configures active TTS language and resolves the preferred Google/neural voice.
 */
export async function setupTTS(languageKey = 'telugu') {
  const locale = LANGUAGE_MAP[languageKey] || LANGUAGE_MAP.telugu;
  currentLocale = locale;
  await resolveVoiceForLocale(locale);
}

/**
 * Stops any ongoing TTS playback.
 */
export async function stopSpeaking() {
  try {
    await Speech.stop();
  } catch {
    // Ignore if TTS engine is not ready.
  }
}

/**
 * Speaks a single sentence immediately, interrupting any active utterance.
 */
export async function speakSentence(text, languageKey) {
  if (!text || !text.trim()) {
    return;
  }
  const locale = languageKey
    ? LANGUAGE_MAP[languageKey] || LANGUAGE_MAP.english
    : currentLocale;
  const voice = await resolveVoiceForLocale(locale);

  await stopSpeaking();
  await speakUtterance(text, { language: locale, voice });
}

/**
 * Speaks a native explanation followed by the English practice phrase.
 */
export async function speakTutorTurn({
  nativeLanguageKey = 'telugu',
  nativeExplanation = '',
  englishPhrase = '',
}) {
  await stopSpeaking();
  const nativeLocale = LANGUAGE_MAP[nativeLanguageKey] || LANGUAGE_MAP.telugu;
  currentLocale = nativeLocale;

  const [nativeVoice, englishVoice] = await Promise.all([
    nativeExplanation.trim() ? resolveVoiceForLocale(nativeLocale) : Promise.resolve(null),
    englishPhrase.trim() ? resolveVoiceForLocale(LANGUAGE_MAP.english) : Promise.resolve(null),
  ]);

  if (nativeExplanation.trim()) {
    await speakUtterance(nativeExplanation, {
      language: nativeLocale,
      voice: nativeVoice,
    });
  }

  if (englishPhrase.trim()) {
    await speakUtterance(englishPhrase, {
      language: LANGUAGE_MAP.english,
      voice: englishVoice,
    });
  }
}
