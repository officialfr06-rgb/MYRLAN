import React, { useState, useEffect, useRef } from 'react';
import { X, Send, MessageCircle } from 'lucide-react';
import { useShop } from '../context/ShopContext';

export const CustomerSupportChat: React.FC = () => {
  const {
    chatMessages,
    sendChatMessage,
    isChatOpen,
    setIsChatOpen,
    currentUser,
    compareList,
    isCompareOpen
  } = useShop();
  const [inputText, setInputText] = useState('');
  const [guestName, setGuestName] = useState(() => localStorage.getItem('myrlan_chat_guest_name') || '');
  const [seenCount, setSeenCount] = useState<number>(() => chatMessages.length);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isChatOpen) {
      setSeenCount(chatMessages.length);
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages, isChatOpen]);

  useEffect(() => {
    if (!isChatOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsChatOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isChatOpen, setIsChatOpen]);

  const unreadPharmacistCount = !isChatOpen
    ? chatMessages
        .slice(seenCount)
        .filter(m => m.sender === 'pharmacist' || m.sender === 'bot').length
    : 0;

  const isCompareBarVisible = compareList.length > 0 && !isCompareOpen;

  if (!isChatOpen) {
    return (
      <button
        type="button"
        onClick={() => setIsChatOpen(true)}
        aria-label="Ouvrir le tchat avec notre conseillère"
        title="Ouvrir le tchat conseil"
        className={`fixed right-4 sm:right-6 z-40 h-12 sm:h-12 w-12 sm:w-auto sm:px-4 rounded-full sm:rounded-2xl bg-blue-900 hover:bg-blue-800 text-white border border-blue-800 shadow-lg hover:shadow-xl inline-flex items-center justify-center gap-2.5 transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 print:hidden ${
          isCompareBarVisible ? 'bottom-20 sm:bottom-24' : 'bottom-4 sm:bottom-6'
        }`}
      >
        <MessageCircle className="w-5 h-5 shrink-0" />
        <span className="hidden sm:inline text-xs font-bold whitespace-nowrap shrink-0">
          Tchat conseil
        </span>
        {unreadPharmacistCount > 0 && (
          <span
            aria-label={`${unreadPharmacistCount} nouveau(x) message(s)`}
            className="absolute -top-1.5 -right-1.5 sm:static min-w-5 h-5 px-1.5 rounded-full bg-emerald-500 text-white text-[11px] font-bold inline-flex items-center justify-center tabular-nums"
          >
            {unreadPharmacistCount}
          </span>
        )}
      </button>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    if (!currentUser && guestName.trim()) {
      localStorage.setItem('myrlan_chat_guest_name', guestName.trim());
    }
    const textToSend = inputText;
    setInputText('');
    await sendChatMessage(textToSend, 'user', {
      visitorName: currentUser?.name || guestName.trim() || undefined,
      visitorEmail: currentUser?.email || undefined
    });
  };

  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-slate-950/25 sm:bg-slate-950/15 backdrop-blur-[1px] touch-none"
        onClick={() => setIsChatOpen(false)}
        aria-hidden="true"
      />
      <div className="fixed bottom-3 left-3 right-3 sm:left-auto sm:bottom-6 sm:right-6 z-50 sm:w-full sm:max-w-md bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-gray-200 overflow-hidden flex flex-col h-[min(540px,calc(100dvh-1.5rem))] animate-in slide-in-from-bottom-4 duration-300">

      {/* Header */}
      <div className="p-4 bg-blue-900 text-white flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-10 h-10 rounded-full bg-blue-700 flex items-center justify-center font-bold text-amber-300">
              👩‍⚕️
            </div>
            <span className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-400 rounded-full ring-2 ring-blue-900"></span>
          </div>
          <div>
            <h3 className="font-bold text-sm">Claire • Conseillère Parapharmacie</h3>
            <p className="text-[10px] text-blue-200">Tchat direct avec Myrlan Parapharmacie</p>
          </div>
        </div>
        <button
          onClick={() => setIsChatOpen(false)}
          className="p-1.5 text-blue-200 hover:text-white rounded-full transition-colors"
          aria-label="Fermer le tchat"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Optional Guest Identification */}
      {!currentUser && (
        <div className="px-4 py-2 bg-blue-50/70 border-b border-blue-100 flex items-center gap-2 shrink-0">
          <input
            type="text"
            value={guestName}
            onChange={(e) => setGuestName(e.target.value)}
            placeholder="Votre prénom / nom (optionnel)..."
            className="w-full px-3 py-1.5 bg-white border border-blue-200/80 rounded-lg text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
          />
        </div>
      )}

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto overscroll-contain p-4 space-y-3 bg-gray-50/50">
        <div className="text-center py-1">
          <span className="text-[10px] font-semibold text-gray-400 bg-gray-200/60 px-3 py-1 rounded-full">
            Échange sécurisé &amp; confidentiel
          </span>
        </div>

        {chatMessages.map(msg => (
          <div
            key={msg.id}
            className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div className={`max-w-[82%] rounded-2xl px-4 py-3 text-xs leading-relaxed ${
              msg.sender === 'user'
                ? 'bg-blue-600 text-white rounded-br-xs'
                : msg.sender === 'bot'
                  ? 'bg-blue-50 text-blue-950 border border-blue-200/80 rounded-bl-xs'
                  : 'bg-white text-gray-800 border border-gray-200/80 shadow-xs rounded-bl-xs'
            }`}>
              <div className="font-bold mb-0.5 text-[10px] opacity-80">
                {msg.sender === 'user'
                  ? 'Vous'
                  : msg.sender === 'bot'
                    ? (msg.senderName || 'Assistant Myrlan')
                    : (msg.senderName || 'Claire (Conseillère Myrlan)')}
              </div>
              <p className="whitespace-pre-wrap">{msg.text}</p>
              <div className="text-[9px] text-right mt-1 opacity-70">
                {msg.timestamp}
              </div>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Form */}
      <form onSubmit={handleSubmit} className="p-3 bg-white border-t border-gray-100 flex gap-2 shrink-0">
        <input
          type="text"
          placeholder="Posez votre question à notre conseiller..."
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          className="flex-1 min-w-0 px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-full text-xs text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <button
          type="submit"
          className="p-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-full transition-colors shadow-md shrink-0"
          aria-label="Envoyer"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>

    </div>
    </>
  );
};
