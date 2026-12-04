import React, { useState } from 'react';
import { Bot, Send, Sparkles, X } from 'lucide-react';
import type { AssistantMessage, Language, UserRole } from '../types/city.ts';
import { UI_COPY } from '../i18n/translations.ts';

interface AIAssistantDrawerProps {
  language: Language;
  role: UserRole;
}

const QUICK_PROMPTS: Record<Language, string[]> = {
  kk: [
    'Қорқыт Ата кешеніне қалай баруға болады?',
    'Т/Ж вокзалынан Сол жағалауға қай автобус барады?',
    'Көше шамы жанбай тұрғаны туралы 109 өтініш жазып бер',
  ],
  ru: [
    'Составь маршрут на 1 день: Кызылорда и Коркыт Ата',
    'Какой автобус идет от Ж/Д вокзала на Левый берег?',
    'Как проверить статус заявки 109 и уровень Сырдарьи?',
  ],
  en: [
    'Plan a 2-day Kyzylorda + Korkyt Ata & Baikonur itinerary',
    'Which bus connects Korkyt Ata Airport to Central Square?',
    'Help me draft a 109 report for a water pipe leak',
  ],
};

export const AIAssistantDrawer: React.FC<AIAssistantDrawerProps> = ({ language, role }) => {
  const copy = UI_COPY[language];
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [messages, setMessages] = useState<AssistantMessage[]>([
    {
      role: 'assistant',
      content:
        language === 'kk'
          ? 'Сәлеметсіз бе! Мен QYZYLORDA SMART AI көмекшісімін. Қала бағыттары, туризм, 109 өтініштер немесе төтенше хабарламалар бойынша сұраңыз.'
          : language === 'ru'
            ? 'Здравствуйте! Я ассистент QYZYLORDA SMART AI. Помогу с маршрутами, туризмом по Кызылорде и Байконуру, заявками 109 и статусом ЧС.'
            : 'Hello! I am QYZYLORDA SMART AI. Ask about Kyzylorda bus routes, tourist itineraries to Korkyt Ata or Baikonur, 109 reports, or Syr Darya alerts.',
      timestamp: new Date().toISOString(),
    },
  ]);

  const sendMessage = async (textToSend?: string) => {
    const content = (textToSend ?? input).trim();
    if (!content || loading) return;

    const userMsg: AssistantMessage = {
      role: 'user',
      content,
      timestamp: new Date().toISOString(),
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: content,
          history: nextHistory,
          language,
          role,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Assistant service unavailable');
      }
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: data.reply,
          timestamp: new Date().toISOString(),
        },
      ]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to reach AI service.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="fixed bottom-5 right-5 z-[800] inline-flex items-center gap-2.5 px-4 py-3 text-sm font-semibold text-white bg-[#0B4EA2] border border-[#093D82] rounded-xl shadow-lg hover:bg-[#093D82] transition-colors"
        >
          <Sparkles className="w-4 h-4 text-sky-200" />
          <span className="whitespace-nowrap">{copy.actions.askAi}</span>
        </button>
      )}

      {open && (
        <div className="fixed bottom-5 right-5 z-[850] w-[390px] max-w-[calc(100vw-2rem)] h-[540px] max-h-[calc(100vh-3rem)] bg-white border border-slate-200 rounded-xl shadow-2xl flex flex-col overflow-hidden">
          <div className="h-1 bg-gradient-to-r from-[#0077C8] via-[#0B4EA2] to-[#C8962E]" />
          <div className="px-4 py-3.5 bg-white border-b border-slate-200 text-slate-900 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#0B4EA2] flex items-center justify-center">
                <Bot className="w-4 h-4 text-white" />
              </div>
              <div>
                <div className="text-sm font-semibold text-slate-900">QYZYLORDA SMART AI</div>
                <div className="text-[11px] text-slate-500">
                  KK · RU · EN Multilingual Assistant
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close AI assistant"
              className="text-slate-400 hover:text-slate-700"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50">
            {messages.map((msg, i) => (
              <div
                key={`${msg.timestamp}-${i}`}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] px-3.5 py-2.5 rounded-xl text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-[#0B4EA2] text-white'
                      : 'bg-white border border-slate-200 text-slate-800'
                  }`}
                >
                  {msg.content}
                </div>
              </div>
            ))}

            {loading && (
              <div className="text-xs text-slate-500 px-2">Generating response...</div>
            )}
            {errorMsg && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
                {errorMsg}
              </div>
            )}
          </div>

          {/* Quick prompts */}
          <div className="px-3 py-2 bg-white border-t border-slate-100 flex gap-1.5 overflow-x-auto">
            {QUICK_PROMPTS[language].map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendMessage(q)}
                className="px-2.5 py-1.5 text-[11px] font-medium bg-slate-100 text-slate-700 rounded-md hover:bg-cyan-50 hover:text-cyan-900 whitespace-nowrap shrink-0 transition-colors"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-3 bg-white border-t border-slate-200 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                language === 'kk'
                  ? 'Сұрағыңызды жазыңыз...'
                  : language === 'ru'
                    ? 'Задайте вопрос о городе...'
                    : 'Ask about routes, 109, or tourism...'
              }
              className="flex-1 px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-cyan-600"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="p-2.5 text-white bg-cyan-600 rounded-lg hover:bg-cyan-700 disabled:opacity-50 transition-colors"
              aria-label="Send message"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
};
