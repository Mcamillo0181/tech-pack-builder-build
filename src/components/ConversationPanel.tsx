import React, { useEffect, useRef, useState } from 'react';
import { Send, AlertCircle, CheckCircle2, Wrench } from 'lucide-react';
import { ChatMessage, GarmentOption, ReviewItem } from '../types/techPack';
import { GarmentIcon } from './GarmentIcons';

const GARMENT_CARDS: { label: GarmentOption; promptText: string }[] = [
  { label: 'Tee', promptText: 'I want to make a tee.' },
  { label: 'Long sleeve', promptText: 'I want to make a long sleeve.' },
  { label: 'Hoodie', promptText: 'I want to make a hoodie.' },
  { label: 'Sweatpants', promptText: 'I want to make sweatpants.' },
  { label: 'Pants', promptText: 'I want to make pants.' },
];

interface ConversationPanelProps {
  messages: ChatMessage[];
  isLoading: boolean;
  loadingLabel?: string;
  error: string | null;
  activeReviewItems: ReviewItem[] | null;
  onSendMessage: (text: string) => void;
  onDismissError: () => void;
}

export const ConversationPanel: React.FC<ConversationPanelProps> = ({
  messages,
  isLoading,
  loadingLabel = 'Thinking',
  error,
  activeReviewItems,
  onSendMessage,
  onDismissError,
}) => {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const hasStarted = messages.length > 0;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading, activeReviewItems]);

  const handleSubmit = () => {
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;
    onSendMessage(trimmed);
    setInput('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleFixReviewItem = (problem: string) => {
    const prefix = `For ${problem}, I want to change it to `;
    setInput(prefix);
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (el) {
        el.focus();
        el.setSelectionRange(prefix.length, prefix.length);
      }
    });
  };

  const handleAcceptReviewItem = (problem: string) => {
    if (isLoading) return;
    onSendMessage(`Accept ${problem} as an open item.`);
  };

  return (
    <section
      aria-label="Tech Pack Conversation"
      className="flex flex-col bg-white border border-slate-200 rounded-xl overflow-hidden lg:h-[calc(100vh-148px)] min-h-[520px]"
    >
      {!hasStarted ? (
        <div className="flex-1 flex flex-col justify-center px-6 py-8 sm:px-8">
          <div className="max-w-lg mx-auto w-full">
            <h2 className="text-lg font-semibold text-slate-900 mb-5 text-center">
              Start a Garment Tech Pack
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {GARMENT_CARDS.map((card) => (
                <button
                  key={card.label}
                  type="button"
                  disabled={isLoading}
                  onClick={() => onSendMessage(card.promptText)}
                  className="group flex flex-col items-center justify-center gap-3 p-5 rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-white hover:border-[#0F2942] hover:shadow-sm transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2942] cursor-pointer"
                >
                  <GarmentIcon
                    garment={card.label}
                    className="w-10 h-10 text-slate-700 group-hover:text-[#0F2942] transition-colors"
                  />
                  <span className="text-sm font-semibold text-slate-800 group-hover:text-[#0F2942] whitespace-nowrap">
                    {card.label}
                  </span>
                </button>
              ))}
            </div>
            <p className="mt-6 text-sm text-slate-500 text-center">
              Pick a garment to start your tech pack.
            </p>
          </div>
        </div>
      ) : (
        <>
          <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              const hasReviewCards = Boolean(msg.reviewItems && msg.reviewItems.length > 0);
              return (
                <div
                  key={msg.id}
                  className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[88%] rounded-xl px-4 py-3 text-[14.5px] leading-relaxed ${
                      isUser
                        ? 'bg-[#0F2942] text-white'
                        : 'bg-slate-50 border border-slate-200 text-slate-800'
                    }`}
                  >
                    {hasReviewCards ? (
                      <p className="text-slate-700">
                        Please review the items below before I build your tech pack.
                      </p>
                    ) : (
                      <p className="whitespace-pre-wrap">{msg.text}</p>
                    )}

                    {!isUser &&
                      msg.changesInThisVersion &&
                      msg.changesInThisVersion.length > 0 && (
                        <div className="mt-3 pt-2.5 border-t border-slate-200">
                          <p className="text-xs font-semibold text-[#0F2942] mb-1.5">
                            Changes in this version
                          </p>
                          <ul className="space-y-1 text-xs text-slate-700 list-disc pl-4">
                            {msg.changesInThisVersion.map((change, idx) => (
                              <li key={idx}>{change}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                  </div>
                </div>
              );
            })}

            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-500 flex items-center gap-2">
                  <span className="inline-flex gap-1" aria-hidden="true">
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:-0.2s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:-0.1s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce" />
                  </span>
                  <span>{loadingLabel}</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {error && (
            <div className="mx-4 mb-3 px-3.5 py-2.5 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                <span>{error}</span>
              </div>
              <button
                type="button"
                onClick={onDismissError}
                className="text-red-700 font-medium hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {activeReviewItems && activeReviewItems.length > 0 && (
            <div className="border-t border-slate-200 bg-slate-50/80 px-4 py-3 max-h-60 overflow-y-auto space-y-2.5">
              <p className="text-xs font-semibold text-slate-600">
                Review items ({activeReviewItems.length})
              </p>
              {activeReviewItems.map((item, idx) => (
                <div
                  key={`${item.problem}-${idx}`}
                  className="bg-white border border-slate-200 rounded-lg p-3 flex flex-col gap-2.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm text-slate-800 leading-snug">{item.problem}</p>
                    {item.blocking ? (
                      <span className="shrink-0 whitespace-nowrap rounded px-2 py-0.5 text-xs font-semibold bg-red-50 text-red-700 border border-red-200">
                        Must fix
                      </span>
                    ) : (
                      <span className="shrink-0 whitespace-nowrap rounded px-2 py-0.5 text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                        Can wait
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isLoading}
                      onClick={() => handleFixReviewItem(item.problem)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-[#0F2942] text-white hover:bg-[#163859] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Wrench className="w-3.5 h-3.5" />
                      Fix
                    </button>
                    {!item.blocking && (
                      <button
                        type="button"
                        disabled={isLoading}
                        onClick={() => handleAcceptReviewItem(item.problem)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-slate-500" />
                        Accept as open item
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="border-t border-slate-200 bg-white p-4">
            <div className="flex items-end gap-2.5">
              <textarea
                ref={textareaRef}
                rows={2}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Type your answer or ask for a change..."
                disabled={isLoading}
                className="flex-1 resize-none rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0F2942] focus:ring-2 focus:ring-[#0F2942]/15 disabled:bg-slate-50"
              />
              <button
                type="button"
                onClick={handleSubmit}
                disabled={isLoading || input.trim().length === 0}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 h-[42px] rounded-lg bg-[#0F2942] text-white text-sm font-semibold hover:bg-[#163859] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Send</span>
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="mt-1.5 text-[11px] text-slate-400">
              Press Enter to send, Shift+Enter for a new line.
            </p>
          </div>
        </>
      )}
    </section>
  );
};
