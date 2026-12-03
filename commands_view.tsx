/**
 * @file commands_view.tsx
 * @description Command Library and Quick Directives for CYPHER.
 */

import React from 'react';
import {
  Calculator,
  Camera,
  FolderOpen,
  Globe,
  Layers,
  Octagon,
  Shield,
  Sparkles,
  Terminal,
} from 'lucide-react';

interface CommandsViewProps {
  onExecute: (cmd: string) => void;
  onNavigateTab: (tab: any) => void;
}

export const CommandsView: React.FC<CommandsViewProps> = ({
  onExecute,
  onNavigateTab,
}) => {
  const categories = [
    {
      title: "GOD'S EYE & CYBER RECON",
      commands: [
        {
          label: 'Recon Google Domain',
          prompt: 'Cypher, recon domain google.com',
          icon: <Globe className="w-4 h-4 text-[#00d2ff]" />,
        },
        {
          label: 'Scan DNS & ASN for Cloudflare',
          prompt: "Cypher, god's eye scan cloudflare.com",
          icon: <Shield className="w-4 h-4 text-[#00d2ff]" />,
        },
        {
          label: 'GeoIP & Port Profiling 8.8.8.8',
          prompt: 'Cypher, whois 8.8.8.8',
          icon: <Terminal className="w-4 h-4 text-[#00d2ff]" />,
        },
      ],
    },
    {
      title: 'INTELLIGENCE & REASONING',
      commands: [
        {
          label: 'Explain Quantum Computing',
          prompt: 'Cypher, explain how quantum computing qubits work.',
          icon: <Sparkles className="w-4 h-4 text-[#FF6321]" />,
        },
        {
          label: 'Perform Calculations',
          prompt: 'Cypher, calculate sqrt(144) * 25 + 50',
          icon: <Calculator className="w-4 h-4 text-[#FF6321]" />,
        },
        {
          label: 'Summarize Today Plans',
          prompt: 'Cypher, what are my core tasks and system status today?',
          icon: <Terminal className="w-4 h-4 text-[#FF6321]" />,
        },
      ],
    },
    {
      title: 'SYSTEM & LOCAL APPS',
      commands: [
        {
          label: 'Launch Calculator',
          prompt: 'Cypher, open Calculator',
          icon: <Layers className="w-4 h-4 text-[#FF6321]" />,
        },
        {
          label: 'Browse YouTube',
          prompt: 'Cypher, open YouTube',
          icon: <Globe className="w-4 h-4 text-[#FF6321]" />,
        },
        {
          label: 'Browse GitHub',
          prompt: 'Cypher, open GitHub',
          icon: <Globe className="w-4 h-4 text-[#FF6321]" />,
        },
        {
          label: 'Open Downloads Folder',
          prompt: 'Cypher, open Downloads',
          icon: <FolderOpen className="w-4 h-4 text-[#FF6321]" />,
        },
      ],
    },
    {
      title: 'SAFETY & VISION CONTROLS',
      commands: [
        {
          label: 'Start Camera HUD Feed',
          prompt: 'Cypher, activate camera vision feed',
          icon: <Camera className="w-4 h-4 text-[#FF6321]" />,
          customAction: () => onNavigateTab('camera'),
        },
        {
          label: 'Run 13 Safety Self-Tests',
          prompt: 'Cypher, run safety diagnostic battery',
          icon: <Shield className="w-4 h-4 text-[#FF6321]" />,
          customAction: () => onNavigateTab('memory'),
        },
      ],
    },
  ];

  return (
    <div
      id="cypher-commands-root"
      className="flex-1 w-full p-4 md:p-6 overflow-y-auto space-y-6 select-none scrollbar-thin scrollbar-thumb-[#FF6321]/20"
    >
      <div className="flex items-center justify-between border-b border-[#FF6321]/20 pb-3">
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-[#FF6321]" />
          <h2 className="text-xs font-mono font-bold tracking-widest text-white uppercase">
            Directive Library
          </h2>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {categories.map((cat, idx) => (
          <div
            key={idx}
            className="p-4 rounded-2xl bg-[#0A0A0A] border border-[#FF6321]/20 space-y-3"
          >
            <h3 className="text-[11px] font-mono font-bold tracking-widest text-[#FF6321] uppercase border-b border-[#FF6321]/15 pb-2">
              {cat.title}
            </h3>

            <div className="space-y-2">
              {cat.commands.map((cmd, cIdx) => (
                <button
                  key={cIdx}
                  onClick={() =>
                    cmd.customAction ? cmd.customAction() : onExecute(cmd.prompt)
                  }
                  className="w-full p-3 rounded-xl bg-[#000000] hover:bg-[#FF6321]/10 border border-[#FF6321]/15 hover:border-[#FF6321]/40 flex items-center justify-between transition-all group text-left active:scale-95"
                >
                  <div className="flex items-center gap-2.5">
                    {cmd.icon}
                    <span className="text-xs font-mono text-white/80 group-hover:text-white">
                      {cmd.label}
                    </span>
                  </div>
                  <span className="text-[#FF6321] opacity-0 group-hover:opacity-100 transition-opacity font-mono text-xs">
                    &rarr;
                  </span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
