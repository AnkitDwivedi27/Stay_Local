import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  Sparkles,
  Bot,
  User,
  Loader2,
  AlertCircle,
  MessageSquare,
  Wand2,
} from 'lucide-react';
import { AIConversationMessage } from '../../types';
import { Button } from '../ui/Button';

interface ConversationalModificationPanelProps {
  history: AIConversationMessage[];
  currentVersion: number;
  onSendMessage: (message: string) => Promise<void>;
  isModifying: boolean;
  modificationError: string | null;
}

const QUICK_SUGGESTIONS = [
  'Make Day 2 more relaxed with more porch reading time',
  'Add a traditional Pahadi weaving or woodcraft artisan workshop',
  'Suggest more gentle trails suitable for beginners and kids',
  'Optimize activities to reduce the total trip budget',
  'Include a scenic sunrise viewpoint on Day 3',
];

export const ConversationalModificationPanel: React.FC<ConversationalModificationPanelProps> = ({
  history,
  currentVersion,
  onSendMessage,
  isModifying,
  modificationError,
}) => {
  const [inputText, setInputText] = useState('');
  const chatBottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [history, isModifying]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputText.trim();
    if (!trimmed || isModifying) return;
    setInputText('');
    await onSendMessage(trimmed);
  };

  const handleSuggestionClick = async (suggestion: string) => {
    if (isModifying) return;
    await onSendMessage(suggestion);
  };

  return (
    <div className="bg-white rounded-3xl shadow-xl border border-sand-200 overflow-hidden flex flex-col h-[580px]">
      {/* Panel Header */}
      <div className="p-4 md:p-5 border-b border-sand-200 bg-sand-50/60 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-forest-700 text-white flex items-center justify-center shadow-sm">
            <Sparkles className="w-5 h-5 text-forest-200" />
          </div>
          <div>
            <h3 className="font-serif font-bold text-base text-charcoal-900 flex items-center gap-2">
              Conversational Trip Assistant
            </h3>
            <p className="text-xs text-charcoal-500">
              Request real-time adjustments • Preserves unchanged days & recalculates budgets
            </p>
          </div>
        </div>

        <span className="text-xs font-mono px-2.5 py-1 bg-white rounded-lg border border-sand-300 text-charcoal-700 font-semibold shadow-xs">
          v{currentVersion}
        </span>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 p-4 md:p-6 overflow-y-auto space-y-4 bg-white">
        {history.length === 0 ? (
          <div className="text-center py-8 text-charcoal-500 text-xs md:text-sm">
            <MessageSquare className="w-8 h-8 text-sand-400 mx-auto mb-2" />
            <p className="font-semibold text-charcoal-700">Need to tweak your itinerary?</p>
            <p className="mt-1 max-w-sm mx-auto text-charcoal-500 text-xs">
              Tell the AI assistant to swap activities, adjust the pace, add artisan visits, or optimize your budget.
            </p>
          </div>
        ) : (
          history.map((msg, idx) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={idx}
                className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
              >
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold ${
                    isUser
                      ? 'bg-clay-600 text-white'
                      : 'bg-forest-100 text-forest-800 border border-forest-300'
                  }`}
                >
                  {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                </div>

                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-3 text-xs md:text-sm leading-relaxed shadow-xs ${
                    isUser
                      ? 'bg-clay-600 text-white rounded-tr-none'
                      : 'bg-sand-50 border border-sand-200 text-charcoal-800 rounded-tl-none'
                  }`}
                >
                  <p>{msg.content}</p>
                  {msg.itineraryVersion && (
                    <span
                      className={`text-[10px] block mt-1 ${
                        isUser ? 'text-clay-200' : 'text-charcoal-400'
                      }`}
                    >
                      v{msg.itineraryVersion}
                    </span>
                  )}
                </div>
              </div>
            );
          })
        )}

        {isModifying && (
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-forest-100 text-forest-800 border border-forest-300 flex items-center justify-center flex-shrink-0">
              <Bot className="w-4 h-4" />
            </div>
            <div className="bg-sand-50 border border-sand-200 rounded-2xl rounded-tl-none px-4 py-3 text-xs text-charcoal-600 flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-forest-700" />
              <span>Modifying itinerary & recalculating authoritative budget...</span>
            </div>
          </div>
        )}

        {modificationError && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{modificationError}</span>
          </div>
        )}

        <div ref={chatBottomRef} />
      </div>

      {/* Quick Suggestions Chips */}
      <div className="px-4 py-2 bg-sand-50/70 border-t border-sand-200 overflow-x-auto flex items-center gap-2">
        <span className="text-[11px] text-charcoal-400 font-semibold flex items-center gap-1 flex-shrink-0">
          <Wand2 className="w-3 h-3 text-forest-600" /> Suggestions:
        </span>
        {QUICK_SUGGESTIONS.map((s, i) => (
          <button
            key={i}
            type="button"
            disabled={isModifying}
            onClick={() => handleSuggestionClick(s)}
            className="text-[11px] px-2.5 py-1 rounded-full bg-white border border-sand-300 text-charcoal-700 hover:border-forest-600 hover:text-forest-700 font-medium whitespace-nowrap transition-colors disabled:opacity-50"
          >
            {s}
          </button>
        ))}
      </div>

      {/* Message Input Form */}
      <form onSubmit={handleSubmit} className="p-4 bg-white border-t border-sand-200 flex items-center gap-2">
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="e.g. Can we replace afternoon hike on Day 2 with an artisan visit?"
          disabled={isModifying}
          className="flex-1 px-4 py-2.5 rounded-xl border border-sand-300 focus:border-forest-600 focus:ring-2 focus:ring-forest-100 text-xs md:text-sm text-charcoal-800 disabled:opacity-60 placeholder-charcoal-400"
        />
        <Button
          type="submit"
          variant="primary"
          size="md"
          disabled={isModifying || !inputText.trim()}
          className="rounded-xl px-4 py-2.5 text-xs font-semibold"
        >
          {isModifying ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Send className="w-4 h-4" />
          )}
        </Button>
      </form>
    </div>
  );
};
