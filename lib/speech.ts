import { IdeaCard } from './types';

interface NarrationOptions {
  articleId: number;
  card: IdeaCard;
  playbackRate?: number;
  onStart?: () => void;
  onEnd?: () => void;
}

let activeToken = 0;
let activeAudio: HTMLAudioElement | null = null;
let activeOnEnd: (() => void) | null = null;
let manifestCache: Set<string> | null = null;
let manifestPromise: Promise<Set<string>> | null = null;

async function getAudioManifest(): Promise<Set<string>> {
  if (manifestCache) return manifestCache;
  if (manifestPromise) return manifestPromise;

  manifestPromise = fetch('/audio/manifest.json')
    .then(async (res) => {
      if (!res.ok) return new Set<string>();
      const data = (await res.json()) as { ids?: unknown };
      const ids = Array.isArray(data?.ids)
        ? data.ids.filter((id): id is string => typeof id === 'string')
        : [];
      manifestCache = new Set(ids);
      return manifestCache;
    })
    .catch(() => new Set<string>());

  return manifestPromise;
}

function formatTakeawayForSpeech(raw: string): string {
  return raw
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^Takeaway\s*:\s*/i, "Here's the big takeaway: ")
    .replace(/^Mental\s+Model\s*:\s*/i, 'Think of it this way: ');
}

function scoreVoice(voice: SpeechSynthesisVoice): number {
  const lang = (voice.lang || '').toLowerCase();
  if (!lang.startsWith('en')) return -100;

  const name = (voice.name || '').toLowerCase();
  let score = 0;

  if (lang === 'en-us') score += 8;
  else if (lang === 'en-gb') score += 6;
  else score += 3;

  if (name.includes('natural')) score += 40;
  if (name.includes('online')) score += 30;
  if (name.includes('neural')) score += 30;
  if (name.includes('enhanced') || name.includes('premium')) score += 25;
  if (name.includes('google us english') || name.includes('google uk english')) score += 24;
  if (name.includes('ava') || name.includes('andrew') || name.includes('emma') || name.includes('jenny') || name.includes('aria')) score += 16;
  if (name.includes('samantha') || name.includes('daniel') || name.includes('karen') || name.includes('siri')) score += 12;

  const roboticNames = ['espeak', 'fred', 'albert', 'zarvox', 'bubbles', 'bells', 'cellos', 'bad news', 'good news', 'trinoids', 'whisper'];
  if (roboticNames.some((r) => name.includes(r))) score -= 50;

  if (!voice.localService) score += 5;

  return score;
}

function pickBestEnglishVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  let best: SpeechSynthesisVoice | null = null;
  let bestScore = -999;

  for (const voice of voices) {
    const s = scoreVoice(voice);
    if (s > bestScore) {
      bestScore = s;
      best = voice;
    }
  }

  return bestScore > -50 ? best : null;
}

function speakWithBrowserFallback(
  card: IdeaCard,
  playbackRate: number,
  token: number,
  onEnd?: () => void
): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false;
  }

  const titleText = card.title.trim().replace(/[.!?]+$/, '');
  const insightText = card.insight.replace(/\s+/g, ' ').trim();
  const takeawayText = formatTakeawayForSpeech(card.key_takeaway);

  const segments = [
    { text: `${titleText}.`, pitch: 1.07, rate: Math.min(1.5, 1.04 * playbackRate) },
    { text: insightText, pitch: 1.01, rate: Math.min(1.5, 1.08 * playbackRate) },
    { text: takeawayText, pitch: 1.05, rate: Math.min(1.5, 1.03 * playbackRate) },
  ].filter((seg) => seg.text.length > 0);

  if (segments.length === 0) return false;

  const chosenVoice = pickBestEnglishVoice();
  window.speechSynthesis.cancel();

  const speakNext = (idx: number) => {
    if (token !== activeToken) return;
    if (idx >= segments.length) {
      if (activeToken === token) {
        activeOnEnd = null;
      }
      onEnd?.();
      return;
    }

    const seg = segments[idx];
    const utterance = new SpeechSynthesisUtterance(seg.text);
    if (chosenVoice) {
      utterance.voice = chosenVoice;
      utterance.lang = chosenVoice.lang;
    }
    utterance.pitch = seg.pitch;
    utterance.rate = seg.rate;
    utterance.onend = () => speakNext(idx + 1);
    utterance.onerror = () => {
      if (token === activeToken) {
        activeOnEnd = null;
        onEnd?.();
      }
    };

    window.speechSynthesis.speak(utterance);
  };

  speakNext(0);
  return true;
}

export function stopNarration(token?: number): void {
  if (token !== undefined && token !== activeToken) return;

  activeToken += 1;

  if (activeAudio) {
    activeAudio.pause();
    activeAudio.src = '';
    activeAudio = null;
  }

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }

  const prevOnEnd = activeOnEnd;
  activeOnEnd = null;
  prevOnEnd?.();
}

export function playCardNarration({
  articleId,
  card,
  playbackRate = 1,
  onStart,
  onEnd,
}: NarrationOptions): number {
  stopNarration();

  const token = ++activeToken;
  activeOnEnd = onEnd ?? null;
  onStart?.();

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.getVoices();
  }

  void (async () => {
    const clipId = `${articleId}-${card.card_number}`;
    const manifest = await getAudioManifest();
    if (token !== activeToken) return;

    if (manifest.has(clipId) && typeof Audio !== 'undefined') {
      const audio = new Audio(`/audio/${clipId}.mp3`);
      audio.playbackRate = playbackRate;
      activeAudio = audio;

      audio.onended = () => {
        if (token !== activeToken) return;
        activeAudio = null;
        activeOnEnd = null;
        onEnd?.();
      };

      audio.onerror = () => {
        if (token !== activeToken) return;
        activeAudio = null;
        const started = speakWithBrowserFallback(card, playbackRate, token, onEnd);
        if (!started) {
          activeOnEnd = null;
          onEnd?.();
        }
      };

      try {
        await audio.play();
        return;
      } catch {
        if (token !== activeToken) return;
        activeAudio = null;
      }
    }

    const started = speakWithBrowserFallback(card, playbackRate, token, onEnd);
    if (!started && token === activeToken) {
      activeOnEnd = null;
      onEnd?.();
    }
  })();

  return token;
}
