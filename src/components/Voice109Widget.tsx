import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Edit3,
  Loader2,
  Mic,
  MicOff,
  Send,
  Volume2,
  X,
} from 'lucide-react';
import {
  createKazakhSpeechPipeline,
  isVoiceAffirmative,
  isVoiceNegative,
  parseKazakhVoiceLocally,
  type SpeechEngineId,
  type Voice109ParsedResult,
} from '../services/kazakhSpeechService.ts';
import type { ComplaintCategory, ComplaintPriority, DepartmentId } from '../types/city.ts';

interface Voice109WidgetProps {
  onSubmitVoiceComplaint: (payload: {
    description: string;
    address: string;
    district: string;
    category: ComplaintCategory;
    priority: ComplaintPriority;
    department: DepartmentId;
  }) => Promise<boolean>;
}

type VoiceStage = 'idle' | 'listening' | 'analyzing' | 'confirm' | 'editing' | 'sent';

export const Voice109Widget: React.FC<Voice109WidgetProps> = ({
  onSubmitVoiceComplaint,
}) => {
  const [engineId, setEngineId] = useState<SpeechEngineId>('web_speech_kk');
  const pipelineRef = useRef(createKazakhSpeechPipeline(engineId));
  const stopListenRef = useRef<(() => void) | null>(null);

  const [stage, setStage] = useState<VoiceStage>('idle');
  const [transcript, setTranscript] = useState('');
  const [micAvailable, setMicAvailable] = useState(() =>
    pipelineRef.current.recognizer.isSupported()
  );
  const [showTextFallback, setShowTextFallback] = useState(() => !micAvailable);
  const [errorHint, setErrorHint] = useState<string | null>(null);
  const [parsed, setParsed] = useState<Voice109ParsedResult | null>(null);
  const [editAddress, setEditAddress] = useState('');
  const [listeningConfirm, setListeningConfirm] = useState(false);

  useEffect(() => {
    pipelineRef.current = createKazakhSpeechPipeline(engineId);
    setMicAvailable(pipelineRef.current.recognizer.isSupported());
  }, [engineId]);

  useEffect(() => {
    return () => {
      stopListenRef.current?.();
      pipelineRef.current.tts.stop();
    };
  }, []);

  const analyzeTranscript = async (rawText: string) => {
    const clean = rawText.trim();
    if (clean.length < 3) {
      setShowTextFallback(true);
      setStage('idle');
      return;
    }

    setStage('analyzing');
    setErrorHint(null);

    let result: Voice109ParsedResult;
    try {
      const res = await fetch('/api/ai/voice-109-parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transcript: clean }),
      });
      if (res.ok) {
        const data = await res.json();
        result = {
          ...data.parsed,
          engineLabel: pipelineRef.current.recognizer.label,
        };
      } else {
        result = parseKazakhVoiceLocally(clean);
      }
    } catch {
      result = parseKazakhVoiceLocally(clean);
    }

    setTranscript(result.normalizedTextKk || clean);
    setEditAddress(result.addressKk);
    setParsed(result);
    setStage('confirm');

    // Speak literary Kazakh response & listen for "Иә" / "Жоқ"
    pipelineRef.current.tts.speak(result.ttsReplyKk, () => {
      if (pipelineRef.current.recognizer.isSupported()) {
        startConfirmationListener(result);
      }
    });
  };

  const startConfirmationListener = (currentParsed: Voice109ParsedResult) => {
    stopListenRef.current?.();
    setListeningConfirm(true);
    stopListenRef.current = pipelineRef.current.recognizer.start({
      onInterim: () => {},
      onFinal: (replyText) => {
        setListeningConfirm(false);
        if (isVoiceAffirmative(replyText)) {
          void handleConfirmSubmit(currentParsed, currentParsed.normalizedTextKk, currentParsed.addressKk);
        } else if (isVoiceNegative(replyText)) {
          setStage('editing');
          setShowTextFallback(true);
        }
      },
      onError: () => {
        setListeningConfirm(false);
      },
      onEnd: () => {
        setListeningConfirm(false);
      },
    });
  };

  const handleStartMic = () => {
    if (!pipelineRef.current.recognizer.isSupported()) {
      setMicAvailable(false);
      setShowTextFallback(true);
      setErrorHint('Микрофон қолжетімсіз');
      return;
    }

    stopListenRef.current?.();
    pipelineRef.current.tts.stop();
    setErrorHint(null);
    setParsed(null);
    setTranscript('');
    setStage('listening');

    let latestText = '';
    stopListenRef.current = pipelineRef.current.recognizer.start({
      onInterim: (txt) => {
        latestText = txt;
        setTranscript(txt);
      },
      onFinal: (txt) => {
        latestText = txt;
        setTranscript(txt);
      },
      onError: (reason) => {
        setShowTextFallback(true);
        if (reason === 'permission') {
          setErrorHint('Микрофонға рұқсат жоқ');
        } else if (reason === 'unsupported') {
          setMicAvailable(false);
          setErrorHint('Микрофон қолжетімсіз');
        } else {
          setErrorHint('Қайта айтыңыз немесе жазыңыз');
        }
        setStage('idle');
      },
      onEnd: () => {
        if (latestText.trim().length >= 3) {
          void analyzeTranscript(latestText);
        } else {
          setStage((prev) => (prev === 'listening' ? 'idle' : prev));
        }
      },
    });
  };

  const handleStopMic = () => {
    stopListenRef.current?.();
    if (transcript.trim().length >= 3) {
      void analyzeTranscript(transcript);
    } else {
      setStage('idle');
    }
  };

  const handleConfirmSubmit = async (
    targetParsed: Voice109ParsedResult,
    descText: string,
    addrText: string
  ) => {
    stopListenRef.current?.();
    pipelineRef.current.tts.stop();
    const ok = await onSubmitVoiceComplaint({
      description: descText,
      address: addrText,
      district: targetParsed.district,
      category: targetParsed.category,
      priority: targetParsed.priority,
      department: targetParsed.department,
    });
    if (ok) {
      setStage('sent');
      pipelineRef.current.tts.speak('Өтінішіңіз 109 қызметіне сәтті жіберілді.');
    }
  };

  return (
    <div className="bg-white text-slate-900 rounded-xl p-4 space-y-3 border border-slate-200 shadow-sm">
      {/* Header & Pluggable Engine Selector */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Mic className="w-4 h-4 text-[#0B4EA2] shrink-0" />
          <h3 className="text-sm font-bold text-slate-900">Дауыспен 109</h3>
        </div>

        <select
          value={engineId}
          onChange={(e) => setEngineId(e.target.value as SpeechEngineId)}
          aria-label="Сөйлеу моделі"
          className="px-2 py-1 text-[11px] font-mono bg-slate-50 text-[#0B4EA2] border border-slate-200 rounded-md"
        >
          <option value="web_speech_kk">Web Speech (kk-KZ)</option>
          <option value="issai_kazakh_asr">ISSAI Kazakh ASR</option>
          <option value="whisper_large_v3">Whisper large-v3</option>
        </select>
      </div>

      {/* Big Microphone Trigger + Manual Fallback Toggle */}
      <div className="flex flex-wrap items-center gap-2">
        {stage === 'listening' ? (
          <button
            type="button"
            onClick={handleStopMic}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold bg-red-600 text-white rounded-lg hover:bg-red-700 animate-pulse"
          >
            <MicOff className="w-4 h-4" />
            Тоқтату
          </button>
        ) : (
          <button
            type="button"
            onClick={handleStartMic}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold bg-[#0B4EA2] text-white rounded-lg hover:bg-[#093D82] transition-colors"
          >
            <Mic className="w-4 h-4" />
            Қазақша айту
          </button>
        )}

        <button
          type="button"
          onClick={() => setShowTextFallback((v) => !v)}
          aria-label="Мәтінмен енгізу"
          className="inline-flex items-center gap-1.5 px-3 py-2.5 text-xs font-semibold bg-slate-50 text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-100"
        >
          <Edit3 className="w-3.5 h-3.5" />
          Мәтін
        </button>
      </div>

      {errorHint && (
        <div className="text-xs text-amber-700 font-medium">{errorHint}</div>
      )}

      {/* Live Speech Transcript */}
      {(transcript || stage === 'listening') && (
        <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 min-h-[42px]">
          {transcript || 'Тыңдап тұрмын...'}
        </div>
      )}

      {stage === 'analyzing' && (
        <div className="flex items-center gap-2 text-xs text-[#0B4EA2]">
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
          Талдауда...
        </div>
      )}

      {/* Fallback or Manual Edit Field */}
      {(showTextFallback || stage === 'editing') && (
        <div className="space-y-2 pt-1">
          <textarea
            rows={2}
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder="Мысалы: Әйтеке би көшесі 45-үй шам жанбайды"
            className="w-full px-3 py-2 text-xs bg-slate-50 text-slate-900 placeholder:text-slate-400 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0B4EA2]"
          />
          {stage === 'editing' && (
            <input
              type="text"
              value={editAddress}
              onChange={(e) => setEditAddress(e.target.value)}
              placeholder="Мекенжай"
              className="w-full px-3 py-1.5 text-xs bg-slate-50 text-slate-900 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0B4EA2]"
            />
          )}
          <button
            type="button"
            onClick={() => void analyzeTranscript(transcript)}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold bg-slate-800 text-white rounded-lg hover:bg-slate-700"
          >
            <Send className="w-3.5 h-3.5" />
            ЖИ талдау
          </button>
        </div>
      )}

      {/* AI Result + Literary Kazakh TTS Reply + Иә/Жоқ */}
      {parsed && (stage === 'confirm' || stage === 'editing') && (
        <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2.5 text-xs">
          <div className="grid grid-cols-3 gap-2">
            <div>
              <div className="text-[10px] text-slate-500">Санат</div>
              <div className="font-semibold text-[#0B4EA2] truncate">{parsed.categoryKk}</div>
            </div>
            <div>
              <div className="text-[10px] text-slate-500">Мекенжай</div>
              <div className="font-semibold text-slate-900 truncate">
                {stage === 'editing' ? editAddress : parsed.addressKk}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-slate-500">Шұғылдығы</div>
              <div
                className={`font-bold ${
                  parsed.urgency === 'Шұғыл' ? 'text-red-600' : 'text-emerald-700'
                }`}
              >
                {parsed.urgency}
              </div>
            </div>
          </div>

          <div className="p-2.5 bg-white rounded border border-slate-200 flex items-start justify-between gap-2">
            <span className="text-slate-800 leading-snug">{parsed.ttsReplyKk}</span>
            <button
              type="button"
              onClick={() => pipelineRef.current.tts.speak(parsed.ttsReplyKk)}
              aria-label="Қайта оқу"
              className="p-1 text-[#0B4EA2] hover:text-[#093D82] shrink-0"
            >
              <Volume2 className="w-4 h-4" />
            </button>
          </div>

          {listeningConfirm && (
            <div className="text-[11px] text-[#0B4EA2] font-mono">
              «Иә» немесе «Жоқ» деңіз...
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setStage('editing');
                setShowTextFallback(true);
              }}
              className="inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold bg-white text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-100"
            >
              <X className="w-3.5 h-3.5" />
              Жоқ (Түзету)
            </button>
            <button
              type="button"
              onClick={() =>
                void handleConfirmSubmit(
                  parsed,
                  transcript,
                  stage === 'editing' ? editAddress : parsed.addressKk
                )
              }
              className="inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold bg-emerald-600 text-white rounded-lg hover:bg-emerald-700"
            >
              <Check className="w-3.5 h-3.5" />
              Иә (Жіберу)
            </button>
          </div>
        </div>
      )}

      {stage === 'sent' && (
        <div className="p-2.5 bg-emerald-950/70 border border-emerald-700 rounded-lg text-xs text-emerald-300 flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          <span>109-ға жіберілді</span>
        </div>
      )}
    </div>
  );
};
