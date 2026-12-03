/**
 * @file lively_wallpaper_modal.tsx
 * @description Quick instructions & URL copier for Windows Lively Wallpaper users.
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Copy, Check, Monitor, Sparkles, ExternalLink, Eye, EyeOff } from 'lucide-react';
import { getLivelyWallpaperUrl } from '../utils/livelyWallpaperBridge';

export interface LivelyWallpaperModalProps {
  isOpen: boolean;
  onClose: () => void;
  isInputBarVisible: boolean;
  onToggleInputBar: (visible: boolean) => void;
}

export const LivelyWallpaperModal: React.FC<LivelyWallpaperModalProps> = ({
  isOpen,
  onClose,
  isInputBarVisible,
  onToggleInputBar,
}) => {
  const [copied, setCopied] = useState(false);
  const wallpaperUrl = typeof window !== 'undefined' ? getLivelyWallpaperUrl() : '';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(wallpaperUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback if clipboard API is blocked in iframe
      const input = document.createElement('input');
      input.value = wallpaperUrl;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            className="w-full max-w-lg bg-[#0a0a0a] border border-white/20 rounded-2xl shadow-[0_0_50px_rgba(0,0,0,0.9)] overflow-hidden font-mono text-white pointer-events-auto"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 bg-[#121212]">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-white/10 border border-white/20">
                  <Monitor className="w-4 h-4 text-white" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white tracking-wide">
                    LIVELY WALLPAPER COMPATIBILITY
                  </h3>
                  <p className="text-[11px] text-white/50">Run Cypher as your active Windows desktop background</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 text-white/40 hover:text-white rounded-lg hover:bg-white/10 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Content */}
            <div className="p-5 space-y-4 text-xs text-white/80">
              {/* Copy URL Box */}
              <div className="space-y-1.5">
                <label className="text-[10px] text-white/60 uppercase font-bold tracking-wider">
                  Desktop Wallpaper URL (Paste into Lively)
                </label>
                <div className="flex items-center gap-2 p-2.5 rounded-xl bg-black/80 border border-white/15">
                  <input
                    type="text"
                    readOnly
                    value={wallpaperUrl}
                    className="flex-1 bg-transparent text-white font-mono text-xs focus:outline-none select-all truncate"
                  />
                  <button
                    type="button"
                    onClick={handleCopy}
                    className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 font-bold text-xs transition cursor-pointer shrink-0 ${
                      copied
                        ? 'bg-emerald-500 text-black shadow-[0_0_15px_rgba(16,185,129,0.5)]'
                        : 'bg-white hover:bg-white/90 text-black'
                    }`}
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>COPIED</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>COPY URL</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Instructions */}
              <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 space-y-2">
                <div className="text-[11px] font-bold text-white flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-white" />
                  <span>How to set in Lively Wallpaper:</span>
                </div>
                <ol className="list-decimal list-inside space-y-1 text-white/70 text-[11px] leading-relaxed">
                  <li>Open <strong>Lively Wallpaper</strong> on your Windows PC.</li>
                  <li>Click <strong>+ Add Wallpaper</strong> in the top-right corner.</li>
                  <li>In the <strong>Enter URL</strong> box, paste the URL copied above.</li>
                  <li>Click the <strong>→</strong> arrow and choose <strong>OK</strong>.</li>
                  <li>Cypher is now active on your desktop background!</li>
                </ol>
              </div>

              {/* Quick Wallpaper Mode Toggles */}
              <div className="pt-1 flex items-center justify-between border-t border-white/10">
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-white">Command Input Bar</span>
                  <span className="text-[10px] text-white/50">
                    {isInputBarVisible ? 'Visible on screen' : 'Hidden for clean wallpaper view'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleInputBar(!isInputBarVisible)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                    isInputBarVisible
                      ? 'bg-white/10 border-white/30 text-white hover:bg-white/20'
                      : 'bg-white text-black border-white'
                  }`}
                >
                  {isInputBarVisible ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5" />
                      <span>HIDE INPUT BAR</span>
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5" />
                      <span>SHOW INPUT BAR</span>
                    </>
                  )}
                </button>
              </div>

              <div className="text-[10px] text-white/40 pt-1">
                Tip: Press <kbd className="px-1.5 py-0.5 rounded bg-white/10 border border-white/20 text-white">Ctrl + I</kbd> or <kbd className="px-1.5 py-0.5 rounded bg-white/10 border border-white/20 text-white">H</kbd> anytime to toggle the command bar on/off.
              </div>
            </div>

            {/* Footer */}
            <div className="px-5 py-3 border-t border-white/10 bg-[#0d0d0d] flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-1.5 rounded-lg bg-white/10 hover:bg-white text-white hover:text-black font-bold text-xs transition cursor-pointer"
              >
                DONE
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
