import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, Send, X, User, Trash2 } from 'lucide-react';
import { api } from '../../lib/api.ts';
import { IUtsav } from '../../types.ts';
import { MandairyLogo, MandairyLogoLoader } from '../common/MandairyLogoLoader.tsx';

interface AiAssistantDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeUtsav: IUtsav | null;
}

interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
}

export const AiAssistantDrawer: React.FC<AiAssistantDrawerProps> = ({
  isOpen,
  onClose,
  activeUtsav,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'init-1',
      sender: 'ai',
      text: `नमस्कार! मी तुमचा **Mandairy AI सहाय्यक** आहे. मंडळाचा जमा-खर्च, शिल्लक रक्कम, देणगीदारांचे हिशोब किंवा WhatsApp पावती मेसेज तयार करण्यासाठी मला विचारा.`,
      timestamp: new Date().toISOString(),
    },
  ]);
  const [inputQuery, setInputQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen]);

  const QUICK_PROMPTS = [
    'ह्या वर्षीची एकूण जमा, खर्च व शिल्लक किती आहे?',
    'देणगीदारांसाठी WhatsApp वर पाठवण्यासाठी मराठीत आभार संदेश तयार करा.',
    'मंडळाचा सर्वात मोठा खर्च कोणत्या विभागात झाला आहे?',
    'How do I issue a quick digital receipt?',
  ];

  const handleSend = async (queryText?: string) => {
    const textToSend = queryText || inputQuery;
    if (!textToSend.trim() || isLoading) return;

    const userMsg: ChatMessage = {
      id: 'u-' + Date.now(),
      sender: 'user',
      text: textToSend.trim(),
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputQuery('');
    setIsLoading(true);

    try {
      const res = await api.askAi({
        query: textToSend.trim(),
        utsavId: activeUtsav?.id,
      });

      const aiMsg: ChatMessage = {
        id: 'ai-' + Date.now(),
        sender: 'ai',
        text: res.answer,
        timestamp: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, aiMsg]);
    } catch {
      const errorMsg: ChatMessage = {
        id: 'ai-err-' + Date.now(),
        sender: 'ai',
        text: 'क्षमस्व, काही तांत्रिक अडचण आली आहे. कृपया थोड्या वेळाने पुन्हा प्रयत्न करा.',
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-end bg-[#0D0E10]/50 backdrop-blur-xs">
      <div className="relative flex h-full w-full max-w-lg flex-col justify-between bg-white shadow-2xl border-l border-slate-200">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 bg-[#0D0E10] px-6 py-4 text-white">
          <div className="flex items-center gap-3">
            <MandairyLogo className="h-10 w-10 shrink-0 rounded-sm" />
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="text-sm font-extrabold font-heading leading-tight">Mandairy AI Assistant</h3>
                <Sparkles className="h-3.5 w-3.5 text-[#D2F801]" />
              </div>
              <p className="text-[11px] text-slate-400">Smart hisab query &amp; receipt generator</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setMessages([
                  {
                    id: 'init-reset',
                    sender: 'ai',
                    text: 'चॅट रीसेट झाले आहे. मी तुम्हाला काय मदत करू?',
                    timestamp: new Date().toISOString(),
                  },
                ])
              }
              className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
              title="Clear chat"
            >
              <Trash2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Chat History Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#F8FAFC]">
          {messages.map((msg) => {
            const isAi = msg.sender === 'ai';
            return (
              <div
                key={msg.id}
                className={`flex gap-3 ${isAi ? 'justify-start' : 'justify-end'}`}
              >
                {isAi && (
                  <MandairyLogo className="h-9 w-9 shrink-0 rounded-full" />
                )}

                <div
                  className={`max-w-[82%] rounded-2xl p-3.5 text-xs leading-relaxed ${
                    isAi
                      ? 'border border-slate-200 bg-white text-[#0D0E10]'
                      : 'bg-[#0D0E10] text-white'
                  }`}
                >
                  <p className="whitespace-pre-wrap">{msg.text}</p>
                  <span
                    className={`mt-1.5 block text-[9px] tabular-nums ${
                      isAi ? 'text-slate-400' : 'text-slate-400 text-right'
                    }`}
                  >
                    {new Date(msg.timestamp).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>

                {!isAi && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#D2F801] border border-[#BFE200] text-[#0D0E10] font-bold">
                    <User className="h-4 w-4" />
                  </div>
                )}
              </div>
            );
          })}

          {isLoading && (
            <div className="flex items-center gap-3 bg-white px-4 py-3 rounded-2xl border border-slate-200 w-fit">
              <MandairyLogoLoader size="sm" label="" />
              <span className="text-xs font-medium text-slate-600">Analyzing hisab books...</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Quick Suggestion Chips */}
        <div className="border-t border-slate-200 bg-white p-2.5">
          <div className="flex gap-1.5 overflow-x-auto pb-1 text-[11px]">
            {QUICK_PROMPTS.map((prompt, idx) => (
              <button
                type="button"
                key={idx}
                onClick={() => handleSend(prompt)}
                disabled={isLoading}
                className="whitespace-nowrap rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-slate-700 hover:bg-slate-100 hover:border-[#0D0E10] transition-colors cursor-pointer"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>

        {/* Input Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="border-t border-slate-200 bg-white p-4 flex items-center gap-2"
        >
          <input
            type="text"
            value={inputQuery}
            onChange={(e) => setInputQuery(e.target.value)}
            placeholder="Type hisab question in Marathi or English..."
            className="flex-1 rounded-lg border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-xs text-[#0D0E10] focus:border-[#0D0E10] focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={!inputQuery.trim() || isLoading}
            className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#D2F801] border border-[#BFE200] text-[#0D0E10] hover:bg-[#C3E800] disabled:opacity-50 transition-colors cursor-pointer"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
