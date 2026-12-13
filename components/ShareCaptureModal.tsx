/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { X, Link2, Plus, ExternalLink, Receipt } from 'lucide-react';
import { MindCategory, MindFileNode, ShareCapturePayload } from '../types';
import { parseUrlToQuickNode } from '../data/initialData';

interface ShareCaptureModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialPayload?: ShareCapturePayload | null;
  categories: MindCategory[];
  onSaveNode: (node: MindFileNode, newCategory?: MindCategory) => void;
}

const SPHERE_PALETTE = ['#06B6D4', '#F97316', '#EC4899', '#8B5CF6', '#10B981', '#2563EB'];

export const ShareCaptureModal: React.FC<ShareCaptureModalProps> = ({
  isOpen,
  onClose,
  initialPayload,
  categories,
  onSaveNode,
}) => {
  const [rawUrl, setRawUrl] = useState('');
  const [title, setTitle] = useState('');
  const [proofUrl, setProofUrl] = useState('');
  const [proofLabel, setProofLabel] = useState('Confirmation / Receipt');
  const [targetMode, setTargetMode] = useState<'existing' | 'new'>('existing');
  const [selectedCatId, setSelectedCatId] = useState<string>(categories[0]?.id || 'hawaii-trip');
  const [newClusterName, setNewClusterName] = useState('');
  const [newClusterColor, setNewClusterColor] = useState(SPHERE_PALETTE[0]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (initialPayload) {
      const extractedUrl =
        initialPayload.url ||
        (initialPayload.text.match(/https?:\/\/[^\s]+/i)?.[0] ?? '');
      setRawUrl(extractedUrl);
      setTitle(initialPayload.title || '');
    } else {
      setRawUrl('');
      setTitle('');
    }
    setProofUrl('');
    setTargetMode('existing');
    if (categories.length > 0 && !categories.some((c) => c.id === selectedCatId)) {
      setSelectedCatId(categories[0].id);
    }
  }, [isOpen, initialPayload, categories]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!rawUrl.trim()) {
      setError('Paste a live URL (e.g. https://www.tripadvisor.com/... or kingsoopers.com).');
      return;
    }

    let createdCategory: MindCategory | undefined;
    let finalCategoryId = selectedCatId;

    if (targetMode === 'new') {
      if (!newClusterName.trim()) {
        setError('Give your new life cluster sphere a short name (e.g. Weekend Ski Trip).');
        return;
      }
      const slug = newClusterName
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-');
      const count = categories.length;
      createdCategory = {
        id: `${slug || 'sphere'}-${Date.now().toString().slice(-3)}`,
        name: newClusterName.trim(),
        symbol: newClusterName.trim().charAt(0).toUpperCase(),
        color: newClusterColor,
        description: `Ephemeral life cluster · ${newClusterName.trim()}`,
        finish: 'pearl',
        orbitRadius: 4.9,
        orbitAngle: (count * (Math.PI * 2)) / Math.max(count + 1, 1),
        elevation: count % 2 === 0 ? 0.45 : -0.45,
      };
      finalCategoryId = createdCategory.id;
    }

    const node = parseUrlToQuickNode(rawUrl, finalCategoryId, {
      customTitle: title.trim() || undefined,
      proofUrl: proofUrl.trim() || undefined,
      proofLabel: proofLabel.trim() || 'Proof / Receipt',
    });

    if (!node) {
      setError('That does not look like a valid web address. Try including the domain like amazon.com.');
      return;
    }

    onSaveNode(node, createdCategory);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Link2 size={16} className="text-blue-600" />
            <h2 className="font-display text-base font-extrabold text-slate-900">
              {initialPayload?.url || initialPayload?.title
                ? 'Save Shared Link to Sphere'
                : '1-Tap Link Capture'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200/60"
            aria-label="Close capture modal"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <ExternalLink size={12} className="text-blue-600" />
              Primary Live Action URL
            </label>
            <input
              type="text"
              value={rawUrl}
              onChange={(e) => setRawUrl(e.target.value)}
              placeholder="https://www.kingsoopers.com/ or tripadvisor.com"
              autoFocus
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
            />
            <p className="text-[11px] text-slate-500">
              Opens directly in your native browser with zero password storage.
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700">
              Display Label (Optional — auto-detected from site)
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Maui Snorkel Itinerary or Weekly Cart"
              className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* Target Sphere Selector */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700">Drop Into Sphere</label>
              <div className="inline-flex bg-slate-100 rounded-lg p-0.5 text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => setTargetMode('existing')}
                  className={`px-2.5 py-1 rounded-md transition-colors ${
                    targetMode === 'existing'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600'
                  }`}
                >
                  Existing Sphere
                </button>
                <button
                  type="button"
                  onClick={() => setTargetMode('new')}
                  className={`px-2.5 py-1 rounded-md transition-colors ${
                    targetMode === 'new'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600'
                  }`}
                >
                  + New Sphere
                </button>
              </div>
            </div>

            {targetMode === 'existing' ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCatId(cat.id)}
                    className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-2 transition-all text-left ${
                      selectedCatId === cat.id
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full shrink-0"
                      style={{ backgroundColor: cat.color }}
                    />
                    <span className="truncate">{cat.name}</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                <input
                  type="text"
                  value={newClusterName}
                  onChange={(e) => setNewClusterName(e.target.value)}
                  placeholder="New sphere name (e.g., Europe Trip, Car Repair)"
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
                />
                <div className="flex items-center gap-2">
                  {SPHERE_PALETTE.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setNewClusterColor(hex)}
                      className={`w-6 h-6 rounded-full border-2 ${
                        newClusterColor === hex ? 'border-slate-900 scale-110' : 'border-transparent'
                      }`}
                      style={{ backgroundColor: hex }}
                      aria-label={`Color ${hex}`}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Optional Secondary Proof / Receipt URL */}
          <div className="pt-2 border-t border-slate-100 space-y-2">
            <label className="text-[11px] font-bold text-slate-500 flex items-center gap-1.5">
              <Receipt size={12} />
              Optional Secondary Link (Confirmation Email / Receipt)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                value={proofLabel}
                onChange={(e) => setProofLabel(e.target.value)}
                placeholder="Label (e.g. Receipt)"
                className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
              />
              <input
                type="text"
                value={proofUrl}
                onChange={(e) => setProofUrl(e.target.value)}
                placeholder="Optional confirmation URL..."
                className="sm:col-span-2 px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-xl flex items-center gap-1.5 shadow-sm"
            >
              <Plus size={14} />
              Drop into Sphere
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
