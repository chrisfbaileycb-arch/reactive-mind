/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useMemo, useState } from 'react';
import {
  Command,
  X,
  ArrowUpRight,
  FolderOpen,
  ExternalLink,
  Link2,
  Plus,
  Sparkles,
} from 'lucide-react';
import {
  MindCategory,
  MindFileNode,
  MCPToolName,
  MCPCommandPayload,
} from '../types';
import { looksLikeUrl, parseUrlToQuickNode } from '../data/initialData';

interface QuickLaunchModalProps {
  isOpen: boolean;
  onClose: () => void;
  query: string;
  onQueryChange: (val: string) => void;
  selectedIndex: number;
  onSelectIndex: (idx: number) => void;
  agentLabel: string;
  categories: MindCategory[];
  files: MindFileNode[];
  onSelectFile: (fileId: string) => void;
  onQuickCaptureNode: (node: MindFileNode) => void;
  onDispatchMCP: (tool: MCPToolName, params: MCPCommandPayload['params']) => void;
  onOpenConnectors: () => void;
}

export const QuickLaunchModal: React.FC<QuickLaunchModalProps> = ({
  isOpen,
  onClose,
  query,
  onQueryChange,
  selectedIndex,
  onSelectIndex,
  categories,
  files,
  onSelectFile,
  onQuickCaptureNode,
  onDispatchMCP,
  onOpenConnectors,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [captureClusterId, setCaptureClusterId] = useState<string>(
    categories[0]?.id || 'hawaii-trip'
  );

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 20);
      if (categories.length > 0 && !categories.some((c) => c.id === captureClusterId)) {
        setCaptureClusterId(categories[0].id);
      }
    }
  }, [isOpen, categories, captureClusterId]);

  const queryIsUrl = useMemo(() => looksLikeUrl(query), [query]);

  const layoutActions = useMemo(
    () => [
      {
        id: 'layout-clusters',
        label: 'Color Spheres',
        subtitle: 'Group all items into tactile 3D life cluster spheres',
        badge: 'VIEW',
        run: () => {
          onClose();
          onDispatchMCP('sort_spheres', { formation: 'clusters' });
        },
      },
      {
        id: 'layout-daily',
        label: 'Daily Workload',
        subtitle: 'Pull urgent & today items forward into a priority arc',
        badge: 'VIEW',
        run: () => {
          onClose();
          onDispatchMCP('sort_spheres', { formation: 'daily-flow' });
        },
      },
      {
        id: 'layout-kaleidoscope',
        label: 'Kaleidoscope Mandala',
        subtitle: 'Symmetrical color-coordinated orbit view',
        badge: 'VIEW',
        run: () => {
          onClose();
          onDispatchMCP('sort_spheres', { formation: 'kaleidoscope' });
        },
      },
      {
        id: 'layout-smile',
        label: 'Caught-Up Smile',
        subtitle: 'Peaceful 3D smile formation when everything is handled',
        badge: 'VIEW',
        run: () => {
          onClose();
          onDispatchMCP('sort_spheres', { formation: 'caught-up-smile' });
        },
      },
      {
        id: 'open-connectors',
        label: 'Local Folders, Backup & Cloud Connectors',
        subtitle: 'Import local folders, export JSON backup, or unlock cloud sync',
        badge: 'SETUP',
        run: () => {
          onClose();
          onOpenConnectors();
        },
      },
    ],
    [onClose, onDispatchMCP, onOpenConnectors]
  );

  const matchingActions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return layoutActions;
    return layoutActions.filter(
      (t) =>
        t.label.toLowerCase().includes(q) ||
        t.subtitle.toLowerCase().includes(q)
    );
  }, [query, layoutActions]);

  const matchingFiles = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return files.slice(0, 10);
    return files
      .filter(
        (f) =>
          f.title.toLowerCase().includes(q) ||
          f.appName.toLowerCase().includes(q) ||
          f.locationPath.toLowerCase().includes(q) ||
          (f.primaryUrl || '').toLowerCase().includes(q) ||
          f.summary.toLowerCase().includes(q) ||
          (f.metadata?.relativePath || '').toLowerCase().includes(q)
      )
      .slice(0, 12);
  }, [query, files]);

  if (!isOpen) return null;

  const handleCaptureUrl = () => {
    const targetId = categories.some((c) => c.id === captureClusterId)
      ? captureClusterId
      : categories[0]?.id || 'personal';
    const created = parseUrlToQuickNode(query, targetId);
    if (created) {
      onQuickCaptureNode(created);
      onQueryChange('');
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 flex items-start justify-center pt-16 sm:pt-20 px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (queryIsUrl) {
              handleCaptureUrl();
              return;
            }
            if (matchingFiles[0]) {
              onClose();
              onSelectFile(matchingFiles[0].id);
            } else if (matchingActions[0]) {
              matchingActions[0].run();
            }
          }}
          className="flex items-center gap-3 px-4 py-3.5 bg-slate-50 border-b border-slate-200"
        >
          <Command size={18} className="text-blue-600 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              onQueryChange(e.target.value);
              onSelectIndex(0);
            }}
            placeholder="Search links & files, or paste any URL (e.g. kingsoopers.com) to drop into a sphere..."
            className="flex-1 text-sm text-slate-900 placeholder-slate-400 bg-transparent focus:outline-none"
          />
          {queryIsUrl && (
            <button
              type="submit"
              className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0 flex items-center gap-1"
            >
              <Plus size={13} />
              Drop URL ↵
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200/60"
            aria-label="Close quick launch"
          >
            <X size={16} />
          </button>
        </form>

        <div className="max-h-[64vh] overflow-y-auto p-3.5 space-y-4">
          {/* Instant 1-Tap URL Capture Banner when user pastes/types a web address */}
          {queryIsUrl && (
            <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-extrabold text-blue-900">
                  <Link2 size={14} className="text-blue-600" />
                  <span>1-Tap Desktop Capture Ready</span>
                </div>
                <span className="text-[11px] font-semibold text-blue-700">
                  Zero passwords stored
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={captureClusterId}
                  onChange={(e) => setCaptureClusterId(e.target.value)}
                  className="px-3 py-1.5 text-xs font-semibold bg-white border border-blue-200 rounded-lg text-slate-800 focus:outline-none"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      Drop into: {cat.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleCaptureUrl}
                  className="px-3.5 py-1.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-lg flex items-center gap-1.5"
                >
                  <Plus size={13} />
                  Add to Sphere Now
                </button>
              </div>
            </div>
          )}

          {/* Matching Instant-Launch Nodes */}
          <div>
            <div className="px-2 pb-1.5 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-400">
              <span>
                {query.trim()
                  ? `Instant Launch Matches (${matchingFiles.length})`
                  : 'Your Spheres & Quick Links'}
              </span>
              <span>Zero AI wait · 1-Tap Launch</span>
            </div>

            {matchingFiles.length === 0 ? (
              <div className="p-4 text-center text-xs text-slate-500 bg-slate-50 rounded-xl">
                No matching items yet. Paste any URL above (like{' '}
                <span className="font-mono font-semibold">tripadvisor.com</span>) to add it to a
                sphere instantly.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden bg-white">
                {matchingFiles.map((file) => {
                  const cat = categories.find((c) => c.id === file.categoryId);
                  return (
                    <div
                      key={file.id}
                      className="px-3.5 py-2.5 hover:bg-slate-50 flex items-center justify-between gap-3 transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onSelectFile(file.id);
                        }}
                        className="flex items-center gap-3 min-w-0 flex-1 text-left"
                      >
                        <span
                          className="w-8 h-8 rounded-full text-white font-display font-extrabold text-xs flex items-center justify-center shrink-0 shadow-xs"
                          style={{ backgroundColor: cat?.color || '#06B6D4' }}
                        >
                          {file.appSymbol}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 truncate">
                            {file.title}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate">
                            {cat?.name || 'Sphere'} · {file.metadata?.relativePath || file.locationPath}
                          </div>
                        </div>
                      </button>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {file.primaryUrl ? (
                          <a
                            href={file.primaryUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => onClose()}
                            className="px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold flex items-center gap-1 transition-colors whitespace-nowrap"
                            title={`Open ${file.primaryUrl} in new tab`}
                          >
                            <span>Go to Source</span>
                            <ExternalLink size={11} />
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onSelectFile(file.id);
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold flex items-center gap-1"
                          >
                            <span>Focus</span>
                            <ArrowUpRight size={11} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Spatial Layouts & Quick Actions */}
          {matchingActions.length > 0 && (
            <div>
              <div className="px-2 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Spatial Layouts &amp; Setup
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {matchingActions.map((action, idx) => (
                  <button
                    key={action.id}
                    type="button"
                    onClick={action.run}
                    className={`p-2.5 rounded-xl border text-left transition-colors flex items-start justify-between gap-2 ${
                      selectedIndex === idx && !query
                        ? 'bg-slate-100 border-slate-300'
                        : 'bg-slate-50/80 hover:bg-slate-100 border-slate-200/80'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 truncate flex items-center gap-1.5">
                        {action.id === 'open-connectors' ? (
                          <FolderOpen size={12} className="text-blue-600 shrink-0" />
                        ) : (
                          <Sparkles size={12} className="text-blue-600 shrink-0" />
                        )}
                        {action.label}
                      </div>
                      <div className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                        {action.subtitle}
                      </div>
                    </div>
                    <span className="px-1.5 py-0.5 text-[9px] font-mono font-bold bg-white text-slate-600 border border-slate-200 rounded shrink-0">
                      {action.badge}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500">
          <span>
            Tip: Paste any web link to add it immediately ·{' '}
            <kbd className="font-mono font-semibold">⌘K</kbd>
          </span>
          <span>
            <kbd className="font-mono font-semibold">Esc</kbd> to close
          </span>
        </div>
      </div>
    </div>
  );
};
