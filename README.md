# English-Tutor (`LanguageTutorApp`)

Personal, voice-first Android English speaking tutor built with **Expo (SDK 58)** and **React Native**, supporting **Telugu (`te-IN`)**, **Malayalam (`ml-IN`)**, and **English (`en-IN`)**.

## Features

- **Initial Level Test (`LanguageTutorApp/src/screens/LevelTestScreen.js`):** 3-step warm-up to select a daily goal (`Beginner`, `Elementary`, or `Conversational`).
- **Voice-First Practice (`LanguageTutorApp/src/screens/HomeScreen.js`):**
  - **Repeat After Me** and **Daily Conversation** modes.
  - Tap-to-speak microphone recording via `expo-audio` and `expo-file-system` (`LanguageTutorApp/src/services/audioStream.js`).
  - Multilingual text-to-speech via `expo-speech` (`LanguageTutorApp/src/services/ttsService.js`), preferring Google Speech Services (`com.google.android.tts`) local/enhanced voices.
  - AI backend (`LanguageTutorApp/src/services/llmClient.js`) supporting **Gemini** (`gemini-2.5-flash`), **Groq** (`whisper-large-v3-turbo` + `llama-3.3-70b-versatile` with automatic fallback to `llama-3.1-8b-instant` / `openai/gpt-oss-20b`), custom proxy (`TUTOR_PROXY_URL`), and built-in offline practice cards when no API key is configured.

## Project Structure

```text
English-Tutor/
└── LanguageTutorApp/
    ├── assets/
    │   └── icon.png                 # 1024x1024 app & adaptive icon
    ├── src/
    │   ├── App.js
    │   ├── components/
    │   │   ├── BigSpeakButton.js
    │   │   └── LanguageSelector.js
    │   ├── config/
    │   │   ├── env.js
    │   │   └── prompts.js
    │   ├── screens/
    │   │   ├── HomeScreen.js
    │   │   └── LevelTestScreen.js
    │   └── services/
    │       ├── audioStream.js
    │       ├── llmClient.js
    │       └── ttsService.js
    ├── app.json
    ├── babel.config.js
    ├── metro.config.js
    └── package.json
```

## Quick Start (Expo Go)

1. **Install dependencies:**

   ```bash
   cd LanguageTutorApp
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env` inside `LanguageTutorApp/` and add your keys:

   ```env
   GEMINI_API_KEY=your_gemini_key
   GROQ_API_KEY=your_groq_key
   TUTOR_PROXY_URL=
   ```

3. **Download Android TTS voice packs on your phone:**
   Open **Settings → Text-to-speech output → Speech Services by Google → Install voice data** and download **Telugu (India)** and **Malayalam (India)**.

4. **Start Expo and scan the QR code in Expo Go:**

   ```bash
   npx expo start --clear
   ```

   *(Restart with `--clear` whenever you edit `.env`.)*

## Building a Standalone Android APK

1. Ensure the Android project is generated:

   ```bash
   cd LanguageTutorApp
   npx expo prebuild --platform android
   ```

2. Build the release APK:

   ```bash
   cd android
   ./gradlew app:assembleRelease
   ```

   Output APK: `LanguageTutorApp/android/app/build/outputs/apk/release/app-release.apk`.
