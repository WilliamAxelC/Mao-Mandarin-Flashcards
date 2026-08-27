import React, { useState, useRef, useEffect } from 'react';
import { Card, HSK_LEVELS, HSKLevel } from '@mao/shared';
import { api } from '../lib/api';
import { MaoMascot } from '../components/MaoMascot';
import { AudioButton } from '../components/AudioButton';
import { useApp } from '../context/AppContext';
import {
  Send,
  Sparkles,
  Bot,
  User as UserIcon,
  Trash2,
  Square,
  BookOpen,
  HelpCircle,
  Lightbulb,
  X,
  Volume2,
} from 'lucide-react';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  referencedCard?: Card | null;
}

interface AIChatTutorProps {
  initialCard?: Card | null;
  onClose?: () => void;
  isModal?: boolean;
}

const QUICK_PROMPTS = [
  {
    icon: Lightbulb,
    title: 'Explain Grammar',
    prompt: 'Can you break down the grammar structure, word order rules, and common mistakes in simple terms?',
  },
  {
    icon: BookOpen,
    title: '3 Natural Examples',
    prompt: 'Provide 3 natural daily conversational example sentences with Unicode pinyin and translations.',
  },
  {
    icon: HelpCircle,
    title: '会 vs 能 vs 可以',
    prompt: 'What is the exact distinction between 会 (huì), 能 (néng), and 可以 (kěyǐ) with practical examples?',
  },
  {
    icon: Sparkles,
    title: 'Character Radical Mnemonic',
    prompt: 'Break this character into its radical components (部首) and provide an unforgettable visual mnemonic story.',
  },
];

// Interactive Hanzi Hover Tokenizer Component
const HanziHoverToken: React.FC<{
  text: string;
  targetLang: 'en' | 'id';
}> = ({ text, targetLang }) => {
  const [isHovered, setIsHovered] = useState(false);
  const [hoverData, setHoverData] = useState<{ pinyin: string; meaning: string } | null>(null);

  const handleMouseEnter = async () => {
    setIsHovered(true);
    if (!hoverData) {
      try {
        const cardsList = await api.getCards({ search: text });
        if (cardsList.length > 0) {
          const c = cardsList[0];
          setHoverData({
            pinyin: c.pinyin,
            meaning: targetLang === 'id' ? c.meaning_id : c.meaning_en,
          });
        } else {
          setHoverData({
            pinyin: 'Hànyǔ cíhuì',
            meaning: 'Chinese phrase / character',
          });
        }
      } catch {
        setHoverData({
          pinyin: 'Hànyǔ',
          meaning: 'Chinese expression',
        });
      }
    }
  };

  return (
    <span
      className="relative inline-block group font-chinese font-bold text-temple-red-700 dark:text-temple-red-400 underline decoration-temple-gold-500/50 underline-offset-4 decoration-dashed hover:decoration-solid hover:bg-temple-gold-500/10 rounded px-0.5 cursor-pointer transition-colors"
      onMouseEnter={handleMouseEnter}
      onClick={handleMouseEnter}
      onMouseLeave={() => setIsHovered(false)}
    >
      {text}

      {/* Floating Hover Tooltip Popup */}
      {isHovered && (
        <span
          className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 p-2.5 rounded-2xl bg-temple-paper-50 dark:bg-temple-night-900 border-2 border-temple-gold-500/40 dark:border-temple-gold-500/30 shadow-xl z-50 pointer-events-auto text-left font-sans text-xs space-y-1 animate-fadeIn"
          onClick={(e) => e.stopPropagation()}
        >
          <span className="flex items-center justify-between gap-1 pb-1 border-b border-temple-paper-200 dark:border-temple-night-800">
            <span className="font-chinese font-black text-base text-temple-paper-950 dark:text-temple-night-50">
              {text}
            </span>
            <AudioButton text={text} size="sm" variant="subtle" />
          </span>

          {hoverData && (
            <>
              <span className="block text-[11px] font-semibold text-temple-gold-700 dark:text-temple-gold-400">
                {hoverData.pinyin}
              </span>
              <span className="block text-[10px] text-temple-paper-600 dark:text-temple-night-300 line-clamp-2">
                {hoverData.meaning}
              </span>
            </>
          )}

          {/* Tooltip Arrow */}
          <span className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-temple-gold-500/40" />
        </span>
      )}
    </span>
  );
};

// Markdown & Chinese Hanzi Tokenizer Parser
const MarkdownWithHanziHover: React.FC<{ content: string; targetLang: 'en' | 'id' }> = ({
  content,
  targetLang,
}) => {
  // Strip any raw markdown headings to enforce no-heading policy
  const cleanContent = content.replace(/^#{1,6}\s+(.*)$/gm, '**$1**');

  const lines = cleanContent.split('\n');

  return (
    <div className="space-y-2 leading-relaxed text-xs sm:text-sm">
      {lines.map((line, lineIdx) => {
        if (!line.trim()) return <div key={lineIdx} className="h-1.5" />;

        // Check if blockquote
        const isBlockquote = line.startsWith('>');
        const textContent = isBlockquote ? line.replace(/^>\s*/, '') : line;

        // Split line into Chinese and Non-Chinese segments
        const regex = /([\u4e00-\u9fa5]{1,6})/g;
        const parts = textContent.split(regex);

        const renderedLine = parts.map((part, partIdx) => {
          if (/^[\u4e00-\u9fa5]{1,6}$/.test(part)) {
            return (
              <HanziHoverToken
                key={partIdx}
                text={part}
                targetLang={targetLang}
              />
            );
          }

          // Render bold and italic inline segments
          return <span key={partIdx}>{part}</span>;
        });

        if (isBlockquote) {
          return (
            <blockquote
              key={lineIdx}
              className="pl-3 border-l-2 border-temple-gold-500/60 my-1 italic text-temple-paper-700 dark:text-temple-night-300 bg-temple-gold-500/5 py-1 rounded-r-lg"
            >
              {renderedLine}
            </blockquote>
          );
        }

        return <div key={lineIdx}>{renderedLine}</div>;
      })}
    </div>
  );
};

export const AIChatTutor: React.FC<AIChatTutorProps> = ({
  initialCard = null,
  onClose,
  isModal = false,
}) => {
  const { settings, showToast } = useApp();
  const [hskLevel, setHskLevel] = useState<HSKLevel>(initialCard?.hsk_level || 1);
  const [activeCard, setActiveCard] = useState<Card | null>(initialCard);
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome',
      role: 'assistant',
      content: initialCard
        ? `**🐱 你好！I am Mao Lao Shi (猫老师).**\n\nLet us explore **${initialCard.character}** (${initialCard.pinyin}) together in our temple study! What aspect would you like to master today?`
        : `**🐱 你好！Welcome to the Mandarin Sanctuary with Teacher Mao (猫老师).**\n\nI can elucidate grammar patterns, radical mnemonics, tone distinctions, or practice real-world dialogues with you. Hover over any Chinese characters in my responses for instant pronunciation and lookup! 🐾`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      referencedCard: initialCard,
    },
  ]);

  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isStreaming]);

  const handleSend = async (customPrompt?: string) => {
    const text = (customPrompt || input).trim();
    if (!text || isStreaming) return;

    const userMsgId = `user-${Date.now()}`;
    const assistantMsgId = `asst-${Date.now()}`;

    const userMsg: ChatMessage = {
      id: userMsgId,
      role: 'user',
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      referencedCard: activeCard,
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsStreaming(true);

    // Placeholder assistant message
    setMessages(prev => [
      ...prev,
      {
        id: assistantMsgId,
        role: 'assistant',
        content: '',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        referencedCard: activeCard,
      },
    ]);

    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    try {
      await api.streamChat(
        text,
        hskLevel,
        activeCard,
        (token) => {
          setMessages(prev =>
            prev.map(m =>
              m.id === assistantMsgId ? { ...m, content: m.content + token } : m
            )
          );
        },
        abortController.signal
      );
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        showToast('Failed to complete AI response', 'error');
      }
    } finally {
      setIsStreaming(false);
      abortControllerRef.current = null;
    }
  };

  const handleStop = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      setIsStreaming(false);
      showToast('AI response paused', 'info');
    }
  };

  const handleClear = () => {
    setMessages([
      {
        id: 'welcome-reset',
        role: 'assistant',
        content: `**🐱 Sanctuary parchment refreshed! Ready for new scrolls and questions, meow! 🐾**`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  };

  // Helper to extract Chinese phrases from markdown for quick audio pronunciation
  const extractChineseSnippets = (text: string): string[] => {
    const matches = text.match(/[\u4e00-\u9fa5]{2,}/g);
    return matches ? Array.from(new Set(matches)).slice(0, 3) : [];
  };

  return (
    <div
      className={`flex flex-col w-full max-w-4xl mx-auto temple-card rounded-3xl overflow-hidden animate-fadeIn ${
        isModal ? 'h-[85dvh]' : 'h-[calc(100dvh-10rem)] sm:h-[calc(100dvh-8rem)]'
      }`}
    >
      {/* Top Header */}
      <div className="flex items-center justify-between px-4 sm:px-6 py-3 sm:py-4 bg-temple-paper-100/90 dark:bg-temple-night-900/90 border-b border-temple-paper-200 dark:border-temple-night-800 shrink-0">
        <div className="flex items-center gap-2.5 sm:gap-3">
          <MaoMascot mood={isStreaming ? 'thinking' : 'idle'} size="sm" animate={isStreaming} />
          <div>
            <div className="flex items-center gap-1.5 sm:gap-2">
              <h2 className="text-sm sm:text-base font-bold font-chinese text-temple-paper-950 dark:text-temple-night-50">
                Mao Lao Shi · 猫老师
              </h2>
              <span className="seal-stamp text-[9px] sm:text-[10px] px-1.5 py-0">
                AI 导师
              </span>
            </div>
            <p className="text-[11px] sm:text-xs text-temple-paper-500 dark:text-temple-night-400 hidden xs:block">
              Grounded Mandarin Pedagogy &amp; Tone Analysis
            </p>
          </div>
        </div>

        {/* HSK Level Context & Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <select
            value={hskLevel}
            onChange={(e) => setHskLevel(Number(e.target.value) as HSKLevel)}
            className="text-xs font-semibold px-2 py-1 sm:px-2.5 sm:py-1.5 rounded-xl bg-temple-paper-50 dark:bg-temple-night-800 text-temple-paper-800 dark:text-temple-night-200 border border-temple-paper-200 dark:border-temple-night-700 outline-none focus:ring-2 focus:ring-temple-red-500 cursor-pointer"
          >
            {HSK_LEVELS.map((lvl) => (
              <option key={lvl} value={lvl}>
                HSK {lvl}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleClear}
            className="min-w-[34px] min-h-[34px] flex items-center justify-center text-temple-paper-500 hover:text-temple-red-600 dark:text-temple-night-400 dark:hover:text-temple-red-400 rounded-xl hover:bg-temple-paper-200 dark:hover:bg-temple-night-800 transition-colors"
            title="Clear Chat History"
            aria-label="Clear Chat History"
          >
            <Trash2 size={16} />
          </button>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="min-w-[34px] min-h-[34px] flex items-center justify-center text-temple-paper-500 hover:text-temple-paper-800 dark:text-temple-night-400 dark:hover:text-temple-night-200 rounded-xl hover:bg-temple-paper-200 dark:hover:bg-temple-night-800 transition-colors"
              title="Close Tutor"
              aria-label="Close Tutor"
            >
              <X size={18} />
            </button>
          )}
        </div>
      </div>

      {/* Active Card Context Pill (if injected) */}
      {activeCard && (
        <div className="flex items-center justify-between px-4 sm:px-6 py-2 bg-temple-gold-500/10 dark:bg-temple-gold-950/30 border-b border-temple-gold-500/20 text-xs shrink-0">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-temple-gold-700 dark:text-temple-gold-400 font-chinese">Focus Card · 焦点:</span>
            <span className="font-chinese font-bold text-sm sm:text-base text-temple-paper-950 dark:text-temple-night-50">
              {activeCard.character}
            </span>
            <span className="text-temple-paper-600 dark:text-temple-night-300 truncate max-w-[150px] sm:max-w-none">
              ({activeCard.pinyin}) — {settings.targetLanguage === 'id' ? activeCard.meaning_id : activeCard.meaning_en}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setActiveCard(null)}
            className="text-temple-paper-400 hover:text-temple-paper-700 dark:hover:text-temple-night-200 p-1"
            title="Remove card context"
            aria-label="Remove card context"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Chat Messages List */}
      <div className="flex-1 overflow-y-auto p-3 sm:p-6 space-y-3 sm:space-y-4">
        {messages.map((msg) => {
          const isAssistant = msg.role === 'assistant';
          const chinesePhrases = isAssistant ? extractChineseSnippets(msg.content) : [];

          return (
            <div
              key={msg.id}
              className={`flex items-start gap-2 sm:gap-3 ${
                isAssistant ? 'justify-start' : 'justify-end'
              }`}
            >
              {isAssistant && (
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gradient-to-tr from-temple-red-600 to-temple-gold-500 flex items-center justify-center text-white shrink-0 shadow-sm mt-1">
                  <Bot size={15} />
                </div>
              )}

              <div
                className={`max-w-[90%] sm:max-w-[85%] rounded-2xl p-3.5 sm:p-4 text-xs sm:text-sm space-y-2 shadow-sm ${
                  isAssistant
                    ? 'bg-temple-paper-100/90 dark:bg-temple-night-800 text-temple-paper-900 dark:text-temple-night-50 rounded-tl-sm border border-temple-paper-200 dark:border-temple-night-700'
                    : 'bg-gradient-to-r from-temple-red-600 to-temple-red-700 text-white rounded-tr-sm shadow-temple-md shadow-temple-red-600/20'
                }`}
              >
                {/* Message Content with Hanzi Hover Tooltips */}
                {isAssistant ? (
                  <MarkdownWithHanziHover
                    content={msg.content}
                    targetLang={settings.targetLanguage}
                  />
                ) : (
                  <div className="whitespace-pre-wrap leading-relaxed">
                    {msg.content}
                  </div>
                )}

                {/* Quick Pronunciation Buttons on Assistant Messages */}
                {chinesePhrases.length > 0 && (
                  <div className="pt-2 border-t border-temple-paper-200 dark:border-temple-night-700 flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="text-[11px] text-temple-paper-500 dark:text-temple-night-400 flex items-center gap-1">
                      <Volume2 size={11} className="text-temple-gold-500" /> Pronounce:
                    </span>
                    {chinesePhrases.map((phrase, idx) => (
                      <AudioButton
                        key={idx}
                        text={phrase}
                        size="sm"
                        variant="subtle"
                        label={phrase}
                      />
                    ))}
                  </div>
                )}

                <div
                  className={`text-[10px] text-right ${
                    isAssistant ? 'text-temple-paper-500 dark:text-temple-night-400' : 'text-temple-paper-200'
                  }`}
                >
                  {msg.timestamp}
                </div>
              </div>

              {!isAssistant && (
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-temple-paper-200 dark:bg-temple-night-700 flex items-center justify-center text-temple-paper-700 dark:text-temple-night-300 shrink-0 shadow-sm mt-1">
                  <UserIcon size={15} />
                </div>
              )}
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick Prompts Bar */}
      <div className="px-3 sm:px-4 py-2 border-t border-temple-paper-200 dark:border-temple-night-800 bg-temple-paper-50 dark:bg-temple-night-950 flex items-center gap-2 overflow-x-auto scrollbar-none shrink-0">
        <span className="text-[11px] font-bold text-temple-paper-500 dark:text-temple-night-400 uppercase tracking-wider shrink-0 font-chinese">
          Quick Inquire · 问策:
        </span>
        {QUICK_PROMPTS.map((item, idx) => {
          const Icon = item.icon;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => handleSend(item.prompt)}
              disabled={isStreaming}
              className="flex items-center gap-1.5 min-h-[34px] px-3 py-1 rounded-full bg-temple-paper-100 dark:bg-temple-night-800 hover:bg-temple-gold-500/20 text-temple-paper-800 dark:text-temple-night-200 text-xs font-medium border border-temple-paper-200 dark:border-temple-night-700 shadow-sm shrink-0 transition-all active:scale-95 disabled:opacity-50"
            >
              <Icon size={12} className="text-temple-gold-500" />
              <span>{item.title}</span>
            </button>
          );
        })}
      </div>

      {/* Input Form */}
      <div className="p-2.5 sm:p-4 bg-temple-paper-100/90 dark:bg-temple-night-900/90 border-t border-temple-paper-200 dark:border-temple-night-800 shrink-0">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              activeCard
                ? `Inquire about "${activeCard.character}" (${activeCard.pinyin})...`
                : 'Inquire with Teacher Mao regarding Mandarin nuances...'
            }
            className="flex-1 min-h-[44px] px-3.5 sm:px-4 py-2.5 sm:py-3 rounded-2xl bg-temple-paper-50 dark:bg-temple-night-800 text-temple-paper-950 dark:text-temple-night-50 placeholder-temple-paper-400 dark:placeholder-temple-night-500 text-xs sm:text-sm outline-none focus:ring-2 focus:ring-temple-red-500 border border-temple-paper-200 dark:border-temple-night-700 transition-all"
          />

          {isStreaming ? (
            <button
              type="button"
              onClick={handleStop}
              className="min-h-[44px] px-3.5 sm:px-4 py-2.5 rounded-2xl bg-temple-red-600 hover:bg-temple-red-700 text-white font-semibold text-xs sm:text-sm flex items-center gap-1.5 shadow-md shadow-temple-red-600/20 active:scale-95 transition-all"
            >
              <Square size={14} />
              <span>Pause</span>
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim()}
              className="min-h-[44px] px-4 sm:px-5 py-2.5 sm:py-3 rounded-2xl bg-gradient-to-r from-temple-red-600 to-temple-red-700 hover:from-temple-red-700 hover:to-temple-red-800 text-white font-semibold text-xs sm:text-sm flex items-center gap-1.5 shadow-temple-md shadow-temple-red-600/25 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
            >
              <Send size={15} />
              <span className="hidden sm:inline">Inquire</span>
            </button>
          )}
        </form>
      </div>
    </div>
  );
};
