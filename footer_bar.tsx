/**
 * @file footer_bar.tsx
 * @description Master Bottom Status Bar matching the CYPHER cockpit UI (Closable).
 */

import React, { useState } from 'react';
import { AssistantState } from '../types';
import { ChevronDown, ChevronUp, Mic, Monitor, Volume2 } from 'lucide-react';

interface FooterBarProps {
  assistantState: AssistantState;
  audioVolume: number;
}

export const FooterBar: React.FC<FooterBarProps> = ({
  assistantState,
  audioVolume,
}) => {
  const [isOpen, setIsOpen] = useState(true);

  if (!isOpen) {
    return (
      <div className="w-full flex justify-end px-4 py-0.5 bg-transparent select-none z-50 shrink-0">
        <button
          onClick={() => setIsOpen(true)}
          className="px-2 py-0.5 rounded-t-md bg-[#0A0A0A] text-white/40 hover:text-[#FF6321] border-t border-x border-[#FF6321]/20 text-[9px] font-mono flex items-center gap-1 shadow-lg"
          title="Show System Status Bar"
        >
          <span>STATUS</span>
          <ChevronUp className="w-3 h-3" />
        </button>
      </div>
    );
  }

  return (
    <footer
      id="cypher-master-footer"
      className="w-full bg-[#000000] border-t border-[#FF6321]/30 px-4 md:px-6 py-1.5 flex items-center justify-between select-none z-50 shrink-0 font-mono text-[11px] transition-all"
    >
      {/* Left: System Operational Tag */}
      <div className="flex items-center gap-3">
        <span className="text-white/40 tracking-wider hidden sm:inline">CYPHER GOD'S EYE ASSISTANT</span>
        <span className="text-[#FF6321] tracking-widest font-semibold flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-[#FF6321] shadow-[0_0_6px_#FF6321]" />
          ALL SYSTEMS OPERATIONAL
        </span>
      </div>

      {/* Right: Hardware Icons & Audio Meter + Collapse Toggle */}
      <div className="flex items-center gap-4 text-white/50">
        <div className="flex items-center gap-3">
          <Monitor
            className="w-3.5 h-3.5 hover:text-white transition-colors cursor-pointer"
            title="Display Mode: Primary Cockpit"
          />
          <Mic
            className={`w-3.5 h-3.5 transition-colors cursor-pointer ${
              assistantState === 'listening' ? 'text-[#FF6321] animate-pulse' : 'hover:text-white'
            }`}
            title="Microphone input active"
          />
          <Volume2
            className="w-3.5 h-3.5 hover:text-white transition-colors cursor-pointer"
            title="Audio Output: Master 100%"
          />
        </div>

        {/* Audio Meter */}
        <div className="flex items-center gap-1.5 pl-2 border-l border-white/10">
          <div className="flex items-center gap-0.5">
            {[1, 2, 3, 4, 5].map((i) => (
              <span
                key={i}
                className={`w-0.5 h-2.5 rounded-full ${
                  audioVolume * 5 >= i || assistantState === 'speaking'
                    ? 'bg-[#FF6321]'
                    : 'bg-white/20'
                }`}
              />
            ))}
          </div>
          <span className="text-[10px] text-white/70 font-mono">100%</span>
        </div>

        {/* Close / Collapse Footer Button */}
        <button
          onClick={() => setIsOpen(false)}
          className="p-1 rounded hover:bg-white/10 text-white/40 hover:text-white transition-colors ml-1"
          title="Hide Status Bar"
        >
          <ChevronDown className="w-3.5 h-3.5" />
        </button>
      </div>
    </footer>
  );
};

