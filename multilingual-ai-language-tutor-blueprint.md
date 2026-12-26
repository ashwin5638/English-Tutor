# Multilingual AI Language Tutor App Blueprint (React Native - Android)

A personal, single-user Android language tutor designed to run on free-tier LLMs with support for **Telugu (`te-IN`)**, **Malayalam (`ml-IN`)**, and **English (`en-IN` / `en-US`)**.

## 1. Aim of the App

The aim of this app is to provide a **patient, judgment-free, 24/7 personal English speaking tutor** built specifically for a single user (such as a parent or beginner learner). It removes the fear of making mistakes by allowing the learner to speak naturally in their native language (**Telugu** or **Malayalam**), receive gentle corrections with clear explanations, and practice everyday English sentences through voice-first conversations.

---

## 2. Core Features

* **Initial Level Test:** Short conversational assessment to gauge speaking comfort and vocabulary.
* **Personalized Learning Plan:** Simple daily goals tailored to grammar, tenses, and everyday spoken phrases.
* **Interactive Practice Sessions:**
  * *"Repeat After Me"* prompts (e.g., Native phrase $\rightarrow$ English translation $\rightarrow$ User repeats).
  * Real-time conversational roleplay.
* **Judgment-Free Instant Correction:** Politely catches mistakes and explains the fix in the user's chosen native language (Telugu or Malayalam).
* **Multilingual Voice Support:** Seamless switching between Telugu, Malayalam, and English for both speech input and audio output.

---

## 3. Project Folder Structure

```text
LanguageTutorApp/
├── android/
│   └── app/
│       └── src/
│           └── main/
│               └── AndroidManifest.xml   # Mic & internet permissions
├── src/
│   ├── components/
│   │   ├── BigSpeakButton.js             # Simple tap-to-speak UI button
│   │   └── LanguageSelector.js           # Toggle: Telugu / Malayalam / English
│   ├── screens/
│   │   ├── HomeScreen.js                 # Main conversation & practice screen
│   │   └── LevelTestScreen.js            # Initial assessment screen
│   ├── services/
│   │   ├── audioStream.js                # Continuous mic capture config
│   │   ├── llmClient.js                  # Free-tier LLM API / WebSocket client
│   │   └── ttsService.js                 # Multilingual text-to-speech playback
│   ├── config/
│   │   └── prompts.js                    # System prompts for Telugu & Malayalam
│   └── App.js                            # Root component & navigation
├── package.json
└── README.md
```

---

## 4. Project Setup & Dependencies

Initialize a standard React Native project and install the required audio and permission packages:

```bash
npx @react-native-community/cli init LanguageTutorApp
cd LanguageTutorApp

npm install react-native-live-audio-stream react-native-permissions react-native-tts
```

---

## 5. Android Permissions

Add the following permissions inside `android/app/src/main/AndroidManifest.xml`:

```xml
<uses-permission android:name="android.permission.INTERNET" />
<uses-permission android:name="android.permission.RECORD_AUDIO" />
<uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" />
<uses-permission android:name="android.permission.FOREGROUND_SERVICE_MICROPHONE" />
```

---

## 6. Continuous Voice Capture Configuration

Configure `react-native-live-audio-stream` inside `src/services/audioStream.js` to capture clear voice input with built-in echo cancellation:

```javascript
import LiveAudioStream from 'react-native-live-audio-stream';

const audioOptions = {
  sampleRate: 16000,
  channels: 1,
  bitsPerSample: 16,
  audioSource: 6, // VOICE_RECOGNITION (built-in echo cancellation)
  bufferSize: 4096,
};

LiveAudioStream.init(audioOptions);
```

---

## 7. Multilingual LLM Backend & System Prompt

Connect your app (`src/services/llmClient.js`) to a free-tier streaming LLM API (such as Gemini Flash free tier) via a lightweight backend proxy or direct WebSocket stream. Store the dynamic system prompt in `src/config/prompts.js`:

```text
You are a patient, warm, and judgment-free personal language tutor.
The user's native language is: {SELECTED_LANGUAGE} (Telugu or Malayalam).
The target language they are practicing is: English.

Rules:
1. Never laugh at or harshly criticize mistakes.
2. Start with a quick level check if it is the first session.
3. Give one short sentence at a time for practice (e.g., show the native phrase, give the English translation, and ask them to repeat it).
4. When the user speaks, gently correct any grammar or tense mistakes and explain why clearly in {SELECTED_LANGUAGE}.
5. Keep responses short, encouraging, and natural for spoken audio playback.
```

---

## 8. Multilingual Text-to-Speech (TTS) Setup

Configure `react-native-tts` inside `src/services/ttsService.js` to speak responses aloud using the appropriate language pack:

```javascript
import Tts from 'react-native-tts';

const LANGUAGE_MAP = {
  telugu: 'te-IN',
  malayalam: 'ml-IN',
  english: 'en-IN',
};

export async function setupTTS(languageKey = 'telugu') {
  const locale = LANGUAGE_MAP[languageKey];
  await Tts.setDefaultLanguage(locale);
  await Tts.setDefaultRate(0.45); // Slightly slower for clear learning
  await Tts.setDefaultPitch(1.0);
}

export function speakSentence(text) {
  Tts.stop();
  Tts.speak(text);
}
```

> **Note:** On your mother's Android phone, open **Settings $\rightarrow$ Text-to-speech output $\rightarrow$ Google Speech Services** and ensure the **Telugu (India)** and **Malayalam (India)** voice packs are downloaded for clear offline/low-latency playback.

---

## 9. How to Build and Run the App

1. **Prerequisites:** Install **Node.js (v18+)**, **JDK 17**, and **Android Studio** (with Android SDK and platform tools configured).
2. **Add Your Code:** Place the service files, components, and prompts into the `src/` folders shown in Section 3. Add your free-tier LLM API key in your backend proxy or environment config.
3. **Connect an Android Phone:** Enable **Developer Options $\rightarrow$ USB Debugging** on the Android device and connect it via USB (or start an Android Emulator).
4. **Run in Development Mode:**

   ```bash
   npx react-native run-android
   ```
5. **Build a Standalone APK (to install permanently on your mother's phone):**

   ```bash
   cd android
   ./gradlew assembleRelease
   ```

   The generated APK will be located at: `android/app/build/outputs/apk/release/app-release.apk` Transfer this file to the phone and install it.

---

## 10. App Flow Summary

1. User taps the big **Start / Speak** button.
2. App streams audio to the AI model with the selected language (`te-IN`, `ml-IN`, or `en-IN`).
3. AI responds with a practice sentence, gentle correction, or next session step.
4. `react-native-tts` reads the response aloud sentence-by-sentence.