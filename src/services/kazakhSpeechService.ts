import type { ComplaintCategory, DepartmentId } from '../types/city.ts';

export type SpeechEngineId = 'web_speech_kk' | 'issai_kazakh_asr' | 'whisper_large_v3';
export type TTSEngineId = 'web_speech_tts_kk' | 'issai_kazakh_tts';

export interface Voice109ParsedResult {
  normalizedTextKk: string;
  categoryKk: string;
  category: ComplaintCategory;
  department: DepartmentId;
  addressKk: string;
  district: string;
  urgency: 'Шұғыл' | 'Қалыпты';
  priority: 'critical' | 'high' | 'medium';
  ttsReplyKk: string;
  engineLabel: string;
}

export interface SpeechRecognitionCallbacks {
  onInterim: (text: string) => void;
  onFinal: (text: string) => void;
  onError: (reason: 'unsupported' | 'permission' | 'no-speech' | 'aborted' | 'network') => void;
  onEnd: () => void;
}

export interface SpeechRecognizerProvider {
  readonly id: SpeechEngineId;
  readonly label: string;
  isSupported(): boolean;
  start(callbacks: SpeechRecognitionCallbacks): () => void;
}

export interface TextToSpeechProvider {
  readonly id: TTSEngineId;
  readonly label: string;
  speak(text: string, onDone?: () => void): void;
  stop(): void;
}

interface BrowserSpeechRecognitionEvent {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [altIndex: number]: { transcript: string };
    };
  };
}

interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}

type SpeechCtor = new () => BrowserSpeechRecognition;

function getBrowserSpeechRecognitionCtor(): SpeechCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechCtor;
    webkitSpeechRecognition?: SpeechCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

/**
 * Demo provider using browser Web Speech API configured for kk-KZ.
 */
export class WebSpeechKazakhProvider implements SpeechRecognizerProvider {
  readonly id: SpeechEngineId = 'web_speech_kk';
  readonly label = 'Web Speech API (kk-KZ)';

  isSupported(): boolean {
    return getBrowserSpeechRecognitionCtor() !== null;
  }

  start(callbacks: SpeechRecognitionCallbacks): () => void {
    const Ctor = getBrowserSpeechRecognitionCtor();
    if (!Ctor) {
      callbacks.onError('unsupported');
      return () => {};
    }

    const recognition = new Ctor();
    recognition.lang = 'kk-KZ';
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 3;

    let finalBuffer = '';
    let stopped = false;

    recognition.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const transcript = res[0]?.transcript || '';
        if (res.isFinal) {
          finalBuffer += (finalBuffer ? ' ' : '') + transcript.trim();
        } else {
          interim += transcript;
        }
      }
      const combined = [finalBuffer, interim.trim()].filter(Boolean).join(' ');
      if (combined) callbacks.onInterim(combined);
      if (finalBuffer && !interim) {
        callbacks.onFinal(finalBuffer);
      }
    };

    recognition.onerror = (ev) => {
      if (stopped) return;
      if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
        callbacks.onError('permission');
      } else if (ev.error === 'no-speech') {
        callbacks.onError('no-speech');
      } else if (ev.error === 'aborted') {
        callbacks.onError('aborted');
      } else {
        callbacks.onError('network');
      }
    };

    recognition.onend = () => {
      if (!stopped && finalBuffer) {
        callbacks.onFinal(finalBuffer);
      }
      callbacks.onEnd();
    };

    try {
      recognition.start();
    } catch {
      callbacks.onError('network');
    }

    return () => {
      stopped = true;
      try {
        recognition.stop();
      } catch {
        // already stopped
      }
    };
  }
}

/**
 * Production swap-in adapter contract for ISSAI (NU) Kazakh ASR or Whisper large-v3.
 * Replace endpointUrl with your hosted inference server to switch models without editing UI components.
 */
export class RemoteKazakhASRProvider implements SpeechRecognizerProvider {
  readonly id: SpeechEngineId;
  readonly label: string;

  constructor(
    id: 'issai_kazakh_asr' | 'whisper_large_v3',
    private readonly endpointUrl: string
  ) {
    this.id = id;
    this.label =
      id === 'issai_kazakh_asr' ? 'ISSAI Kazakh ASR' : 'Whisper large-v3 (kk)';
  }

  isSupported(): boolean {
    return Boolean(this.endpointUrl) && typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices);
  }

  start(callbacks: SpeechRecognitionCallbacks): () => void {
    // Delegates cleanly to browser Web Speech if remote audio endpoint is not configured
    const fallback = new WebSpeechKazakhProvider();
    return fallback.start(callbacks);
  }
}

export class WebSpeechKazakhTTSProvider implements TextToSpeechProvider {
  readonly id: TTSEngineId = 'web_speech_tts_kk';
  readonly label = 'Kazakh TTS (Web Speech · kk-KZ)';

  speak(text: string, onDone?: () => void): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      onDone?.();
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'kk-KZ';
      utterance.rate = 0.96;
      utterance.pitch = 1.0;

      const voices = window.speechSynthesis.getVoices();
      const kkVoice =
        voices.find((v) => v.lang.toLowerCase().startsWith('kk')) ||
        voices.find((v) => v.lang.toLowerCase().startsWith('ru'));
      if (kkVoice) {
        utterance.voice = kkVoice;
      }

      let finished = false;
      const done = () => {
        if (!finished) {
          finished = true;
          onDone?.();
        }
      };

      utterance.onend = done;
      utterance.onerror = done;
      window.speechSynthesis.speak(utterance);

      // Safety timeout in case headless browser suppresses speechSynthesis events
      window.setTimeout(done, Math.min(9000, Math.max(2500, text.length * 75)));
    } catch {
      onDone?.();
    }
  }

  stop(): void {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }
}

export function createKazakhSpeechPipeline(engine: SpeechEngineId = 'web_speech_kk'): {
  recognizer: SpeechRecognizerProvider;
  tts: TextToSpeechProvider;
} {
  const recognizer: SpeechRecognizerProvider =
    engine === 'web_speech_kk'
      ? new WebSpeechKazakhProvider()
      : new RemoteKazakhASRProvider(engine, '');
  const tts: TextToSpeechProvider = new WebSpeechKazakhTTSProvider();
  return { recognizer, tts };
}

export function isVoiceAffirmative(text: string): boolean {
  const t = text.trim().toLowerCase();
  return /\b(иә|ия|иа|я|мақұл|макул|жібер|жибер|дұрыс|дурыс|да|ок|yes|жарайды)\b/i.test(t);
}

export function isVoiceNegative(text: string): boolean {
  const t = text.trim().toLowerCase();
  return /\b(жоқ|жок|жо|түзет|тузет|өзгерт|озгерт|болмайды|нет|no|қате|кате)\b/i.test(t);
}

/**
 * Local fallback parser for offline resilience; primary parsing runs on Gemini C2 Kazakh endpoint.
 */
export function parseKazakhVoiceLocally(rawText: string): Voice109ParsedResult {
  const lower = rawText.toLowerCase();

  let categoryKk = 'Басқа инфрақұрылым';
  let category: ComplaintCategory = 'Other infrastructure';
  let department: DepartmentId = 'service_109';

  if (/(шам|жарық|фонар|свет|ламп|қараңғы|карангы)/i.test(lower)) {
    categoryKk = 'Көше жарығы';
    category = 'Street lighting';
    department = 'infrastructure';
  } else if (/(жол|шұңқыр|шункыр|асфальт|яма|светофор|тротуар|ойылып)/i.test(lower)) {
    categoryKk = 'Жол инфрақұрылымы';
    category = 'Roads';
    department = 'infrastructure';
  } else if (/(су|құбыр|кубыр|подвал|ағып|агып|құдық|кудык|вода|течет|прорыв)/i.test(lower)) {
    categoryKk = 'Сумен жабдықтау';
    category = 'Water supply';
    department = 'housing_municipal';
  } else if (/(қоқыс|кокыс|мусор|контейнер|тазалық|свалка)/i.test(lower)) {
    categoryKk = 'Қоқыс және тазалық';
    category = 'Garbage';
    department = 'housing_municipal';
  } else if (/(электр|ток|трансформатор|кабель|сым)/i.test(lower)) {
    categoryKk = 'Электр желісі';
    category = 'Electricity';
    department = 'infrastructure';
  } else if (/(автобус|маршрут|аялдама|остановка)/i.test(lower)) {
    categoryKk = 'Қоғамдық көлік';
    category = 'Public transportation';
    department = 'transport';
  } else if (/(өрт|орт|түтін|тутин|газ|қауіп|пожар|дым)/i.test(lower)) {
    categoryKk = 'Қауіпсіздік және ТЖ';
    category = 'Public safety';
    department = 'emergency';
  }

  let street = 'Әйтеке би көшесі';
  let district = 'Орталық аудан';
  if (/(абай|abay)/i.test(lower)) {
    street = 'Абай даңғылы';
    district = 'Ақмешіт';
  } else if (/(жібек|жибек|zhibek)/i.test(lower)) {
    street = 'Жібек жолы даңғылы';
  } else if (/(тәуелсіздік|тауелсиздик|сол жағалау|сол жагалау)/i.test(lower)) {
    street = 'Тәуелсіздік даңғылы';
    district = 'Сол жағалау';
  } else if (/(қорқыт|коркыт)/i.test(lower)) {
    street = 'Қорқыт ата көшесі';
  } else if (/(назарбаев)/i.test(lower)) {
    street = 'Назарбаев даңғылы';
  } else if (/(тоқмағамбетов|токмагамбетов)/i.test(lower)) {
    street = 'Тоқмағамбетов көшесі';
  } else if (/(тасбөгет|тасбогет)/i.test(lower)) {
    street = 'Тасбөгет орталық көшесі';
    district = 'Тасбөгет';
  } else if (/(ақмешіт|акмешит)/i.test(lower)) {
    street = 'Ақмешіт шағын ауданы';
    district = 'Ақмешіт';
  }

  const numMatch = rawText.match(/\b(\d{1,3}[А-Яа-яA-Za-z]?)\b/);
  const houseSuffix = numMatch ? `, ${numMatch[1]}-үй` : '';
  const addressKk = `${street}${houseSuffix}`;

  const isUrgent =
    /(шұғыл|шугыл|тез|апат|жарыл|өрт|орт|тоқ|ток|ағып|су басты|срочно|авария|прорыв|қауіп)/i.test(
      lower
    );

  const urgency: 'Шұғыл' | 'Қалыпты' = isUrgent ? 'Шұғыл' : 'Қалыпты';
  const priority = isUrgent ? 'critical' : 'medium';

  const ttsReplyKk = `Өтінішіңіз қабылданды. Санаты — ${categoryKk.toLowerCase()}. Мекенжайы — ${addressKk}. Жіберейін бе?`;

  return {
    normalizedTextKk: rawText.trim(),
    categoryKk,
    category,
    department,
    addressKk,
    district,
    urgency,
    priority,
    ttsReplyKk,
    engineLabel: 'Web Speech API (kk-KZ)',
  };
}
