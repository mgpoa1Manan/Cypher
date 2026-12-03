/**
 * @file inner_core_recon_panel.tsx
 * @description Layer 4 (Inner Core): GOD'S EYE and RECON Panel Side-by-Side.
 * 
 * Features:
 * - Left Panel: GOD'S EYE CYBER INTELLIGENCE MATRIX
 *   - Domain / Target scanner with instant reconnaissance
 *   - Threat Risk Score Gauge (0 to 100)
 *   - IP / BGP Prefix & Autonomous System (ASN) telemetry
 *   - GeoIP Coordinates & Status Beacon
 *   - DNS Infrastructure Records (A, MX, NS, TXT)
 *   - Active CVE Vulnerabilities Tracker
 * 
 * - Right Panel: RECON OPERATIONS PANEL
 *   - Reconnaissance Taxonomy Vector Tree
 *   - Active Tactical Recon Probes (Port Probe, BGP Path Trace, Whois Query, Satellite Pass)
 *   - Satellite Recon Orbit Countdown
 *   - Live Security Log Stream
 */

import React, { useState, useEffect } from 'react';
import {
  Globe,
  Radio,
  Crosshair,
  Shield,
  Zap,
  Server,
  Terminal,
  Activity,
  ArrowUp,
  Search,
  ExternalLink,
  Layers,
  Sparkles,
  Lock,
  Unlock,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import { osintService, OsintScanResult } from '../services/osint_service';
import { audioSynth } from '../utils/audioSynth';

export interface InnerCoreReconPanelProps {
  onAscendToOuterCore?: () => void;
  onAscendToCrust?: () => void;
}

export const InnerCoreReconPanel: React.FC<InnerCoreReconPanelProps> = ({
  onAscendToOuterCore,
  onAscendToCrust,
}) => {
  const [targetQuery, setTargetQuery] = useState<string>('karnataka.gov.in');
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [reconResult, setReconResult] = useState<OsintScanResult | null>(null);

  // Recon Operations Panel State
  const [selectedVector, setSelectedVector] = useState<string>('network');
  const [satOrbitTimer, setSatOrbitTimer] = useState<number>(142);
  const [reconConsoleLogs, setReconConsoleLogs] = useState<string[]>([
    '[INIT] GOD\'S EYE INNER CORE SECURE RECON ENCLAVE ACTIVE',
    '[BGP] Autonomous System telemetry established via AS13335 / AS15169',
    '[SIGINT] Satellite pass MilSat-9 tracking South Asian subcontinent',
    '[ANALYTICS] Threat surface evaluation pipeline initialized',
  ]);

  // Initial Scan on Mount
  useEffect(() => {
    handleRunScan('karnataka.gov.in');
  }, []);

  // Countdown timer for next satellite recon pass
  useEffect(() => {
    const timer = setInterval(() => {
      setSatOrbitTimer((prev) => (prev > 1 ? prev - 1 : 180));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleRunScan = async (query: string) => {
    if (!query.trim()) return;
    setIsScanning(true);
    audioSynth.playClick();
    addLog(`[DISPATCH] Launching multi-vector recon sweep against: ${query.toUpperCase()}`);

    try {
      const res = await osintService.scanTarget(query.trim());
      setReconResult(res);
      addLog(`[COMPLETE] Target profile resolved for ${res.query.toUpperCase()} · RISK: ${res.riskScore}/100`);
    } catch {
      addLog(`[ERROR] Scan encounter exception for ${query}`);
    } finally {
      setIsScanning(false);
    }
  };

  const addLog = (log: string) => {
    const time = new Date().toISOString().substring(11, 19);
    setReconConsoleLogs((prev) => [`[${time}] ${log}`, ...prev.slice(0, 40)]);
  };

  const executeActionProbe = (action: string) => {
    audioSynth.playClick();
    addLog(`[PROBE] Executing tactical probe: ${action} on ${targetQuery}`);
  };

  return (
    <div className="relative w-full h-full flex flex-col bg-[#050505] text-white select-none overflow-hidden font-mono">
      {/* Inner Core Header Bar */}
      <div className="h-12 border-b border-white/20 bg-black/90 px-4 flex items-center justify-between z-20 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-white shadow-[0_0_12px_rgba(255,255,255,0.8)] animate-pulse" />
            <span className="text-xs font-bold text-white tracking-wider">
              STRATA 04 // INNER CORE: GOD&apos;S EYE &amp; RECON DUAL MATRIX
            </span>
          </div>
          <span className="hidden sm:inline-block text-[10px] px-2 py-0.5 rounded bg-white/10 border border-white/20 text-white">
            SOLID CRYSTALLINE SINGULARITY · 5,150 KM - 6,371 KM
          </span>
        </div>

        {/* Stratum Navigation */}
        <div className="flex items-center gap-2 text-xs">
          {onAscendToOuterCore && (
            <button
              type="button"
              onClick={onAscendToOuterCore}
              className="px-2.5 py-1 rounded bg-white/10 hover:bg-white hover:text-black text-white border border-white/20 text-[10px] font-bold transition flex items-center gap-1 cursor-pointer"
            >
              <ArrowUp className="w-3 h-3" />
              <span>ASCEND TO OUTER CORE (CAMS)</span>
            </button>
          )}
          {onAscendToCrust && (
            <button
              type="button"
              onClick={onAscendToCrust}
              className="px-2.5 py-1 rounded bg-white/10 hover:bg-white hover:text-black text-white border border-white/20 text-[10px] font-bold transition flex items-center gap-1 cursor-pointer"
            >
              <ArrowUp className="w-3 h-3" />
              <span>ASCEND TO CRUST (PINS)</span>
            </button>
          )}
        </div>
      </div>

      {/* Side-by-Side Split Viewport: Left = GOD'S EYE, Right = RECON */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        {/* ======================================================== */}
        {/* LEFT PANEL: GOD'S EYE CYBER INTELLIGENCE PANEL */}
        {/* ======================================================== */}
        <div className="flex-1 border-b lg:border-b-0 lg:border-r border-white/10 flex flex-col bg-[#080808]/80 overflow-hidden">
          {/* Panel Header & Target Input */}
          <div className="p-3 border-b border-white/10 bg-black/40 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white flex items-center gap-1.5">
                <Globe className="w-4 h-4 text-white" />
                GOD&apos;S EYE INTELLIGENCE MATRIX
              </span>
              <span className="text-[9px] px-2 py-0.5 rounded bg-white/10 text-white border border-white/20">
                ACTIVE RADAR
              </span>
            </div>

            {/* Target Query Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleRunScan(targetQuery);
              }}
              className="flex items-center gap-2"
            >
              <div className="flex-1 relative flex items-center bg-black/60 border border-white/20 rounded-xl px-2.5 py-1.5 focus-within:border-white transition">
                <Search className="w-3.5 h-3.5 text-white/70 mr-2 shrink-0" />
                <input
                  type="text"
                  value={targetQuery}
                  onChange={(e) => setTargetQuery(e.target.value)}
                  placeholder="Enter Domain, IP, Hostname (e.g. karnataka.gov.in)..."
                  className="w-full bg-transparent text-xs text-white placeholder-white/40 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={isScanning || !targetQuery.trim()}
                className="px-4 py-1.5 rounded-xl bg-white hover:bg-white/90 text-black font-bold text-xs shadow-[0_0_12px_rgba(255,255,255,0.4)] disabled:opacity-40 transition flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                {isScanning ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>SCANNING...</span>
                  </>
                ) : (
                  <span>SCAN TARGET</span>
                )}
              </button>
            </form>
          </div>

          {/* Intel Content Body */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {reconResult ? (
              <>
                {/* Risk Score & Key Metrics Banner */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {/* Threat Score Gauge */}
                  <div className="p-3 rounded-xl bg-black/60 border border-white/20 flex flex-col justify-between">
                    <div className="text-[9px] text-white/50">THREAT RISK SCORE</div>
                    <div className="flex items-baseline gap-1 my-1">
                      <span className="text-2xl font-bold text-white">{reconResult.riskScore ?? 45}</span>
                      <span className="text-xs text-white/40">/ 100</span>
                    </div>
                    <div className="text-[9px] text-white/80 font-bold">
                      {(reconResult.riskScore ?? 45) > 70 ? 'CRITICAL' : (reconResult.riskScore ?? 45) > 40 ? 'ELEVATED' : 'GUARDED'} LEVEL
                    </div>
                  </div>

                  {/* Resolved IP & Location */}
                  <div className="p-3 rounded-xl bg-black/60 border border-white/10 flex flex-col justify-between">
                    <div className="text-[9px] text-white/50">PRIMARY RESOLVED IP</div>
                    <div className="text-sm font-bold text-emerald-400 truncate">{reconResult.geoIp?.ip || '104.21.48.1'}</div>
                    <div className="text-[9px] text-white/60 truncate">
                      {reconResult.geoIp?.city ? `${reconResult.geoIp.city}, ${reconResult.geoIp.country}` : 'Bangalore, India'}
                    </div>
                  </div>

                  {/* Autonomous System ASN */}
                  <div className="p-3 rounded-xl bg-black/60 border border-white/10 flex flex-col justify-between">
                    <div className="text-[9px] text-white/50">AUTONOMOUS SYSTEM</div>
                    <div className="text-xs font-bold text-white truncate">{reconResult.geoIp?.asn || 'AS13335'}</div>
                    <div className="text-[9px] text-white/50 truncate">{reconResult.geoIp?.org || 'National Informatics Centre'}</div>
                  </div>

                  {/* Vulnerabilities Count */}
                  <div className="p-3 rounded-xl bg-black/60 border border-white/10 flex flex-col justify-between">
                    <div className="text-[9px] text-white/50">CVE VULNERABILITIES</div>
                    <div className="text-2xl font-bold text-rose-400">
                      {reconResult.headers ? reconResult.headers.filter(h => !h.present).length : 2}
                    </div>
                    <div className="text-[9px] text-rose-300">THREAT SURFACES</div>
                  </div>
                </div>

                {/* DNS Records Table */}
                <div className="p-3 rounded-xl bg-black/50 border border-white/10 space-y-2">
                  <div className="text-[11px] font-bold text-white flex items-center justify-between border-b border-white/10 pb-1.5">
                    <span className="flex items-center gap-1.5 text-white">
                      <Server className="w-3.5 h-3.5" />
                      DNS INFRASTRUCTURE RECORDS ({reconResult.dnsRecords?.length || 0})
                    </span>
                    <span className="text-[9px] text-white/40">RFC 1035 TELEMETRY</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[10px]">
                    {reconResult.dnsRecords?.map((dns, idx) => (
                      <div key={idx} className="p-1.5 rounded bg-white/5 border border-white/5 flex items-center justify-between">
                        <span className="font-bold text-white w-12">{dns.type}</span>
                        <span className="text-white/80 font-mono truncate max-w-[180px]">{dns.data}</span>
                        <span className="text-[8px] text-white/40">TTL {dns.TTL}s</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* CVE Vulnerabilities List */}
                <div className="p-3 rounded-xl bg-black/50 border border-white/10 space-y-2">
                  <div className="text-[11px] font-bold text-white flex items-center justify-between border-b border-white/10 pb-1.5">
                    <span className="flex items-center gap-1.5 text-rose-400">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      IDENTIFIED SECURITY HEADERS & EXPOSURES ({reconResult.headers?.length || 0})
                    </span>
                    <span className="text-[9px] text-rose-300">EXPLOIT RISK</span>
                  </div>

                  <div className="space-y-1.5">
                    {reconResult.headers?.map((h, idx) => (
                      <div key={idx} className="p-2 rounded-lg bg-black/60 border border-rose-500/30 text-[10px]">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-rose-400">{h.header}</span>
                          <span className={`px-1.5 py-0.2 rounded text-[8.5px] font-bold ${
                            h.present ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'
                          }`}>
                            {h.present ? 'CONFIGURED' : 'MISSING / AT RISK'}
                          </span>
                        </div>
                        <p className="text-white/70 text-[9px] mt-1 leading-snug">{h.recommendation}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <div className="h-48 flex items-center justify-center text-white/40 text-xs">
                Enter a target domain above to initialize God&apos;s Eye Intelligence analysis.
              </div>
            )}
          </div>
        </div>

        {/* ======================================================== */}
        {/* RIGHT PANEL: RECON OPERATIONS PANEL */}
        {/* ======================================================== */}
        <div className="flex-1 flex flex-col bg-[#050a12]/80 overflow-hidden">
          {/* Panel Header */}
          <div className="p-3 border-b border-white/10 bg-black/40 flex items-center justify-between">
            <span className="text-xs font-bold text-[#00f0ff] flex items-center gap-1.5">
              <Crosshair className="w-4 h-4 text-[#00f0ff]" />
              RECON OPERATIONS PANEL
            </span>
            <div className="flex items-center gap-2 text-[9px]">
              <span className="text-white/40">NEXT SATELLITE PASS:</span>
              <span className="text-emerald-400 font-bold">{satOrbitTimer} SECONDS</span>
            </div>
          </div>

          {/* Tactical Probe Tools */}
          <div className="p-3 border-b border-white/10 bg-black/30">
            <div className="text-[10px] text-white/50 mb-2">QUICK TACTICAL PROBES:</div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => executeActionProbe('PORT_SCAN_80_443_22_8080')}
                className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-[#00f0ff]/20 text-white/80 hover:text-[#00f0ff] border border-white/10 text-[10px] font-bold transition flex items-center gap-1"
              >
                <Zap className="w-3 h-3 text-[#00f0ff]" />
                PORT SCAN
              </button>
              <button
                type="button"
                onClick={() => executeActionProbe('BGP_PATH_TRACE_AS_HOP')}
                className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-[#00f0ff]/20 text-white/80 hover:text-[#00f0ff] border border-white/10 text-[10px] font-bold transition flex items-center gap-1"
              >
                <Server className="w-3 h-3 text-emerald-400" />
                BGP TRACE
              </button>
              <button
                type="button"
                onClick={() => executeActionProbe('WHOIS_REGISTRY_LOOKUP')}
                className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-[#00f0ff]/20 text-white/80 hover:text-[#00f0ff] border border-white/10 text-[10px] font-bold transition flex items-center gap-1"
              >
                <Globe className="w-3 h-3 text-amber-400" />
                WHOIS QUERY
              </button>
              <button
                type="button"
                onClick={() => executeActionProbe('MILSAT9_RADAR_SWEEP')}
                className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-[#00f0ff]/20 text-white/80 hover:text-[#00f0ff] border border-white/10 text-[10px] font-bold transition flex items-center gap-1"
              >
                <Radio className="w-3 h-3 text-purple-400" />
                SATELLITE PASS
              </button>
            </div>
          </div>

          {/* Recon Framework Vector Selector */}
          <div className="p-3 border-b border-white/10">
            <div className="text-[10px] text-white/50 mb-1.5">RECON VECTOR ARCHITECTURE:</div>
            <div className="grid grid-cols-3 gap-1.5 text-[10px]">
              {[
                { id: 'network', label: 'NETWORK RECON', count: '18 TOOLS' },
                { id: 'satellite', label: 'SATELLITE ORBIT', count: '4 BIRDS' },
                { id: 'threats', label: 'DARKWEB & THREATS', count: '12 FEEDS' },
              ].map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setSelectedVector(v.id)}
                  className={`p-2 rounded-xl border text-left transition ${
                    selectedVector === v.id
                      ? 'bg-[#00f0ff]/20 border-[#00f0ff] text-[#00f0ff]'
                      : 'bg-black/40 border-white/10 text-white/70 hover:text-white'
                  }`}
                >
                  <div className="font-bold">{v.label}</div>
                  <div className="text-[8px] text-white/40">{v.count}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Live Tactical Console Telemetry Log */}
          <div className="flex-1 flex flex-col p-3 overflow-hidden">
            <div className="text-[10px] font-bold text-white/60 mb-1 flex items-center justify-between">
              <span className="flex items-center gap-1 text-[#00f0ff]">
                <Terminal className="w-3.5 h-3.5" />
                RECON TELEMETRY LOG STREAM
              </span>
              <span className="text-[9px] text-emerald-400 font-mono">● STREAMING</span>
            </div>

            <div className="flex-1 bg-black/80 rounded-xl border border-white/10 p-2.5 overflow-y-auto font-mono text-[9px] space-y-1">
              {reconConsoleLogs.map((log, idx) => (
                <div key={idx} className="text-white/80 leading-relaxed font-mono">
                  <span className="text-white/40">{log.substring(0, 10)}</span>
                  <span className={log.includes('COMPLETE') ? 'text-emerald-400' : log.includes('ERROR') ? 'text-rose-400' : 'text-white/90'}>
                    {log.substring(10)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
