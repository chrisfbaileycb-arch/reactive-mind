/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { X, Cloud, Check, Lock, Sparkles, Smartphone, ShieldCheck } from 'lucide-react';
import { PlanTier } from '../types';

interface UpgradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  triggerFeature?: string;
  planTier: PlanTier;
  onUnlockPaidTier: () => void;
  onStayFreeTier: () => void;
}

export const UpgradeModal: React.FC<UpgradeModalProps> = ({
  isOpen,
  onClose,
  triggerFeature,
  planTier,
  onUnlockPaidTier,
  onStayFreeTier,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 bg-slate-50 border-b border-slate-200 flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-blue-600">
              <Cloud size={14} />
              <span>Cloud-Connected Life OS</span>
            </div>
            <h2 className="font-display text-xl font-extrabold text-slate-900">
              {triggerFeature
                ? `Unlock ${triggerFeature} with Cloud Sync`
                : 'Upgrade to Cloud-Connected Life OS'}
            </h2>
            <p className="text-xs text-slate-600">
              Your local 3D spheres, local folders, and manual web links stay 100% free forever with zero server lock-in.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200/70 transition-colors"
            aria-label="Close upgrade modal"
          >
            <X size={18} />
          </button>
        </div>

        {/* Comparison Grid */}
        <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Free Tier */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-display text-sm font-extrabold text-slate-900">
                  Free Local Tier
                </span>
                <span className="text-xs font-bold text-emerald-700">$0 Forever</span>
              </div>
              <p className="text-[11px] text-slate-500">
                100% client-side in your browser. Zero cloud fees, zero login required.
              </p>
              <ul className="space-y-2 text-xs text-slate-700">
                <li className="flex items-start gap-2">
                  <Check size={14} className="text-emerald-600 shrink-0 mt-0.5" />
                  <span>Full 3D tactile spheres &amp; all 5 spatial layouts</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check size={14} className="text-emerald-600 shrink-0 mt-0.5" />
                  <span>Unlimited local folders &amp; files on this device</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check size={14} className="text-emerald-600 shrink-0 mt-0.5" />
                  <span>Unlimited 1-tap web links (Tripadvisor, King Soopers, Amazon, etc.)</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check size={14} className="text-emerald-600 shrink-0 mt-0.5" />
                  <span>Manual JSON Export &amp; Import backup</span>
                </li>
              </ul>
            </div>
            <button
              type="button"
              onClick={() => {
                onStayFreeTier();
                onClose();
              }}
              className="w-full py-2.5 px-3 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors"
            >
              {planTier === 'free' ? 'Continue on Free Tier' : 'Switch to Free Local Tier'}
            </button>
          </div>

          {/* Paid Tier */}
          <div className="p-4 rounded-xl border-2 border-blue-600 bg-blue-50/40 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-display text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                  <Sparkles size={14} className="text-blue-600" />
                  Paid Cloud Tier
                </span>
                <span className="text-xs font-bold text-blue-700">Life OS Sync</span>
              </div>
              <p className="text-[11px] text-slate-600">
                Real-time Phone ↔ Desktop sync plus live deep-link connectors.
              </p>
              <ul className="space-y-2 text-xs text-slate-800">
                <li className="flex items-start gap-2">
                  <Smartphone size={14} className="text-blue-600 shrink-0 mt-0.5" />
                  <span>Real-time Phone ↔ Desktop PC cloud sync</span>
                </li>
                <li className="flex items-start gap-2">
                  <Lock size={14} className="text-blue-600 shrink-0 mt-0.5" />
                  <span>Live deep-link connectors: Gmail, Outlook, Google Drive, WhatsApp &amp; Discord</span>
                </li>
                <li className="flex items-start gap-2">
                  <Sparkles size={14} className="text-blue-600 shrink-0 mt-0.5" />
                  <span>Full stateful Mr. Reactive concierge &amp; auto-sorting</span>
                </li>
                <li className="flex items-start gap-2">
                  <ShieldCheck size={14} className="text-blue-600 shrink-0 mt-0.5" />
                  <span>Zero third-party password storage — native browser sign-in only</span>
                </li>
              </ul>
            </div>
            <button
              type="button"
              onClick={() => {
                onUnlockPaidTier();
                onClose();
              }}
              className="w-full py-2.5 px-3 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-xl shadow-sm transition-colors"
            >
              {planTier === 'paid' ? 'Paid Tier Active' : 'Enable Paid Cloud Tier'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
