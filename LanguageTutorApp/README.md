# LanguageTutorApp

Personal, voice-first Android English speaking tutor built with **Expo (SDK 58)** and **React Native**, supporting **Telugu (`te-IN`)**, **Malayalam (`ml-IN`)**, and **English (`en-IN`)**.

## Features Implemented

- **Initial Level Test (`src/screens/LevelTestScreen.js`):** Gentle 3-step warm-up to pick a daily goal (`Beginner`, `Elementary`, or `Conversational`).
- **Voice-First Practice (`src/screens/HomeScreen.js`):**
  - **Repeat After Me** & **Daily Conversation** modes.
  - Tap-to-speak microphone recording (`src/services/audioStream.js` via `expo-audio` + `expo-file-system`).
  - Multilingual text-to-speech (`src/services/ttsService.js` via `expo-speech` at `0.85` rate, preferring Google Speech Services `com.google.android.tts` voices).
  - Gemini (`gemini-2.5-flash`) and Groq (`whisper-large-v3-turbo` + `llama-3.3-70b-versatile` / `llama-3.1-8b-instant` / `openai/gpt-oss-20b` fallback) API client with Auto fallback or custom proxy (`src/services/llmClient.js`), plus built-in offline phrase practice when no API key is set.

## Setup & Running with Expo Go

1. Install dependencies:

   ```bash
   npm install
   ```

2. Add your API keys in `.env` (in `LanguageTutorApp/`; copy `.env.example` if missing):

   ```env
   GEMINI_API_KEY=your_gemini_key
   GROQ_API_KEY=your_groq_key
   TUTOR_PROXY_URL=
   ```

   If Metro is already running when you edit `.env`, restart it with `npx expo start --clear`.

3. On your Android phone, open **Settings → Text-to-speech output → Speech Services by Google → Install voice data** and download **Telugu (India)** and **Malayalam (India)**.

4. Start the Expo dev server and scan the QR code in **Expo Go**:

   ```bash
   npx expo start --clear
   ```

## Building a Standalone Android APK

```bash
cd android
./gradlew app:assembleRelease
```

Output APK path: `android/app/build/outputs/apk/release/app-release.apk`.
