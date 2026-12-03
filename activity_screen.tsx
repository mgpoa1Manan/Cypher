/**
 * @file activity_screen.tsx
 * @description Sanitized Security & Action Audit Trail Screen for CYPHER.
 * 
 * Features:
 * - Real-time activity log stream with category and severity filters.
 * - Automatic redaction verification for API keys and sensitive tokens.
 * - Search keyword filter and log clearing utility.
 */

import React, { useEffect, useState } from 'react';
import { ActivityCategory, ActivityLogEntry, ActivitySeverity } from '../types';
import {
  Activity,
  AlertTriangle,
  CheckCircle,
  FileText,
  Filter,
  Info,
  Octagon,
  Search,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { activityLogger } from '../services/activity_logger';

export const ActivityScreen: React.FC = () => {
  const [logs, setLogs] = useState<ActivityLogEntry[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ActivityCategory | 'all'>('all');
  const [selectedSeverity, setSelectedSeverity] = useState<ActivitySeverity | 'all'>('all');

  useEffect(() => {
    const unsub = activityLogger.subscribe((allLogs) => {
      setLogs([...allLogs]);
    });
    return () => unsub();
  }, []);

  const handleClearLogs = () => {
    activityLogger.clear();
  };

  const filteredLogs = logs.filter((log) => {
    if (selectedCategory !== 'all' && log.category !== selectedCategory) return false;
    if (selectedSeverity !== 'all' && log.severity !== selectedSeverity) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return log.message.toLowerCase().includes(q) || log.category.toLowerCase().includes(q);
    }
    return true;
  });

  const getSeverityBadge = (severity: ActivitySeverity) => {
    switch (severity) {
      case 'danger':
        return (
          <span className="flex items-center gap-1.5 text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-red-950/40 text-red-400 border border-red-500/40 shadow-[0_0_8px_rgba(239,68,68,0.2)]">
            <ShieldAlert className="w-3 h-3" />
            BLOCKED / DANGER
          </span>
        );
      case 'warning':
        return (
          <span className="flex items-center gap-1.5 text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-amber-950/40 text-amber-300 border border-amber-500/40 shadow-[0_0_8px_rgba(245,158,11,0.2)]">
            <AlertTriangle className="w-3 h-3" />
            WARNING / STOP
          </span>
        );
      case 'success':
        return (
          <span className="flex items-center gap-1.5 text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-emerald-950/40 text-emerald-300 border border-emerald-500/40 shadow-[0_0_8px_rgba(16,185,129,0.2)]">
            <CheckCircle className="w-3 h-3" />
            SUCCESS
          </span>
        );
      case 'info':
      default:
        return (
          <span className="flex items-center gap-1.5 text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-white/[0.03] text-white/70 border border-white/10">
            <Info className="w-3 h-3 text-cyan-400" />
            INFO
          </span>
        );
    }
  };

  const categories: Array<ActivityCategory | 'all'> = [
    'all',
    'safety',
    'stop',
    'app',
    'file',
    'website',
    'gemini',
    'voice',
    'camera',
    'system',
  ];

  return (
    <div id="activity-screen-root" className="flex-1 flex flex-col p-4 md:p-6 max-w-7xl mx-auto w-full space-y-6 overflow-hidden">
      {/* Header & Log Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#0A0A0A]/90 p-5 rounded-2xl border border-white/5 backdrop-blur-2xl shadow-[0_8px_32px_rgba(0,0,0,0.8)]">
        <div>
          <div className="flex items-center gap-2.5">
            <Activity className="w-5 h-5 text-[#FF6321]" />
            <h2 className="text-sm font-mono font-medium uppercase tracking-widest text-white">
              System Audit & Activity Trail
            </h2>
            <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-white/[0.03] text-white/40 border border-white/5">
              {logs.length} Total Events
            </span>
          </div>
          <p className="text-xs text-white/50 font-sans mt-1">
            Real-time audit log of all assistant actions, safety validations, and system events. All secrets automatically redacted.
          </p>
        </div>

        <button
          id="btn-clear-logs"
          onClick={handleClearLogs}
          className="px-4 py-2 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] text-white/60 hover:text-white border border-white/10 text-xs font-mono uppercase tracking-wider flex items-center gap-2 transition-all self-start sm:self-auto active:scale-95"
        >
          <Trash2 className="w-3.5 h-3.5 text-white/40" />
          Clear Trail
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3 bg-[#0A0A0A]/90 p-4 rounded-2xl border border-white/5 backdrop-blur-2xl">
        {/* Search Field */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-white/30 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search audit trail by keyword or action..."
            className="w-full bg-white/[0.03] border border-white/10 rounded-xl pl-10 pr-4 py-2 text-xs text-white placeholder-white/30 focus:outline-none focus:border-[#FF6321]/60 focus:ring-1 focus:ring-[#FF6321]/40 font-mono"
          />
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-xl text-[10px] font-mono uppercase tracking-widest whitespace-nowrap transition-all border ${
                selectedCategory === cat
                  ? 'bg-[#FF6321]/15 border-[#FF6321]/40 text-[#FF6321] font-semibold shadow-[0_0_10px_rgba(255,99,33,0.15)]'
                  : 'bg-white/[0.02] border-white/5 text-white/40 hover:text-white/80 hover:border-white/10'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Audit Log Table */}
      <div className="flex-1 bg-[#050505] rounded-2xl border border-white/5 overflow-hidden shadow-2xl flex flex-col min-h-[300px]">
        {/* Column Header */}
        <div className="grid grid-cols-12 gap-3 px-5 py-3 bg-[#0A0A0A] border-b border-white/5 text-[10px] font-mono uppercase text-white/40 tracking-widest">
          <div className="col-span-3 sm:col-span-2">Timestamp</div>
          <div className="col-span-3 sm:col-span-2">Category</div>
          <div className="col-span-6 sm:col-span-6">Audit Details</div>
          <div className="hidden sm:block sm:col-span-2 text-right">Status</div>
        </div>

        {/* Rows */}
        <div className="flex-1 overflow-y-auto divide-y divide-white/[0.03] font-mono text-xs scrollbar-thin scrollbar-thumb-white/10">
          {filteredLogs.length === 0 ? (
            <div className="p-12 text-center text-white/40 flex flex-col items-center justify-center space-y-2">
              <FileText className="w-8 h-8 text-white/20" />
              <p className="text-xs font-mono text-white/40">No audit events match the selected criteria.</p>
            </div>
          ) : (
            filteredLogs.map((log) => (
              <div
                key={log.id}
                className="grid grid-cols-12 gap-3 px-5 py-3.5 hover:bg-white/[0.02] items-center transition-colors"
              >
                <div className="col-span-3 sm:col-span-2 text-white/40 text-[11px]">
                  {new Date(log.timestamp).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                  })}
                </div>
                <div className="col-span-3 sm:col-span-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-white/[0.03] border border-white/5 text-[10px] text-cyan-300 uppercase tracking-wider">
                    {log.category}
                  </span>
                </div>
                <div className="col-span-6 sm:col-span-6 text-white/80 truncate pr-2 font-sans text-xs">
                  {log.message}
                </div>
                <div className="hidden sm:flex sm:col-span-2 justify-end">
                  {getSeverityBadge(log.severity)}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
