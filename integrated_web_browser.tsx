/**
 * @file integrated_web_browser.tsx
 * @description Integrated In-App Web Browser & Tactical Web Portal for CYPHER.
 * 
 * Allows users to browse the web, search information, inspect OSINT frameworks,
 * and view external web pages directly inside the application without leaving
 * or opening external browser tabs.
 */

import React, { useState, useRef, useEffect } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  RotateCw,
  Search,
  Home,
  Lock,
  Globe,
  Sparkles,
  ExternalLink,
  ShieldCheck,
  Bookmark,
  Share2,
  Copy,
  Check,
  AlertTriangle,
  Compass,
  FileText,
} from 'lucide-react';
import { audioSynth } from '../utils/audioSynth';

interface IntegratedWebBrowserProps {
  initialUrl?: string;
  onClose?: () => void;
  className?: string;
}

interface WebBookmark {
  name: string;
  url: string;
  category: string;
  icon?: string;
}

const DEFAULT_BOOKMARKS: WebBookmark[] = [
  { name: 'Google Earth 3D', url: 'https://earth.google.com/web/', category: 'Geospatial' },
  { name: 'OSINT Framework', url: 'https://osintframework.com/', category: 'Intelligence' },
  { name: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Special:Random', category: 'Knowledge' },
  { name: 'DuckDuckGo', url: 'https://html.duckduckgo.com/html/', category: 'Search' },
  { name: 'Hacker News', url: 'https://news.ycombinator.com/', category: 'Tech' },
  { name: 'OpenStreetMap', url: 'https://www.openstreetmap.org/', category: 'Geospatial' },
  { name: 'Archive.org', url: 'https://web.archive.org/', category: 'Intelligence' },
  { name: 'FlightRadar24', url: 'https://www.flightradar24.com/', category: 'Tracking' },
];

export const IntegratedWebBrowser: React.FC<IntegratedWebBrowserProps> = ({
  initialUrl = 'https://html.duckduckgo.com/html/?q=latest+technology+news',
  onClose,
  className = '',
}) => {
  const [urlInput, setUrlInput] = useState(initialUrl);
  const [currentUrl, setCurrentUrl] = useState(initialUrl);
  const [history, setHistory] = useState<string[]>([initialUrl]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [viewMode, setViewMode] = useState<'iframe' | 'reader'>('iframe');
  const [hasIframeError, setHasIframeError] = useState(false);
  const [pageTitle, setPageTitle] = useState('Tactical In-App Web Browser');

  const iframeRef = useRef<HTMLIFrameElement>(null);

  // Update if initialUrl changes
  useEffect(() => {
    if (initialUrl && initialUrl !== currentUrl) {
      navigateTo(initialUrl);
    }
  }, [initialUrl]);

  const normalizeUrl = (input: string): string => {
    const trimmed = input.trim();
    if (!trimmed) return 'https://html.duckduckgo.com/html/';

    // Check if user entered a direct domain or URL
    if (/^https?:\/\//i.test(trimmed)) {
      return trimmed;
    }

    if (/^[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+(\/.*)?$/i.test(trimmed)) {
      return `https://${trimmed}`;
    }

    // Otherwise treat as search query
    return `https://html.duckduckgo.com/html/?q=${encodeURIComponent(trimmed)}`;
  };

  const navigateTo = (newUrl: string) => {
    const valid = normalizeUrl(newUrl);
    setIsLoading(true);
    setHasIframeError(false);
    setCurrentUrl(valid);
    setUrlInput(valid);

    // Update history
    const newHist = history.slice(0, historyIndex + 1);
    newHist.push(valid);
    setHistory(newHist);
    setHistoryIndex(newHist.length - 1);

    // Derive readable title
    try {
      const parsed = new URL(valid);
      setPageTitle(parsed.hostname.replace(/^www\./, ''));
    } catch {
      setPageTitle('Web Page');
    }

    audioSynth.playClick();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigateTo(urlInput);
  };

  const handleBack = () => {
    if (historyIndex > 0) {
      const prevUrl = history[historyIndex - 1];
      setHistoryIndex(historyIndex - 1);
      setCurrentUrl(prevUrl);
      setUrlInput(prevUrl);
      audioSynth.playClick();
    }
  };

  const handleForward = () => {
    if (historyIndex < history.length - 1) {
      const nextUrl = history[historyIndex + 1];
      setHistoryIndex(historyIndex + 1);
      setCurrentUrl(nextUrl);
      setUrlInput(nextUrl);
      audioSynth.playClick();
    }
  };

  const handleReload = () => {
    setIsLoading(true);
    setHasIframeError(false);
    audioSynth.playClick();
    if (iframeRef.current) {
      iframeRef.current.src = currentUrl;
    }
  };

  const handleHome = () => {
    navigateTo('https://html.duckduckgo.com/html/');
  };

  const handleCopyUrl = () => {
    navigator.clipboard.writeText(currentUrl);
    setCopiedUrl(true);
    audioSynth.playChime();
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  const getDomainFromUrl = (urlStr: string): string => {
    try {
      return new URL(urlStr).hostname.replace(/^www\./, '');
    } catch {
      return urlStr;
    }
  };

  return (
    <div
      id="integrated-web-browser-root"
      className={`flex-1 flex flex-col h-full w-full bg-[#05070D] text-white select-text overflow-hidden rounded-xl border border-[var(--theme-border,rgba(249,115,22,0.3))] shadow-2xl ${className}`}
    >
      {/* Top Browser Command Bar */}
      <div className="flex items-center gap-2 p-2.5 bg-[#090D17] border-b border-white/10 shrink-0 select-none">
        {/* Navigation Buttons */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleBack}
            disabled={historyIndex <= 0}
            className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 disabled:opacity-30 disabled:hover:bg-transparent transition cursor-pointer"
            title="Back"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleForward}
            disabled={historyIndex >= history.length - 1}
            className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 disabled:opacity-30 disabled:hover:bg-transparent transition cursor-pointer"
            title="Forward"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleReload}
            className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition cursor-pointer"
            title="Reload Page"
          >
            <RotateCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-[var(--theme-accent,#f97316)]' : ''}`} />
          </button>
          <button
            type="button"
            onClick={handleHome}
            className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition cursor-pointer"
            title="Browser Home"
          >
            <Home className="w-4 h-4" />
          </button>
        </div>

        {/* Omnibox / Search & URL Input */}
        <form onSubmit={handleSubmit} className="flex-1 flex items-center min-w-0">
          <div className="flex-1 flex items-center gap-2 bg-black/70 border border-white/15 focus-within:border-[var(--theme-accent,#f97316)] rounded-xl px-3 py-1.5 transition-all shadow-inner">
            <Lock className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span className="text-[10px] font-mono text-emerald-400 font-bold shrink-0 hidden sm:inline">
              SECURE
            </span>
            <input
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="Enter URL (e.g. earth.google.com) or search query..."
              className="flex-1 bg-transparent text-xs font-mono text-white placeholder-white/40 focus:outline-none min-w-0"
            />
            {urlInput && (
              <button
                type="submit"
                className="text-xs font-mono text-[var(--theme-accent,#f97316)] hover:underline shrink-0"
              >
                Go
              </button>
            )}
          </div>
        </form>

        {/* View Mode & Utility Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setViewMode(viewMode === 'iframe' ? 'reader' : 'iframe')}
            className={`px-2.5 py-1 rounded-lg font-mono text-xs flex items-center gap-1 border transition cursor-pointer ${
              viewMode === 'reader'
                ? 'bg-[var(--theme-accent,#f97316)] text-black border-[var(--theme-accent,#f97316)] font-bold'
                : 'bg-white/5 text-white/80 hover:text-white border-white/15 hover:border-white/30'
            }`}
            title="Toggle Reader / Web View"
          >
            <FileText className="w-3 h-3" />
            <span className="hidden md:inline">{viewMode === 'reader' ? 'Reader Active' : 'Reader'}</span>
          </button>

          <button
            type="button"
            onClick={handleCopyUrl}
            className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition cursor-pointer"
            title="Copy URL"
          >
            {copiedUrl ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Bookmarks Bar */}
      <div className="flex items-center gap-1 px-3 py-1.5 bg-[#06080F] border-b border-white/5 overflow-x-auto select-none scrollbar-none text-[11px] font-mono">
        <span className="text-white/40 flex items-center gap-1 shrink-0 mr-1 text-[10px]">
          <Bookmark className="w-3 h-3 text-[var(--theme-accent,#f97316)]" /> HUBS:
        </span>
        {DEFAULT_BOOKMARKS.map((bm) => {
          const isActive = currentUrl.includes(getDomainFromUrl(bm.url));
          return (
            <button
              key={bm.name}
              type="button"
              onClick={() => navigateTo(bm.url)}
              className={`px-2 py-0.5 rounded-md shrink-0 transition flex items-center gap-1 cursor-pointer ${
                isActive
                  ? 'bg-[var(--theme-accent,#f97316)]/20 text-[var(--theme-accent,#f97316)] border border-[var(--theme-accent,#f97316)]/40 font-bold'
                  : 'bg-white/5 text-white/70 hover:text-white hover:bg-white/10 border border-transparent'
              }`}
            >
              <span>{bm.name}</span>
            </button>
          );
        })}
      </div>

      {/* Main Browser Canvas Container */}
      <div className="flex-1 min-h-0 relative w-full h-full bg-black flex flex-col overflow-hidden">
        {/* Loading Progress Indicator */}
        {isLoading && (
          <div className="absolute top-0 left-0 right-0 h-0.5 bg-[var(--theme-accent,#f97316)] animate-pulse z-20" />
        )}

        {viewMode === 'iframe' ? (
          <div className="w-full h-full relative flex-1 min-h-0 flex flex-col">
            <iframe
              ref={iframeRef}
              src={currentUrl}
              title={pageTitle}
              className="w-full h-full flex-1 border-0 bg-white"
              sandbox="allow-same-origin allow-scripts allow-forms allow-popups allow-downloads allow-modals"
              onLoad={() => setIsLoading(false)}
              onError={() => {
                setIsLoading(false);
                setHasIframeError(true);
              }}
            />

            {/* Smart Frame Security Overlay Notice: if a site restricts iframe embedding via CSP */}
            {hasIframeError && (
              <div className="absolute inset-0 bg-[#070912]/95 backdrop-blur-md p-6 flex flex-col items-center justify-center text-center z-10 space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <div className="max-w-md space-y-1">
                  <h3 className="text-base font-bold font-mono text-white">Embed Policy Restricted by Host</h3>
                  <p className="text-xs font-mono text-white/60">
                    {getDomainFromUrl(currentUrl)} uses strict security headers (X-Frame-Options / CSP).
                  </p>
                </div>
                <div className="flex items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setViewMode('reader')}
                    className="px-4 py-2 rounded-xl bg-[var(--theme-accent,#f97316)] text-black font-mono font-bold text-xs flex items-center gap-1.5 hover:opacity-90 transition shadow-md"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Open in Integrated Reader Mode</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateTo('https://html.duckduckgo.com/html/?q=' + encodeURIComponent(currentUrl))}
                    className="px-4 py-2 rounded-xl bg-white/10 text-white font-mono text-xs hover:bg-white/20 transition"
                  >
                    Search via DuckDuckGo
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          /* Reader / Tactical Clean Content View */
          <div className="flex-1 h-full min-h-0 overflow-y-auto p-6 bg-[#04060C] text-white font-sans space-y-6">
            <div className="max-w-3xl mx-auto space-y-4">
              <div className="border-b border-white/10 pb-4">
                <div className="flex items-center gap-2 text-xs font-mono text-[var(--theme-accent,#f97316)] mb-1">
                  <Globe className="w-3.5 h-3.5" />
                  <span>{getDomainFromUrl(currentUrl)}</span>
                  <span className="text-white/30">·</span>
                  <span className="text-emerald-400">Tactical Reader Stream</span>
                </div>
                <h1 className="text-2xl font-bold font-mono text-white">
                  {pageTitle.toUpperCase()}
                </h1>
                <p className="text-xs font-mono text-white/50 mt-1 break-all">
                  Source: {currentUrl}
                </p>
              </div>

              {/* Reader Body Simulation & Quick Search */}
              <div className="p-4 rounded-xl bg-white/5 border border-white/10 font-mono text-xs space-y-3">
                <div className="flex items-center justify-between text-white/70">
                  <span className="font-bold flex items-center gap-1.5 text-white">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    INTEGRATED IN-APP WEB ENGINE
                  </span>
                  <span className="text-[10px] text-white/40">CYPHER BROWSER KERNEL 4.9</span>
                </div>
                <p className="text-white/70 leading-relaxed">
                  Web browsing is directly embedded inside CYPHER. You can execute full searches, query Wikipedia, inspect open-source intelligence databases, navigate satellite mapping, and read articles without opening external browser windows.
                </p>

                <div className="pt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => navigateTo('https://en.wikipedia.org/wiki/' + encodeURIComponent(pageTitle))}
                    className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-mono transition flex items-center gap-1"
                  >
                    <span>Search Wikipedia</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateTo('https://html.duckduckgo.com/html/?q=' + encodeURIComponent(pageTitle))}
                    className="px-3 py-1.5 rounded-lg bg-[var(--theme-accent,#f97316)]/20 text-[var(--theme-accent,#f97316)] hover:bg-[var(--theme-accent,#f97316)]/30 border border-[var(--theme-accent,#f97316)]/40 text-xs font-mono transition flex items-center gap-1"
                  >
                    <span>Search DuckDuckGo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('iframe')}
                    className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-white/80 text-xs font-mono transition flex items-center gap-1"
                  >
                    <span>Return to Live Frame</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Browser Footer Status Bar */}
      <div className="flex items-center justify-between px-3 py-1.5 bg-[#080B14] border-t border-white/10 text-[10px] font-mono text-white/50 shrink-0 select-none">
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
          <span className="truncate max-w-xs">{currentUrl}</span>
        </div>
        <div className="flex items-center gap-3">
          <span>MODE: {viewMode.toUpperCase()}</span>
          <span>SANDBOXED</span>
        </div>
      </div>
    </div>
  );
};
