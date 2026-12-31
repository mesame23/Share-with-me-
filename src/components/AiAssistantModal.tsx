import React, { useState } from 'react';
import { Bot, Send, X } from 'lucide-react';
import { UserProfile } from '../types';

interface AiAssistantModalProps {
  open: boolean;
  onClose: () => void;
  userProfile: UserProfile;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

export const AiAssistantModal: React.FC<AiAssistantModalProps> = ({
  open,
  onClose,
  userProfile,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: `أهلاً بك ${userProfile.displayName}. أنا مساعد Share with me الذكي. أستطيع مساعدتك في كتابة منشورات فاخرة، اقتراح أفكار للفيديوهات القصيرة، صقل سيرتك الذاتية، أو تجهيز مبررات طلب التوثيق.`,
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  const quickPrompts = [
    'اقترح لي فكرة منشور فاخر لرفع التفاعل',
    'كيف أرفع مستواي بسرعة في المنصة؟',
    'ساعدني في كتابة وصف لطلب توثيق صانع ألعاب',
  ];

  const sendMessage = async (textToSend?: string) => {
    const content = (textToSend ?? input).trim();
    if (!content || loading) return;

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: content,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: content,
          context: `الاسم: ${userProfile.displayName}، المستوى: ${userProfile.level}، نقاط XP: ${userProfile.xp}`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'حدث خطأ في الاتصال بالمساعد.');
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          text: data.reply || 'تمت المعالجة.',
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e_${Date.now()}`,
          role: 'assistant',
          text: err instanceof Error ? err.message : 'تعذر الوصول للمساعد الذكي الآن.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div className="obsidian-surface w-full sm:max-w-lg h-[82vh] sm:h-[600px] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#D4AF37]/20">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full border border-[#D4AF37]/50 bg-[#D4AF37]/10 flex items-center justify-center text-[#F5D061]">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#F5D061]">مساعد الذكاء الاصطناعي</h3>
              <p className="text-xs text-[#948973]">صياغة المحتوى وتطوير الحساب</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="إغلاق المساعد الذكي"
            className="p-2 text-[#CFC4AD] hover:text-[#F5D061] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === 'user' ? 'justify-start' : 'justify-end'}`}
            >
              <div
                className={`max-w-[85%] px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-[#D4AF37]/15 border border-[#D4AF37]/35 text-[#F7F1E3]'
                    : 'bg-[#15120D] border border-[#D4AF37]/15 text-[#E5DAC3]'
                }`}
              >
                {msg.text}
              </div>
            </div>
          ))}
          {loading ? (
            <div className="text-xs text-[#EDD078] text-left">جاري الصياغة...</div>
          ) : null}
        </div>

        {/* Quick Prompts */}
        <div className="px-5 pb-2 flex gap-2 overflow-x-auto no-scrollbar">
          {quickPrompts.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => void sendMessage(prompt)}
              className="shrink-0 text-xs px-3 py-1.5 bg-[#19150F] hover:bg-[#231D14] border border-[#D4AF37]/25 text-[#CFC4AD] hover:text-[#F5D061] transition-colors cursor-pointer whitespace-nowrap"
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage();
          }}
          className="p-4 border-t border-[#D4AF37]/20 flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="اطلب فكرة منشور أو نصيحة لرفع مستواك..."
            className="flex-1 bg-[#14110C] border border-[#D4AF37]/30 px-4 py-2.5 text-sm text-[#F7F1E3] placeholder-[#948973] focus:outline-none focus:border-[#EDD078]"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="gold-btn px-4 py-2.5 text-sm inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            إرسال
          </button>
        </form>
      </div>
    </div>
  );
};
