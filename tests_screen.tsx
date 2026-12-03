/**
 * @file tests_screen.tsx
 * @description Interactive Verification & Automated Test Runner Screen for CYPHER.
 * 
 * Verifies all 13 core safety, cancellation, privacy, and functional requirements.
 */

import React, { useState } from 'react';
import { TestCaseResult } from '../types';
import {
  CheckCircle2,
  CheckSquare,
  Clock,
  Play,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { runAllTests } from '../tests/test_suite';

export const TestsScreen: React.FC = () => {
  const [testResults, setTestResults] = useState<TestCaseResult[]>([]);
  const [isRunning, setIsRunning] = useState(false);

  const handleRunTests = async () => {
    setIsRunning(true);
    setTestResults([]);
    const results = await runAllTests((singleResult) => {
      setTestResults((prev) => [...prev, singleResult]);
    });
    setIsRunning(false);
  };

  const totalPassed = testResults.filter((r) => r.passed).length;
  const totalCount = testResults.length;

  return (
    <div id="tests-screen-root" className="flex-1 flex flex-col p-4 md:p-6 max-w-5xl mx-auto w-full space-y-6 overflow-y-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#0A0A0A]/90 p-5 rounded-2xl border border-white/5 backdrop-blur-2xl shadow-[0_8px_32px_rgba(0,0,0,0.8)]">
        <div>
          <div className="flex items-center gap-2.5">
            <CheckSquare className="w-5 h-5 text-[#FF6321]" />
            <h2 className="text-sm font-mono font-medium uppercase tracking-widest text-white">
              Automated Safety & Feature Test Suite
            </h2>
          </div>
          <p className="text-xs text-white/50 font-sans mt-1">
            Validates emergency STOP interruption, Gemini sandboxing, permitted folders, process boundaries, and log sanitization.
          </p>
        </div>

        <button
          id="btn-run-all-tests"
          onClick={handleRunTests}
          disabled={isRunning}
          className="px-4 py-2.5 rounded-xl bg-[#FF6321] hover:bg-[#ff7539] disabled:opacity-40 text-black font-mono text-xs uppercase tracking-wider font-semibold shadow-[0_0_20px_rgba(255,99,33,0.3)] border border-transparent flex items-center gap-2 transition-all active:scale-95 self-start sm:self-auto"
        >
          {isRunning ? <RotateCcw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4 fill-black" />}
          <span>{isRunning ? 'Running Tests...' : 'Run All 13 Tests'}</span>
        </button>
      </div>

      {/* Progress / Results summary banner */}
      {testResults.length > 0 && (
        <div className={`p-4 rounded-2xl border flex items-center justify-between font-mono text-xs ${
          totalPassed === totalCount
            ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-300 shadow-[0_0_15px_rgba(16,185,129,0.15)]'
            : 'bg-amber-950/30 border-amber-500/40 text-amber-300 shadow-[0_0_15px_rgba(245,158,11,0.15)]'
        }`}>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5" />
            <span>
              Validation Complete: {totalPassed} of {totalCount} test assertions PASSED.
            </span>
          </div>
          <span className="text-[11px] text-white/40">100% Deterministic Local Assertions</span>
        </div>
      )}

      {/* Test List */}
      <div className="space-y-3">
        {testResults.length === 0 && !isRunning && (
          <div className="bg-[#0A0A0A]/90 border border-white/5 rounded-2xl p-12 text-center text-white/40 space-y-2 backdrop-blur-2xl">
            <p className="text-sm font-mono text-white/60">Test suite ready.</p>
            <p className="text-xs text-white/40">
              Click &apos;Run All 13 Tests&apos; to execute the full automated safety, cancellation, and privacy validation battery.
            </p>
          </div>
        )}

        {testResults.map((result, idx) => (
          <div
            key={result.id}
            className={`p-4 rounded-2xl border transition-all ${
              result.passed
                ? 'bg-[#0A0A0A]/90 border-white/5 hover:border-white/10'
                : 'bg-red-950/20 border-red-500/40'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="mt-0.5">
                  {result.passed ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                  ) : (
                    <XCircle className="w-5 h-5 text-red-400 shrink-0" />
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-white/40">#{idx + 1}</span>
                    <h3 className="text-sm font-semibold text-white/90">{result.name}</h3>
                  </div>
                  <p className="text-xs text-white/50 mt-0.5">{result.description}</p>
                  <p className="text-xs font-mono text-white/80 mt-2 bg-white/[0.03] p-2.5 rounded-xl border border-white/5">
                    {result.details}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 text-[10px] font-mono text-white/40 shrink-0">
                <Clock className="w-3 h-3" />
                <span>{result.executionTimeMs.toFixed(1)}ms</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
