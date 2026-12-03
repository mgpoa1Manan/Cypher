/**
 * @file chat_view.tsx
 * @description Conversation History and Dialogue Stream for CYPHER.
 */

import React, { useEffect, useRef, useState } from 'react';
import { ChatMessage } from '../types';
import { Bot, CheckCircle, ShieldAlert, Sparkles, User, ExternalLink, Download, Code2, Eye, EyeOff } from 'lucide-react';
import { appBuilderService } from '../services/app_builder_service';

interface ChatViewProps {
  messages: ChatMessage[];
  interimTranscript: string;
  onExecuteSuggestion?: (suggestion: string) => void;
  onExecuteCommand?: (cmd: string) => void;
}

export const ChatView: React.FC<ChatViewProps> = ({
  messages,
  interimTranscript,
  onExecuteSuggestion,
  onExecuteCommand,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [inlinePreviewId, setInlinePreviewId] = useState<string | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, interimTranscript]);

  return (
    <div
      id="cypher-chat-stream-root"
      ref={scrollRef}
      className="flex-1 w-full p-4 md:p-6 overflow-y-auto space-y-4 font-sans text-sm select-text scrollbar-thin scrollbar-thumb-white/20"
    >
      <div className="flex items-center justify-between border-b border-white/10 pb-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-white" />
          <h2 className="text-xs font-mono font-bold tracking-widest text-white uppercase">
            Active Conversation Session
          </h2>
        </div>
        <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-[#0A0A0A] border border-white/20 text-white">
          {messages.length} Messages
        </span>
      </div>

      {messages.map((msg) => {
        const isUser = msg.sender === 'user';
        return (
          <div
            key={msg.id}
            className={`flex items-start gap-3 ${
              isUser ? 'flex-row-reverse' : 'flex-row'
            }`}
          >
            {/* Avatar */}
            <div
              className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border ${
                isUser
                  ? 'bg-white/10 border-white/20 text-white'
                  : 'bg-[#000000] border-white/40 text-white shadow-[0_0_10px_rgba(255,255,255,0.2)]'
              }`}
            >
              {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
            </div>

            {/* Bubble */}
            <div
              className={`max-w-xl rounded-2xl p-4 space-y-1.5 border shadow-lg ${
                isUser
                  ? 'bg-white/10 border-white/30 text-white shadow-[0_0_15px_rgba(255,255,255,0.05)]'
                  : 'bg-[#0A0A0A] border-white/15 text-white/90'
              }`}
            >
              <div className="flex items-center justify-between gap-4 font-mono text-[10px] text-white/40">
                <span className="font-semibold text-white/70 uppercase">
                  {isUser ? 'You' : 'CYPHER Assistant'}
                </span>
                <span>
                  {new Date(msg.timestamp).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>

              <div className="leading-relaxed whitespace-pre-wrap">{msg.text}</div>

              {/* Attached Tactical Image Rendering */}
              {msg.image && (
                <div className="mt-2 rounded-xl overflow-hidden border border-white/20 bg-black/80 max-w-sm shadow-md">
                  <img
                    src={msg.image}
                    alt="Tactical frame analysis"
                    className="w-full max-h-64 object-contain rounded-lg"
                  />
                </div>
              )}

              {/* Voice Directive Card Rendering */}
              {(msg.voiceCard || msg.alexaCard) && (
                (() => {
                  const card = msg.voiceCard || msg.alexaCard!;
                  return (
                    <div className="mt-3 p-3.5 rounded-xl bg-gradient-to-br from-[#061226]/90 to-[#030A17] border border-[#00D8FF]/30 shadow-[0_0_15px_rgba(0,216,255,0.1)] space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#00D8FF] flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#00D8FF] animate-pulse" />
                          Voice Directive Card
                        </span>
                        {card.skillName && (
                          <span className="text-[9px] font-mono px-2 py-0.5 rounded-full bg-white/10 text-white/70">
                            {card.skillName}
                          </span>
                        )}
                      </div>

                      <h4 className="text-xs font-bold font-mono text-white">
                        {card.title}
                      </h4>

                      {card.subtitle && (
                        <p className="text-[11px] font-mono text-white/50">
                          {card.subtitle}
                        </p>
                      )}

                      {card.suggestions && card.suggestions.length > 0 && (
                        <div className="pt-2 border-t border-white/5 flex flex-wrap gap-1.5">
                          {card.suggestions.map((sug, i) => (
                            <button
                              key={i}
                              onClick={() => {
                                if (onExecuteSuggestion) {
                                  onExecuteSuggestion(sug);
                                }
                              }}
                              className="px-2 py-0.5 rounded-md bg-white/5 hover:bg-[#00D8FF]/20 border border-white/10 hover:border-[#00D8FF]/40 text-[11px] font-mono text-white/80 transition-all text-left"
                            >
                              {sug}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })()
              )}

              {/* Synthesized App Interactive Card */}
              {(msg.actionTaken === 'app_ready' || msg.data?.app) && (
                (() => {
                  const synth = msg.data?.app || (msg.data?.appId ? appBuilderService.getAppById(msg.data.appId) : null);
                  if (!synth) return null;
                  const isPreviewing = inlinePreviewId === synth.id;
                  return (
                    <div className="mt-3 p-3 bg-black/60 border border-orange-500/30 rounded-xl flex flex-col gap-2.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-orange-500 animate-pulse"></span>
                          <span className="text-xs font-mono font-bold text-white">{synth.name}</span>
                          <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-orange-500/10 text-orange-400 border border-orange-500/20">
                            {synth.category}
                          </span>
                        </div>
                      </div>
                      <p className="text-xs text-white/60 font-sans">{synth.description}</p>
                      
                      <div className="flex flex-wrap gap-2 pt-1 border-t border-white/10">
                        <button
                          onClick={() => {
                            appBuilderService.launchInWindow(synth);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/40 text-xs font-mono font-bold flex items-center gap-1.5 transition"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Launch in Window</span>
                        </button>
                        <button
                          onClick={() => {
                            appBuilderService.setActiveApp(synth.id);
                            if (onExecuteCommand) onExecuteCommand('subsystem:builder');
                          }}
                          className="px-3 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-600 text-black text-xs font-mono font-bold flex items-center gap-1.5 transition"
                        >
                          <Code2 className="w-3.5 h-3.5" />
                          <span>Neural Studio</span>
                        </button>
                        <button
                          onClick={() => setInlinePreviewId(isPreviewing ? null : synth.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white/80 border border-white/10 text-xs font-mono flex items-center gap-1.5 transition"
                        >
                          {isPreviewing ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5 text-cyan-400" />}
                          <span>{isPreviewing ? 'Hide Preview' : 'Live Preview'}</span>
                        </button>
                        <button
                          onClick={() => appBuilderService.exportAsHtml(synth)}
                          className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white/80 border border-white/10 text-xs font-mono flex items-center gap-1.5 transition"
                        >
                          <Download className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Export .html</span>
                        </button>
                      </div>

                      {isPreviewing && (
                        <div className="w-full h-80 rounded-lg overflow-hidden border border-white/15 bg-black mt-1">
                          <iframe
                            srcDoc={synth.code}
                            title={synth.name}
                            sandbox="allow-scripts allow-modals allow-same-origin"
                            className="w-full h-full border-0"
                          />
                        </div>
                      )}
                    </div>
                  );
                })()
              )}

              {/* Risk / Safety Badges */}
              {msg.riskLevel && msg.riskLevel !== 'low' && (
                <div className="pt-2 flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono uppercase ${
                      msg.riskLevel === 'blocked'
                        ? 'bg-red-950/60 text-red-400 border border-red-500/40'
                        : 'bg-amber-950/60 text-amber-300 border border-amber-500/40'
                    }`}
                  >
                    <ShieldAlert className="w-3 h-3" />
                    Safety: {msg.riskLevel}
                  </span>
                </div>
              )}
            </div>
          </div>
        );
      })}

      {/* Interim voice speech transcription */}
      {interimTranscript && (
        <div className="flex items-start gap-3 flex-row-reverse animate-pulse">
          <div className="w-8 h-8 rounded-xl bg-white/10 border border-white/20 text-white flex items-center justify-center shrink-0">
            <User className="w-4 h-4" />
          </div>
          <div className="max-w-xl rounded-2xl p-4 bg-white/10 border border-white/20 text-white/80 italic font-mono text-xs">
            &ldquo;{interimTranscript}&rdquo;
          </div>
        </div>
      )}
    </div>
  );
};
