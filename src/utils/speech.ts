const VOICE_ENABLED_KEY = 'rubik_voice_enabled_v1';

const MALE_VOICE_HINTS = [
  'niwat',
  'pattara',
  'sarun',
  'male',
  'man',
  'boy',
  'ผู้ชาย',
  'guy',
  'arun',
  'somchai',
];

export function loadVoiceEnabled(): boolean {
  try {
    const raw = window.localStorage.getItem(VOICE_ENABLED_KEY);
    if (raw === 'false') return false;
  } catch {
    // Ignore storage errors
  }
  return true;
}

export function saveVoiceEnabled(enabled: boolean): void {
  try {
    window.localStorage.setItem(VOICE_ENABLED_KEY, String(enabled));
  } catch {
    // Ignore storage errors
  }
}

export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function stopSpeaking(): void {
  if (!isSpeechSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore
  }
}

function pickBestThaiMaleVoice(voices: SpeechSynthesisVoice[]): {
  voice: SpeechSynthesisVoice | null;
  isNativeMale: boolean;
} {
  const thaiVoices = voices.filter((v) =>
    v.lang.toLowerCase().startsWith('th')
  );
  if (thaiVoices.length === 0) {
    return { voice: null, isNativeMale: false };
  }

  const maleMatch = thaiVoices.find((v) => {
    const nameLower = v.name.toLowerCase();
    return MALE_VOICE_HINTS.some((hint) => nameLower.includes(hint));
  });

  if (maleMatch) {
    return { voice: maleMatch, isNativeMale: true };
  }

  // Fallback to first Thai voice (e.g. iPad Kanya) with lower pitch applied
  return { voice: thaiVoices[0], isNativeMale: false };
}

export function speakThai(
  text: string,
  callbacks?: { onStart?: () => void; onEnd?: () => void }
): void {
  if (!isSpeechSupported()) {
    callbacks?.onEnd?.();
    return;
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'th-TH';

    const voices = window.speechSynthesis.getVoices();
    const { voice, isNativeMale } = pickBestThaiMaleVoice(voices);
    if (voice) {
      utterance.voice = voice;
    }

    // Natural male voice gets a cheerful friendly pitch;
    // fallback female system voice (like iPad default) gets a warmer boyish pitch
    utterance.pitch = isNativeMale ? 1.06 : 0.86;
    utterance.rate = 0.98;

    utterance.onstart = () => {
      callbacks?.onStart?.();
    };
    utterance.onend = () => {
      callbacks?.onEnd?.();
    };
    utterance.onerror = () => {
      callbacks?.onEnd?.();
    };

    window.speechSynthesis.speak(utterance);
  } catch {
    callbacks?.onEnd?.();
  }
}
