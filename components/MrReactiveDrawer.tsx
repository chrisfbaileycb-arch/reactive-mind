/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import {
  X,
  Compass,
  Plus,
  Play,
  FolderOpen,
  Link2,
  Cloud,
  CheckCircle2,
  ArrowRight,
  Download,
  Sparkles,
  ExternalLink,
} from 'lucide-react';
import {
  MindCategory,
  MindFileNode,
  StorageConnectorConfig,
  PlanTier,
  MrReactiveProgress,
} from '../types';
import { parseUrlToQuickNode } from '../data/initialData';

interface MrReactiveDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  planTier: PlanTier;
  categories: MindCategory[];
  files: MindFileNode[];
  connectors: StorageConnectorConfig[];
  progress: MrReactiveProgress;
  onUpdateProgress: (patch: Partial<MrReactiveProgress>) => void;
  onQuickAddNode: (node: MindFileNode, targetCategory?: MindCategory) => void;
  onCreateCluster: (name: string, color: string) => MindCategory;
  onRunMicroDemo: (demo: 'hawaii' | 'grocery' | 'share-capture') => void;
  onOpenLocalFolderPicker: () => void;
  onTriggerPaidUpgrade: (featureName: string) => void;
  onExportBackup: () => void;
}

const QUICK_STARTER_LINKS = [
  { label: 'King Soopers', url: 'https://www.kingsoopers.com/', cluster: 'grocery-run' },
  { label: 'Tripadvisor', url: 'https://www.tripadvisor.com/', cluster: 'hawaii-trip' },
  { label: 'Amazon Cart', url: 'https://www.amazon.com/gp/cart/view.html', cluster: 'grocery-run' },
  { label: 'Walmart Pickup', url: 'https://www.walmart.com/grocery', cluster: 'grocery-run' },
];

const QUICK_SPHERE_COLORS = ['#06B6D4', '#F97316', '#EC4899', '#8B5CF6', '#10B981', '#2563EB'];

export const MrReactiveDrawer: React.FC<MrReactiveDrawerProps> = ({
  isOpen,
  onClose,
  planTier,
  categories,
  files,
  connectors,
  progress,
  onUpdateProgress,
  onQuickAddNode,
  onCreateCluster,
  onRunMicroDemo,
  onOpenLocalFolderPicker,
  onTriggerPaidUpgrade,
  onExportBackup,
}) => {
  const [urlInput, setUrlInput] = useState('');
  const [titleInput, setTitleInput] = useState('');
  const [selectedClusterId, setSelectedClusterId] = useState<string>(
    categories[0]?.id || 'hawaii-trip'
  );
  const [newSphereName, setNewSphereName] = useState('');
  const [newSphereColor, setNewSphereColor] = useState(QUICK_SPHERE_COLORS[0]);
  const [quickWinFeedback, setQuickWinFeedback] = useState<string | null>(null);

  // State-Aware Resume Inspection (Never restarts from Step 1 if user already made progress)
  const liveState = useMemo(() => {
    const hasLocalFolders =
      connectors.some((c) => c.provider === 'local-folder' && c.connected) ||
      files.some((f) => f.id.startsWith('fs-'));
    const bookmarkCount = files.filter((f) => Boolean(f.primaryUrl)).length;
    const hasGmail = connectors.some((c) => c.provider === 'gmail' && c.connected);
    const hasOutlook = connectors.some((c) => c.provider === 'outlook' && c.connected);
    const hasDrive = connectors.some((c) => c.provider === 'google-drive' && c.connected);
    const sphereCount = categories.length;
    return { hasLocalFolders, bookmarkCount, hasGmail, hasOutlook, hasDrive, sphereCount };
  }, [categories, files, connectors]);

  const contextualGreeting = useMemo(() => {
    if (liveState.hasLocalFolders && liveState.bookmarkCount > 0) {
      return `Welcome back! Your local folders and ${liveState.bookmarkCount} live links across ${liveState.sphereCount} spheres are ready. Want to drop in another link or back up locally?`;
    }
    if (liveState.hasLocalFolders) {
      return `Your local folder spheres are loaded! Next, paste 2–3 daily links (grocery cart, travel, banking) so they launch in one tap.`;
    }
    if (progress.completedQuickWin || progress.completedDemo) {
      return `Picking up right where you paused: you have ${liveState.sphereCount} active spheres with ${liveState.bookmarkCount} instant-launch links.`;
    }
    return `Hi, I’m Mr. Reactive. No chat prompts needed here — drop in 2–3 everyday links or a local folder in 60 seconds, then close me and tap your 3D spheres.`;
  }, [liveState, progress]);

  if (!isOpen) return null;

  const handleAddQuickLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim()) return;
    const targetCatId = categories.some((c) => c.id === selectedClusterId)
      ? selectedClusterId
      : categories[0]?.id || 'personal';
    const node = parseUrlToQuickNode(urlInput, targetCatId, {
      customTitle: titleInput.trim() || undefined,
    });
    if (!node) {
      setQuickWinFeedback('Please enter a valid web link (e.g. kingsoopers.com).');
      return;
    }
    onQuickAddNode(node);
    onUpdateProgress({ completedQuickWin: true, lastCheckpoint: 'quick-win' });
    setUrlInput('');
    setTitleInput('');
    setQuickWinFeedback(`Added "${node.title}"! Tap it on the 3D map to launch immediately.`);
  };

  const handleCreateQuickSphere = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSphereName.trim()) return;
    const created = onCreateCluster(newSphereName.trim(), newSphereColor);
    setSelectedClusterId(created.id);
    setNewSphereName('');
    onUpdateProgress({ completedQuickWin: true, lastCheckpoint: 'quick-win' });
    setQuickWinFeedback(`Created "${created.name}" sphere — ready for your links.`);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/30"
      onClick={() => {
        onUpdateProgress({ dismissed: true });
        onClose();
      }}
    >
      <aside
        className="w-full max-w-md h-full bg-white border-l border-slate-200 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center font-display font-extrabold text-sm shadow-xs">
              MR
            </div>
            <div>
              <h2 className="font-display text-sm font-extrabold text-slate-900">
                Mr. Reactive Setup
              </h2>
              <p className="text-[11px] text-slate-500">
                Close anytime — resumes where you left off
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              onUpdateProgress({ dismissed: true });
              onClose();
            }}
            className="px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 flex items-center gap-1"
          >
            <span>Pause</span>
            <X size={14} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* State-Aware Contextual Greeting */}
          <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200/80 space-y-2.5">
            <p className="text-xs text-slate-800 leading-relaxed font-medium">
              {contextualGreeting}
            </p>
            <div className="flex flex-wrap gap-2 text-[11px] font-semibold text-slate-600">
              <span>{liveState.sphereCount} Spheres</span>
              <span>·</span>
              <span>{liveState.bookmarkCount} Live Links</span>
              <span>·</span>
              <span>{liveState.hasLocalFolders ? 'Local Folder Linked' : 'Local Folders Ready'}</span>
            </div>
          </div>

          {quickWinFeedback && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 font-medium">
                <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                {quickWinFeedback}
              </span>
              <button
                type="button"
                onClick={() => setQuickWinFeedback(null)}
                className="text-emerald-700 hover:text-emerald-900"
              >
                <X size={13} />
              </button>
            </div>
          )}

          {/* 15-Second Interactive Micro-Demos */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Play size={12} className="text-blue-600" />
                15-Second Interactive Micro-Demos
              </h3>
              {progress.completedDemo && (
                <span className="text-[10px] font-bold text-emerald-700">Tried</span>
              )}
            </div>
            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={() => {
                  onUpdateProgress({ completedDemo: true, lastCheckpoint: 'micro-demo' });
                  onRunMicroDemo('hawaii');
                  onClose();
                }}
                className="p-3 rounded-xl border border-slate-200 hover:border-cyan-400 hover:bg-cyan-50/40 text-left transition-colors flex items-center justify-between gap-3"
              >
                <div>
                  <div className="text-xs font-bold text-slate-900">
                    Pop Open &ldquo;Hawaii Trip&rdquo; Sphere
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Burst open Tripadvisor + Flight check-in for instant 1-tap launch
                  </div>
                </div>
                <ArrowRight size={15} className="text-cyan-600 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => {
                  onUpdateProgress({ completedDemo: true, lastCheckpoint: 'micro-demo' });
                  onRunMicroDemo('grocery');
                  onClose();
                }}
                className="p-3 rounded-xl border border-slate-200 hover:border-orange-400 hover:bg-orange-50/40 text-left transition-colors flex items-center justify-between gap-3"
              >
                <div>
                  <div className="text-xs font-bold text-slate-900">
                    Pop Open &ldquo;Grocery Run&rdquo; Cart
                  </div>
                  <div className="text-[11px] text-slate-500">
                    See King Soopers, Walmart &amp; Amazon links ready to tap
                  </div>
                </div>
                <ArrowRight size={15} className="text-orange-600 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => {
                  onUpdateProgress({ completedDemo: true, lastCheckpoint: 'micro-demo' });
                  onRunMicroDemo('share-capture');
                }}
                className="p-3 rounded-xl border border-slate-200 hover:border-blue-400 hover:bg-blue-50/40 text-left transition-colors flex items-center justify-between gap-3"
              >
                <div>
                  <div className="text-xs font-bold text-slate-900">
                    Preview Mobile Share-to-Sphere Capture
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Simulate sharing a page from your phone browser straight into a sphere
                  </div>
                </div>
                <ExternalLink size={15} className="text-blue-600 shrink-0" />
              </button>
            </div>
          </section>

          {/* Quick Win (60 Seconds): Paste Daily Link or Create Sphere */}
          <section className="space-y-3 pt-2 border-t border-slate-200">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Link2 size={12} className="text-blue-600" />
              Quick Win (60s): Drop In a Daily Link
            </h3>

            <form onSubmit={handleAddQuickLink} className="space-y-2.5">
              <input
                type="text"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="Paste URL (e.g., kingsoopers.com, tripadvisor.com)"
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={titleInput}
                  onChange={(e) => setTitleInput(e.target.value)}
                  placeholder="Optional label"
                  className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
                />
                <select
                  value={selectedClusterId}
                  onChange={(e) => setSelectedClusterId(e.target.value)}
                  className="px-2.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                className="w-full py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-xl transition-colors flex items-center justify-center gap-1.5"
              >
                <Plus size={14} />
                Add Instant-Launch Node
              </button>
            </form>

            {/* 1-Tap Starter Chips */}
            <div className="flex flex-wrap gap-1.5">
              {QUICK_STARTER_LINKS.map((starter) => (
                <button
                  key={starter.label}
                  type="button"
                  onClick={() => {
                    const targetCat =
                      categories.find((c) => c.id === starter.cluster)?.id ||
                      categories[0]?.id ||
                      'personal';
                    const node = parseUrlToQuickNode(starter.url, targetCat, {
                      customTitle: starter.label,
                    });
                    if (node) {
                      onQuickAddNode(node);
                      onUpdateProgress({ completedQuickWin: true, lastCheckpoint: 'quick-win' });
                      setQuickWinFeedback(`Dropped "${starter.label}" into your 3D spheres.`);
                    }
                  }}
                  className="px-2.5 py-1 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                >
                  + {starter.label}
                </button>
              ))}
            </div>
          </section>

          {/* Create an Ephemeral Life Sphere */}
          <section className="space-y-2.5 pt-2 border-t border-slate-200">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Compass size={12} className="text-blue-600" />
              Create an Ephemeral Life Sphere
            </h3>
            <form onSubmit={handleCreateQuickSphere} className="space-y-2.5">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newSphereName}
                  onChange={(e) => setNewSphereName(e.target.value)}
                  placeholder="e.g., Summer Road Trip, Home Remodel..."
                  className="flex-1 px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
                />
                <button
                  type="submit"
                  className="px-3.5 py-2 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-xl whitespace-nowrap"
                >
                  Create
                </button>
              </div>
              <div className="flex items-center gap-2">
                {QUICK_SPHERE_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setNewSphereColor(hex)}
                    className={`w-6 h-6 rounded-full border-2 transition-transform ${
                      newSphereColor === hex ? 'border-slate-900 scale-110' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: hex }}
                    aria-label={`Select color ${hex}`}
                  />
                ))}
              </div>
            </form>
          </section>

          {/* Local Folders + Free Backup vs Cloud Connectors */}
          <section className="space-y-2.5 pt-2 border-t border-slate-200">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Folders, Backup &amp; Cloud Connections
            </h3>
            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenLocalFolderPicker();
                }}
                className="p-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 flex items-center justify-between text-left transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <FolderOpen size={16} className="text-cyan-600 shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-slate-900">
                      Link Local Computer Folder (Free)
                    </div>
                    <div className="text-[11px] text-slate-500">
                      100% private on this device — zero cloud upload
                    </div>
                  </div>
                </div>
                <ArrowRight size={14} className="text-slate-400" />
              </button>

              <button
                type="button"
                onClick={onExportBackup}
                className="p-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 flex items-center justify-between text-left transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <Download size={16} className="text-emerald-600 shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-slate-900">
                      Export Local JSON Backup (Free)
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Save a portable snapshot of all your spheres &amp; links
                    </div>
                  </div>
                </div>
                <ArrowRight size={14} className="text-slate-400" />
              </button>

              <button
                type="button"
                onClick={() => {
                  if (planTier === 'free') {
                    onTriggerPaidUpgrade('Gmail, Outlook, Drive & Phone-to-PC Cloud Sync');
                  } else {
                    onClose();
                    onOpenLocalFolderPicker();
                  }
                }}
                className="p-3 rounded-xl bg-blue-50/60 hover:bg-blue-50 border border-blue-200 flex items-center justify-between text-left transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <Cloud size={16} className="text-blue-600 shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      <span>Connect Gmail, Outlook, Drive &amp; Cloud Sync</span>
                      {planTier === 'free' && (
                        <Sparkles size={12} className="text-blue-600" />
                      )}
                    </div>
                    <div className="text-[11px] text-slate-600">
                      {planTier === 'paid'
                        ? 'Paid Cloud Tier active — open Connectors'
                        : 'Paid Cloud Tier · Sync Phone ↔ Desktop automatically'}
                    </div>
                  </div>
                </div>
                <ArrowRight size={14} className="text-blue-600" />
              </button>
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <span className="text-[11px] text-slate-500">
            Zero passwords stored · Native browser sign-in
          </span>
          <button
            type="button"
            onClick={() => {
              onUpdateProgress({ dismissed: true });
              onClose();
            }}
            className="text-xs font-bold text-blue-600 hover:text-blue-700"
          >
            Done for now
          </button>
        </div>
      </aside>
    </div>
  );
};
