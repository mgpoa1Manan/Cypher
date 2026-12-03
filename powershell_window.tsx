/**
 * @file powershell_window.tsx
 * @description Authentic Windows PowerShell Terminal Emulator with live command execution.
 */

import React, { useState, useEffect, useRef } from 'react';
import { powershellService } from '../services/powershell_service';
import { PowerShellExecutionResult } from '../types';
import { Terminal, Play, Folder, RefreshCw, Maximize2, X, FileText, CheckCircle, AlertTriangle } from 'lucide-react';

interface PowerShellWindowProps {
  onClose?: () => void;
  onExecuteCommand?: (cmd: string) => void;
}

interface TerminalEntry {
  id: string;
  command: string;
  stdout: string;
  stderr?: string;
  exitCode: number;
  timestamp: number;
}

export const PowerShellWindow: React.FC<PowerShellWindowProps> = ({ onClose, onExecuteCommand }) => {
  const [entries, setEntries] = useState<TerminalEntry[]>([
    {
      id: 'init_1',
      command: '',
      stdout: 'Windows PowerShell\nCopyright (C) Microsoft Corporation. All rights reserved.\n\nType "Start-Process <app>" to launch applications or "Invoke-Item <file>" to open files.\nTry cmdlets: Get-Process, Get-Date, Get-ChildItem, Get-Service, Clear-Host.\n',
      exitCode: 0,
      timestamp: Date.now(),
    },
  ]);
  const [inputVal, setInputVal] = useState('');
  const [isExecuting, setIsExecuting] = useState(false);
  const [currentDir, setCurrentDir] = useState('C:\\Users\\Admin');
  const [historyIndex, setHistoryIndex] = useState<number | null>(null);

  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setCurrentDir(powershellService.getCurrentDirectory());

    const unsub = powershellService.onCommandExecuted((res: PowerShellExecutionResult) => {
      if (res.stdout === '__CLEAR__') {
        setEntries([]);
        return;
      }

      setEntries((prev) => [
        ...prev,
        {
          id: `entry_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
          command: res.command,
          stdout: res.stdout,
          stderr: res.stderr,
          exitCode: res.exitCode,
          timestamp: Date.now(),
        },
      ]);
    });

    return unsub;
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [entries]);

  const runCommand = async (cmdToRun: string) => {
    const trimmed = cmdToRun.trim();
    if (!trimmed) return;

    setIsExecuting(true);
    setInputVal('');
    setHistoryIndex(null);

    try {
      const res = await powershellService.execute(trimmed);
      if (res.stdout === '__CLEAR__') {
        setEntries([]);
      } else {
        setEntries((prev) => [
          ...prev,
          {
            id: `entry_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
            command: trimmed,
            stdout: res.stdout,
            stderr: res.stderr,
            exitCode: res.exitCode,
            timestamp: Date.now(),
          },
        ]);
      }
    } catch (err: any) {
      setEntries((prev) => [
        ...prev,
        {
          id: `entry_${Date.now()}`,
          command: trimmed,
          stdout: '',
          stderr: err.message || 'Execution error',
          exitCode: 1,
          timestamp: Date.now(),
        },
      ]);
    } finally {
      setIsExecuting(false);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      runCommand(inputVal);
    } else if (e.key === 'ArrowUp') {
      const hist = powershellService.getHistory();
      if (hist.length > 0) {
        const nextIdx = historyIndex === null ? hist.length - 1 : Math.max(0, historyIndex - 1);
        setHistoryIndex(nextIdx);
        setInputVal(hist[nextIdx] || '');
      }
    } else if (e.key === 'ArrowDown') {
      const hist = powershellService.getHistory();
      if (historyIndex !== null) {
        const nextIdx = historyIndex + 1;
        if (nextIdx < hist.length) {
          setHistoryIndex(nextIdx);
          setInputVal(hist[nextIdx] || '');
        } else {
          setHistoryIndex(null);
          setInputVal('');
        }
      }
    }
  };

  const quickCmdlets = [
    { label: 'Start-Process notepad', cmd: 'Start-Process notepad' },
    { label: 'Start-Process calc', cmd: 'Start-Process calc' },
    { label: 'Invoke-Item notes.txt', cmd: 'Invoke-Item C:\\Users\\Admin\\Documents\\notes.txt' },
    { label: 'Get-Process', cmd: 'Get-Process' },
    { label: 'Get-Date', cmd: 'Get-Date' },
    { label: 'Get-ChildItem', cmd: 'Get-ChildItem' },
    { label: 'Get-Service', cmd: 'Get-Service' },
    { label: 'Clear-Host', cmd: 'Clear-Host' },
  ];

  return (
    <div className="flex flex-col h-full bg-[#0c0c14] text-gray-200 font-mono text-xs select-text">
      {/* Title Bar */}
      <div className="flex items-center justify-between px-3 py-2 bg-[#181824] border-b border-white/10 select-none">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-blue-500 flex items-center justify-center text-[8px] font-bold text-black">
            PS
          </div>
          <span className="font-semibold text-white/90 text-xs tracking-wide">
            Administrator: Windows PowerShell (Virtual Host)
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setEntries([])}
            title="Clear Terminal"
            className="p-1 hover:bg-white/10 rounded text-gray-400 hover:text-white transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
          {onClose && (
            <button
              onClick={onClose}
              title="Close Terminal"
              className="p-1 hover:bg-red-500 hover:text-white rounded text-gray-400 transition"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Quick Action Chips */}
      <div className="flex items-center gap-1.5 p-2 bg-[#12121c] border-b border-white/5 overflow-x-auto select-none no-scrollbar">
        <span className="text-[10px] text-gray-400 uppercase tracking-wider pl-1 shrink-0 font-bold">
          Cmdlets:
        </span>
        {quickCmdlets.map((chip) => (
          <button
            key={chip.cmd}
            onClick={() => runCommand(chip.cmd)}
            className="px-2 py-1 rounded bg-white/5 hover:bg-blue-600/30 hover:text-blue-200 text-gray-300 border border-white/10 text-[11px] whitespace-nowrap transition cursor-pointer"
          >
            {chip.label}
          </button>
        ))}
      </div>

      {/* Terminal Screen Body */}
      <div
        className="flex-1 p-3 overflow-y-auto space-y-2 bg-[#012456] text-[#cccccc] font-mono leading-relaxed"
        onClick={() => inputRef.current?.focus()}
      >
        {entries.map((entry) => (
          <div key={entry.id} className="space-y-0.5">
            {entry.command && (
              <div className="flex items-center gap-2 text-white font-semibold">
                <span className="text-yellow-400">PS {currentDir}&gt;</span>
                <span>{entry.command}</span>
              </div>
            )}
            {entry.stdout && (
              <pre className="whitespace-pre-wrap font-mono text-[11px] text-gray-200 pl-2">
                {entry.stdout}
              </pre>
            )}
            {entry.stderr && (
              <pre className="whitespace-pre-wrap font-mono text-[11px] text-red-400 bg-red-950/30 p-1.5 rounded border border-red-900/50 pl-2">
                {entry.stderr}
              </pre>
            )}
          </div>
        ))}

        {/* Live Input Line */}
        <div className="flex items-center gap-2 text-white pt-1">
          <span className="text-yellow-400 font-semibold shrink-0">PS {currentDir}&gt;</span>
          <input
            ref={inputRef}
            type="text"
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isExecuting}
            autoFocus
            className="flex-1 bg-transparent text-white font-mono text-xs focus:outline-none placeholder-white/20"
            placeholder={isExecuting ? 'Executing command...' : 'Type PowerShell command (e.g. Start-Process notepad)...'}
          />
          {isExecuting && (
            <div className="w-2 h-4 bg-yellow-400 animate-pulse shrink-0"></div>
          )}
        </div>

        <div ref={bottomRef} />
      </div>

      {/* Status Footer */}
      <div className="flex items-center justify-between px-3 py-1.5 bg-[#10101a] border-t border-white/10 text-[10px] text-gray-400 select-none">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1 text-emerald-400">
            <CheckCircle className="w-3 h-3" /> Ready
          </span>
          <span>Target: Windows Sandbox Shell</span>
        </div>
        <div>Press Enter to Execute · Up/Down for History</div>
      </div>
    </div>
  );
};
