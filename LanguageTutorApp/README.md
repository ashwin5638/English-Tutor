# LanguageTutorApp

Personal, single-user Android English speaking tutor supporting **Telugu (`te-IN`)**, **Malayalam (`ml-IN`)**, and **English (`en-IN`)**.

## Features Implemented

- **Initial Level Test (`src/screens/LevelTestScreen.js`):** Gentle 3-step warm-up to pick a daily goal (`Beginner`, `Elementary`, or `Conversational`).
- **Voice-First Practice (`src/screens/HomeScreen.js`):**
  - **Repeat After Me** & **Daily Conversation** modes.
  - Tap-to-speak microphone capture (`src/services/audioStream.js`, 16kHz mono echo-canceled PCM via `react-native-live-audio-stream`).
  - Multilingual text-to-speech (`src/services/ttsService.js` via `react-native-tts` at `0.45` rate for clear pronunciation).
  - Free-tier Gemini Flash (`gemini-2.5-flash`) and Groq (`whisper-large-v3-turbo` + `llama-3.3-70b-versatile`) API client with Auto fallback or custom proxy (`src/services/llmClient.js`), plus built-in offline phrase practice when no API key is set.

## Setup & Running on Android

1. Install dependencies (already installed if initialized here):

   ```bash
   npm install
   ```

2. Add your free-tier API keys in `.env` (in the `LanguageTutorApp/` root folder; copy `.env.example` if missing):

   ```env
   GEMINI_API_KEY=your_gemini_key
   GROQ_API_KEY=your_groq_key
   TUTOR_PROXY_URL=
   ```

   If Metro is already running when you edit `.env`, restart it with `npx react-native start --reset-cache`.

3. On the Android phone, open **Settings -> Text-to-speech output -> Google Speech Services** and download the **Telugu (India)** and **Malayalam (India)** voice packs.

4. Connect an Android device (USB debugging enabled) or start an emulator and run:

   ```bash
   npx react-native run-android
   ```

4. Build a standalone APK:

   ```bash
   cd android
   ./gradlew assembleRelease
   ```

   Output APK path: `android/app/build/outputs/apk/release/app-release.apk`.
