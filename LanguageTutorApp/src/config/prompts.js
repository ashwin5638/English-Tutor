/**
 * Supported languages and system prompts for the personal English tutor.
 */

export const LANGUAGES = {
  telugu: {
    key: 'telugu',
    label: 'తెలుగు',
    englishName: 'Telugu',
    locale: 'te-IN',
  },
  malayalam: {
    key: 'malayalam',
    label: 'മലയാളം',
    englishName: 'Malayalam',
    locale: 'ml-IN',
  },
  english: {
    key: 'english',
    label: 'English',
    englishName: 'English',
    locale: 'en-IN',
  },
};

export const PRACTICE_MODES = {
  repeat: {
    key: 'repeat',
    label: 'Repeat After Me',
    description: 'Listen to a native phrase, hear the English version, and repeat it.',
  },
  roleplay: {
    key: 'roleplay',
    label: 'Daily Conversation',
    description: 'Practice natural everyday conversations with gentle corrections.',
  },
};

export const LEVEL_TEST_PROMPTS = [
  {
    id: 'greeting',
    promptByLang: {
      telugu: 'నమస్కారం! మీరు ఎలా ఉన్నారు? ఇంగ్లీషులో "నేను బాగున్నాను, ధన్యవాదాలు" అని చెప్పడానికి ప్రయత్నించండి.',
      malayalam: 'നമസ്കാരം! സുഖമാണോ? ഇംഗ്ലീഷിൽ "എനിക്ക് സുഖമാണ്, നന്ദി" എന്ന് പറയാൻ ശ്രമിക്കൂ.',
      english: 'Hello! How are you today? Try answering in one simple English sentence.',
    },
    targetEnglish: 'I am doing well, thank you.',
  },
  {
    id: 'daily_routine',
    promptByLang: {
      telugu: 'మీరు ఈ రోజు ఉదయం ఏమి చేశారు? తెలుగులో లేదా చిన్న ఇంగ్లీష్ వాక్యంలో చెప్పండి.',
      malayalam: 'ഇന്ന് രാവിലെ നിങ്ങൾ എന്താണ് ചെയ്തത്? മലയാളത്തിലോ ചെറിയ ഇംഗ്ലീഷ് വാക്യത്തിലോ പറയൂ.',
      english: 'What did you do this morning? Speak naturally in one or two short sentences.',
    },
    targetEnglish: 'I woke up early and drank a cup of tea.',
  },
  {
    id: 'polite_request',
    promptByLang: {
      telugu: 'ఒక గ్లాసు నీళ్ళు మర్యాదగా అడగాలంటే ఇంగ్లీషులో ఎలా అంటారు?',
      malayalam: 'ഒരു ഗ്ലാസ് വെള്ളം മര്യാദയോടെ ചോദിക്കാൻ ഇംഗ്ലീഷിൽ എങ്ങനെ പറയും?',
      english: 'How would you politely ask someone for a glass of water?',
    },
    targetEnglish: 'Could I please have a glass of water?',
  },
];

export const OFFLINE_PRACTICE_CARDS = [
  {
    telugu: 'దయచేసి కొంచెం నెమ్మదిగా మాట్లాడగలరా?',
    malayalam: 'ദയവായി കുറച്ച് പതുക്കെ സംസാരിക്കാമോ?',
    english: 'Could you please speak a little slower?',
    tipByLang: {
      telugu: '"Could you please" అంటే చాలా మర్యాదగా అడగడం.',
      malayalam: '"Could you please" എന്നത് വളരെ മര്യാദയോടെ ചോദിക്കുന്ന രീതിയാണ്.',
      english: 'Starting with "Could you please" sounds polite and natural.',
    },
  },
  {
    telugu: 'నాకు ఇది అర్థమైంది, ధన్యవాదాలు.',
    malayalam: 'എനിക്ക് ഇത് മനസ്സിലായി, നന്ദി.',
    english: 'I understand now, thank you.',
    tipByLang: {
      telugu: 'ప్రస్తుతం అర్థమైందని చెప్పడానికి "I understand now" అనండి.',
      malayalam: 'ഇപ്പോൾ മനസ്സിലായി എന്ന് പറയാൻ "I understand now" ഉപയോഗിക്കാം.',
      english: 'Use "I understand" instead of "I am understanding".',
    },
  },
  {
    telugu: 'కూరగాయల ధర ఎంత?',
    malayalam: 'പച്ചക്കറികൾക്ക് എത്ര രൂപയായി?',
    english: 'How much do these vegetables cost?',
    tipByLang: {
      telugu: 'బజారులో ధర అడగడానికి "How much does this cost?" లేదా "How much do these cost?" అనండి.',
      malayalam: 'കടയിൽ വില ചോദിക്കാൻ "How much do these cost?" എന്ന് ചോദിക്കാം.',
      english: 'Use "these" with plural items like vegetables.',
    },
  },
];

/**
 * Builds the system prompt for the multilingual tutor.
 */
export function buildSystemPrompt(languageKey = 'telugu', mode = 'repeat', level = 'Beginner') {
  const lang = LANGUAGES[languageKey] || LANGUAGES.telugu;
  const selectedLanguage = lang.englishName;
  const modeRule =
    mode === 'level_test'
      ? 'You are running a brief, encouraging level check. Ask one easy everyday question and assess comfort.'
      : mode === 'roleplay'
        ? 'Run a natural everyday conversation (shopping, family, doctor, phone call). Keep turns to 1-2 short sentences.'
        : 'Give one short "Repeat After Me" sentence at a time: show the native phrase, give the English translation, and ask them to repeat it.';

  return [
    'You are a patient, warm, and judgment-free personal language tutor.',
    `The user's native language is: ${selectedLanguage} (Telugu or Malayalam).`,
    'The target language they are practicing is: English.',
    `Current learner level: ${level}.`,
    '',
    'Rules:',
    '1. Never laugh at or harshly criticize mistakes.',
    '2. Start with a quick level check if it is the first session.',
    '3. Give one short sentence at a time for practice (e.g., show the native phrase, give the English translation, and ask them to repeat it).',
    `4. When the user speaks, gently correct any grammar or tense mistakes and explain why clearly in ${selectedLanguage}.`,
    '5. Keep responses short, encouraging, and natural for spoken audio playback.',
    `6. Mode focus: ${modeRule}`,
    '',
    'Respond ONLY as JSON with keys:',
    `{"spokenReply":"short warm response in ${selectedLanguage} script to read aloud","englishPhrase":"one English practice sentence","nativeExplanation":"gentle explanation or correction in ${selectedLanguage} script","correction":"optional brief fix or empty string"}`,
  ].join('\n');
}
