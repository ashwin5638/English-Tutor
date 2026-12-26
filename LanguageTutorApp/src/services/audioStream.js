import {
  AudioModule,
  RecordingPresets,
  getRecordingPermissionsAsync,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
} from 'expo-audio';
import { File } from 'expo-file-system';

let activeRecorder = null;
let progressTimer = null;
let tickCount = 0;

export const AUDIO_CONFIG = RecordingPresets.HIGH_QUALITY;

/**
 * Ensures microphone recording permission is granted before opening the mic.
 */
export async function ensureMicPermission() {
  const current = await getRecordingPermissionsAsync();
  if (current.granted) {
    return true;
  }
  const requested = await requestRecordingPermissionsAsync();
  return requested.granted;
}

/**
 * Starts recording microphone audio via expo-audio (compatible with Expo Go).
 */
export async function startListening(onChunk) {
  const allowed = await ensureMicPermission();
  if (!allowed) {
    throw new Error('Microphone permission is required to practice speaking.');
  }

  await setAudioModeAsync({
    allowsRecording: true,
    playsInSilentMode: true,
  });

  if (activeRecorder) {
    try {
      await activeRecorder.stop();
    } catch {
      // Ignore cleanup errors from any previous recording.
    }
    activeRecorder = null;
  }

  const recorder = new AudioModule.AudioRecorder(RecordingPresets.HIGH_QUALITY);
  await recorder.prepareToRecordAsync();
  recorder.record();
  activeRecorder = recorder;
  tickCount = 0;

  if (progressTimer) {
    clearInterval(progressTimer);
  }
  progressTimer = setInterval(() => {
    tickCount += 1;
    if (onChunk) {
      onChunk(null, tickCount);
    }
  }, 250);
}

/**
 * Stops recording and returns a single-item array with the recorded audio file payload.
 */
export async function stopListening() {
  if (progressTimer) {
    clearInterval(progressTimer);
    progressTimer = null;
  }

  const recorder = activeRecorder;
  activeRecorder = null;
  if (!recorder) {
    return [];
  }

  try {
    await recorder.stop();
  } catch {
    return [];
  } finally {
    setAudioModeAsync({
      allowsRecording: false,
      playsInSilentMode: true,
    }).catch(() => {});
  }

  const uri = recorder.uri;
  if (!uri) {
    return [];
  }

  const base64 = await new File(uri).base64();
  if (!base64) {
    return [];
  }

  return [{ uri, mimeType: 'audio/mp4', base64 }];
}
