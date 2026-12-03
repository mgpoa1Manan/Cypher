/**
 * @file confirmation_modal.tsx
 * @description Safe System Confirmation & Disambiguation Modal for CYPHER.
 * 
 * Safety: Guarantees explicit user consent before performing any external OS action.
 */

import React, { useState } from 'react';
import { ConfirmationRequest } from '../types';
import { AlertTriangle, CheckCircle, HelpCircle, ShieldAlert, X } from 'lucide-react';

interface ConfirmationModalProps {
  request: ConfirmationRequest | null;
  onClose: () => void;
}

export const ConfirmationModal: React.FC<ConfirmationModalProps> = ({ request, onClose }) => {
  const [selectedOptionId, setSelectedOptionId] = useState<string>('');

  if (!request) return null;

  const handleConfirm = () => {
    if (request.type === 'ambiguous_choice') {
      if (!selectedOptionId && request.options && request.options.length > 0) {
        request.onConfirm(request.options[0].id);
      } else {
        request.onConfirm(selectedOptionId);
      }
    } else {
      request.onConfirm();
    }
    onClose();
  };

  const handleCancel = () => {
    request.onCancel();
    onClose();
  };

  return (
    <div
      id="cypher-confirmation-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in duration-200"
    >
      <div
        id="cypher-confirmation-dialog"
        className="w-full max-w-lg bg-[#0A0A0A] border border-white/20 rounded-2xl shadow-[0_16px_60px_rgba(0,0,0,0.9),0_0_30px_rgba(255,255,255,0.1)] backdrop-blur-2xl overflow-hidden flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/5 bg-[#0e0e0e]">
          <div className="flex items-center gap-2.5">
            {request.type === 'app_close' ? (
              <AlertTriangle className="w-5 h-5 text-amber-400" />
            ) : request.type === 'ambiguous_choice' ? (
              <HelpCircle className="w-5 h-5 text-cyan-400" />
            ) : (
              <ShieldAlert className="w-5 h-5 text-white" />
            )}
            <h3 className="text-sm font-semibold text-white font-mono uppercase tracking-wider">
              {request.title}
            </h3>
          </div>
          <button
            onClick={handleCancel}
            className="p-1.5 rounded-xl text-white/40 hover:text-white hover:bg-white/5 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4 text-xs text-white/80 font-sans">
          <p className="leading-relaxed text-sm text-white/90">{request.message}</p>

          {/* Target details box */}
          {request.targetName && (
            <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/5 space-y-1">
              <div className="text-[10px] uppercase tracking-widest font-mono text-white/40">Target Item</div>
              <div className="text-sm font-medium text-white font-mono">{request.targetName}</div>
              {request.targetDetails && (
                <div className="text-xs text-white/50 font-mono">{request.targetDetails}</div>
              )}
            </div>
          )}

          {/* Ambiguous options selector */}
          {request.options && request.options.length > 0 && (
            <div className="space-y-2 mt-3">
              <div className="text-[10px] font-mono uppercase tracking-widest text-white/40">Select Option:</div>
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-white/10">
                {request.options.map((opt, idx) => {
                  const isSelected = selectedOptionId === opt.id || (!selectedOptionId && idx === 0);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSelectedOptionId(opt.id)}
                      className={`w-full text-left p-3 rounded-xl border transition-all flex items-center justify-between ${
                        isSelected
                          ? 'bg-white/15 border-white/50 text-white shadow-[0_0_12px_rgba(255,255,255,0.15)]'
                          : 'bg-white/[0.02] border-white/5 text-white/70 hover:border-white/15'
                      }`}
                    >
                      <div>
                        <div className="font-medium text-xs">{opt.label}</div>
                        {opt.details && <div className="text-[10px] text-white/40 font-mono mt-0.5">{opt.details}</div>}
                      </div>
                      {isSelected && <CheckCircle className="w-4 h-4 text-white shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Safety Policy Notice */}
          <div className="text-[11px] text-white/40 font-mono border-t border-white/5 pt-3">
            Safety Policy: CYPHER never launches or executes external actions without your explicit permission.
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 bg-[#0A0A0A] border-t border-white/5">
          <button
            type="button"
            onClick={handleCancel}
            className="px-4 py-2 rounded-xl text-xs font-mono uppercase tracking-wider text-white/60 hover:text-white bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className={`px-5 py-2 rounded-xl text-xs font-medium uppercase font-mono tracking-wider transition-all flex items-center gap-1.5 active:scale-95 cursor-pointer ${
              request.type === 'app_close'
                ? 'bg-red-500 hover:bg-red-400 text-white shadow-[0_0_15px_rgba(239,68,68,0.3)]'
                : 'bg-white hover:bg-white/90 text-black font-semibold shadow-[0_0_15px_rgba(255,255,255,0.3)]'
            }`}
          >
            Confirm & Proceed
          </button>
        </div>
      </div>
    </div>
  );
};
