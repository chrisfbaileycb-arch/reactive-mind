/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import {
  X,
  HardDrive,
  FolderOpen,
  Mail,
  Lock,
  CheckCircle2,
  Upload,
  Download,
  ExternalLink,
  MessageSquare,
  Cloud,
  Sparkles,
  Link2,
  Plus,
  AlertCircle,
} from 'lucide-react';
import {
  MindCategory,
  MindFileNode,
  MaterialFinish,
  StorageConnectorConfig,
  PlanTier,
} from '../types';
import {
  ParsedDirectoryEntry,
  mapDirectoryEntriesToSceneNodes,
  parseUrlToQuickNode,
} from '../data/initialData';

const PRESET_COLORS = [
  '#06B6D4',
  '#2563EB',
  '#10B981',
  '#F97316',
  '#8B5CF6',
  '#EC4899',
  '#5865F2',
  '#EAB308',
];

const FINISH_OPTIONS: { value: MaterialFinish; label: string }[] = [
  { value: 'pearl', label: 'Glossy Pearl' },
  { value: 'glass', label: 'Clear Glass' },
  { value: 'metal', label: 'Polished Metallic' },
  { value: 'matte', label: 'Soft Matte' },
];

interface ConnectorsModalProps {
  isOpen: boolean;
  onClose: () => void;
  planTier: PlanTier;
  categories: MindCategory[];
  connectors: StorageConnectorConfig[];
  onIngestDirectoryAndFiles: (
    connectorId: string,
    category: MindCategory,
    nodes: MindFileNode[],
    sourceLabel: string
  ) => void;
  onQuickAddWebNode: (node: MindFileNode) => void;
  onUpdateConnectorStyle: (
    connId: string,
    updates: Partial<Pick<StorageConnectorConfig, 'color' | 'finish' | 'symbol' | 'name'>>
  ) => void;
  onFocusCategory: (categoryId: string) => void;
  onRequestPaidUpgrade: (featureName: string) => void;
  onExportBackup: () => void;
  onImportBackup: (rawJson: string) => { ok: boolean; error?: string; count?: number };
}

async function readDirectoryHandleRecursively(
  dirHandle: any,
  parentPath: string,
  rootFolderName: string,
  collector: ParsedDirectoryEntry[],
  maxFiles = 40
): Promise<void> {
  for await (const entry of dirHandle.values()) {
    if (collector.length >= maxFiles) return;
    if (entry.name.startsWith('.')) continue;

    const currentRelativePath = parentPath ? `${parentPath}/${entry.name}` : entry.name;

    if (entry.kind === 'directory') {
      await readDirectoryHandleRecursively(
        entry,
        currentRelativePath,
        rootFolderName,
        collector,
        maxFiles
      );
    } else if (entry.kind === 'file') {
      const fileObj: File = await entry.getFile();
      let textPreview = '';
      if (
        fileObj.size > 0 &&
        fileObj.size < 120000 &&
        (fileObj.type.startsWith('text/') ||
          /\.(txt|md|json|csv|eml|log|ts|tsx|js|py|html|css)$/i.test(fileObj.name))
      ) {
        try {
          const text = await fileObj.text();
          textPreview = text.slice(0, 700);
        } catch {
          textPreview = '';
        }
      }

      collector.push({
        name: fileObj.name,
        relativePath: `${rootFolderName}/${currentRelativePath}`,
        topFolderName: rootFolderName,
        mimeType: fileObj.type || 'application/octet-stream',
        sizeBytes: fileObj.size,
        lastModified: fileObj.lastModified || Date.now(),
        textPreview,
      });
    }
  }
}

interface CloudConnectorDef {
  id: string;
  provider: StorageConnectorConfig['provider'];
  name: string;
  symbol: string;
  color: string;
  desc: string;
  canonicalLaunchUrl: string;
  starterNodes: { title: string; url: string; summary: string; appSymbol: string; appName: string }[];
}

const PAID_CLOUD_CONNECTORS: CloudConnectorDef[] = [
  {
    id: 'conn-gmail',
    provider: 'gmail',
    name: 'Gmail Live Deep-Links',
    symbol: 'G',
    color: '#EA4335',
    desc: 'Pin Starred threads, receipts, and travel confirmations straight into 3D spheres.',
    canonicalLaunchUrl: 'https://mail.google.com/mail/u/0/#inbox',
    starterNodes: [
      {
        title: 'Gmail Starred & Action Items',
        url: 'https://mail.google.com/mail/u/0/#starred',
        summary: 'Instant jump to your starred Gmail threads via native browser sign-in.',
        appSymbol: 'G',
        appName: 'Gmail',
      },
      {
        title: 'Gmail Receipts & Orders',
        url: 'https://mail.google.com/mail/u/0/#search/receipt+OR+confirmation',
        summary: 'Filtered Gmail search for order confirmations and travel receipts.',
        appSymbol: 'G',
        appName: 'Gmail',
      },
    ],
  },
  {
    id: 'conn-outlook',
    provider: 'outlook',
    name: 'Microsoft Outlook',
    symbol: 'O',
    color: '#0078D4',
    desc: 'Deep-link Outlook mail threads, work calendar, and flagged follow-ups.',
    canonicalLaunchUrl: 'https://outlook.office.com/mail/',
    starterNodes: [
      {
        title: 'Outlook Flagged Inbox',
        url: 'https://outlook.office.com/mail/inbox',
        summary: 'Direct Outlook web deeplink with native Microsoft sign-in.',
        appSymbol: 'O',
        appName: 'Outlook',
      },
      {
        title: 'Outlook Calendar Week',
        url: 'https://outlook.office.com/calendar/view/week',
        summary: 'Weekly work and personal schedule in Outlook.',
        appSymbol: 'C',
        appName: 'Outlook Cal',
      },
    ],
  },
  {
    id: 'conn-drive',
    provider: 'google-drive',
    name: 'Google Drive',
    symbol: 'D',
    color: '#0F9D58',
    desc: 'Turn shared Drive folders, Docs, and Sheets into tactile 3D launch spheres.',
    canonicalLaunchUrl: 'https://drive.google.com/drive/my-drive',
    starterNodes: [
      {
        title: 'Google Drive Recent Files',
        url: 'https://drive.google.com/drive/recent',
        summary: 'Jump straight to recently edited Drive documents.',
        appSymbol: 'D',
        appName: 'Google Drive',
      },
      {
        title: 'Google Drive Shared With Me',
        url: 'https://drive.google.com/drive/shared-with-me',
        summary: 'Direct launch to collaborative shared folders.',
        appSymbol: 'D',
        appName: 'Google Drive',
      },
    ],
  },
  {
    id: 'conn-whatsapp',
    provider: 'whatsapp',
    name: 'WhatsApp',
    symbol: 'W',
    color: '#10B981',
    desc: 'Pin family trip chats and saved shopping messages straight to your spheres.',
    canonicalLaunchUrl: 'https://web.whatsapp.com/',
    starterNodes: [
      {
        title: 'WhatsApp Web Chats',
        url: 'https://web.whatsapp.com/',
        summary: 'Opens WhatsApp Web directly with zero credential storage.',
        appSymbol: 'W',
        appName: 'WhatsApp',
      },
    ],
  },
  {
    id: 'conn-discord',
    provider: 'discord',
    name: 'Discord',
    symbol: 'D',
    color: '#5865F2',
    desc: 'Jump directly into community channels, project servers, and pinned threads.',
    canonicalLaunchUrl: 'https://discord.com/channels/@me',
    starterNodes: [
      {
        title: 'Discord Direct Messages',
        url: 'https://discord.com/channels/@me',
        summary: 'Launches Discord natively in your browser or desktop app.',
        appSymbol: 'D',
        appName: 'Discord',
      },
    ],
  },
];

export const ConnectorsModal: React.FC<ConnectorsModalProps> = ({
  isOpen,
  onClose,
  planTier,
  categories,
  connectors,
  onIngestDirectoryAndFiles,
  onQuickAddWebNode,
  onUpdateConnectorStyle,
  onFocusCategory,
  onRequestPaidUpgrade,
  onExportBackup,
  onImportBackup,
}) => {
  const [activeTab, setActiveTab] = useState<'local' | 'cloud' | 'backup'>('local');

  // Local Directory Ingestion State
  const [isScanningDir, setIsScanningDir] = useState(false);
  const [dirError, setDirError] = useState<string | null>(null);
  const [dirSuccess, setDirSuccess] = useState<string | null>(null);
  const directoryInputRef = useRef<HTMLInputElement>(null);

  // Quick Manual Bookmark State
  const [linkUrl, setLinkUrl] = useState('');
  const [linkLabel, setLinkLabel] = useState('');
  const [linkClusterId, setLinkClusterId] = useState<string>(categories[0]?.id || 'hawaii-trip');

  // JSON Backup Import State
  const backupInputRef = useRef<HTMLInputElement>(null);
  const [backupMessage, setBackupMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const localConn =
    connectors.find((c) => c.provider === 'local-folder') || connectors[0];

  if (!isOpen) return null;

  const handleImportLocalDirectory = async () => {
    setDirError(null);
    setDirSuccess(null);

    if ('showDirectoryPicker' in window) {
      try {
        setIsScanningDir(true);
        const dirHandle = await (window as any).showDirectoryPicker({ mode: 'read' });
        const rootName = dirHandle.name || 'LocalDirectory';
        const collected: ParsedDirectoryEntry[] = [];

        await readDirectoryHandleRecursively(dirHandle, '', rootName, collected, 40);

        if (collected.length === 0) {
          setDirError(`Directory "${rootName}" contains no readable files.`);
          setIsScanningDir(false);
          return;
        }

        const { category, nodes } = mapDirectoryEntriesToSceneNodes(
          rootName,
          collected,
          categories,
          {
            customColor: localConn?.color || '#06B6D4',
            customFinish: localConn?.finish || 'pearl',
            customSymbol: localConn?.symbol || 'F',
            targetCategoryId: localConn?.categoryId || 'conn-group-local',
          }
        );

        onIngestDirectoryAndFiles(
          localConn.id,
          category,
          nodes,
          `${rootName} (${collected.length} files)`
        );
        setDirSuccess(
          `Loaded ${collected.length} local files from "${rootName}" into sphere "${category.name}".`
        );
        setIsScanningDir(false);
        return;
      } catch (err: any) {
        setIsScanningDir(false);
        if (err?.name === 'AbortError') return;
      }
    }

    if (directoryInputRef.current) {
      directoryInputRef.current.value = '';
      directoryInputRef.current.click();
    }
  };

  const handleFallbackDirectoryInput = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    setIsScanningDir(true);
    setDirError(null);
    setDirSuccess(null);

    try {
      const collected: ParsedDirectoryEntry[] = [];
      let rootFolderName = 'Local Folder';
      const maxFiles = Math.min(fileList.length, 40);

      for (let i = 0; i < maxFiles; i++) {
        const f = fileList[i];
        const relPath = (f as any).webkitRelativePath || f.name;
        if (i === 0 && relPath.includes('/')) {
          rootFolderName = relPath.split('/')[0];
        }
        let textPreview = '';
        if (
          f.size > 0 &&
          f.size < 100000 &&
          (f.type.startsWith('text/') || /\.(txt|md|json|csv|eml|log)$/i.test(f.name))
        ) {
          try {
            textPreview = (await f.text()).slice(0, 700);
          } catch {
            textPreview = '';
          }
        }

        collected.push({
          name: f.name,
          relativePath: relPath,
          topFolderName: rootFolderName,
          mimeType: f.type || 'application/octet-stream',
          sizeBytes: f.size,
          lastModified: f.lastModified || Date.now(),
          textPreview,
        });
      }

      const { category, nodes } = mapDirectoryEntriesToSceneNodes(
        rootFolderName,
        collected,
        categories,
        {
          customColor: localConn?.color || '#06B6D4',
          customFinish: localConn?.finish || 'pearl',
          customSymbol: localConn?.symbol || 'F',
          targetCategoryId: localConn?.categoryId || 'conn-group-local',
        }
      );

      onIngestDirectoryAndFiles(
        localConn.id,
        category,
        nodes,
        `${rootFolderName} (${collected.length} files)`
      );
      setDirSuccess(
        `Loaded ${collected.length} local files from "${rootFolderName}" into sphere "${category.name}".`
      );
    } catch (err: any) {
      setDirError(err?.message || 'Unable to read selected directory.');
    } finally {
      setIsScanningDir(false);
    }
  };

  const handleAddManualLink = (e: React.FormEvent) => {
    e.preventDefault();
    setDirError(null);
    const targetCat = categories.some((c) => c.id === linkClusterId)
      ? linkClusterId
      : categories[0]?.id || 'personal';
    const node = parseUrlToQuickNode(linkUrl, targetCat, {
      customTitle: linkLabel.trim() || undefined,
    });
    if (!node) {
      setDirError('Enter a valid URL such as kingsoopers.com or https://www.tripadvisor.com');
      return;
    }
    onQuickAddWebNode(node);
    setLinkUrl('');
    setLinkLabel('');
    setDirSuccess(`Added "${node.title}" to your 3D spheres!`);
  };

  const handleConnectPaidCloud = (def: CloudConnectorDef) => {
    if (planTier === 'free') {
      onRequestPaidUpgrade(def.name);
      return;
    }

    const catId = `cloud-${def.provider}`;
    const existing = categories.find((c) => c.id === catId);
    const count = categories.length;
    const category: MindCategory = existing || {
      id: catId,
      name: def.name.split(' ')[0] === 'Microsoft' ? 'Outlook' : def.name.split(' ')[0],
      symbol: def.symbol,
      color: def.color,
      description: def.desc,
      finish: 'glass',
      orbitRadius: 5.1,
      orbitAngle: (count * (Math.PI * 2)) / Math.max(count + 1, 1),
      elevation: count % 2 === 0 ? 0.5 : -0.5,
      isConnectorGroup: true,
      connectorType: def.provider === 'email-vault' ? 'email-archive' : def.provider,
    };

    const nodes: MindFileNode[] = def.starterNodes.map((s, idx) => ({
      id: `${catId}-node-${idx}-${Date.now().toString().slice(-4)}`,
      title: s.title,
      categoryId: category.id,
      appSymbol: s.appSymbol,
      appName: s.appName,
      locationPath: s.url.replace(/^https?:\/\//, ''),
      storageDrive: def.name,
      fileKind: def.provider === 'gmail' || def.provider === 'outlook' ? 'email' : 'note',
      sizeLabel: 'Live Link',
      updatedAt: 'Connected',
      summary: s.summary,
      content: `${s.title}\nCanonical Deep-Link: ${s.url}\n\nZero credentials stored — opens in your native signed-in browser.`,
      importance: 1.15,
      workloadPriority: 'today',
      primaryUrl: s.url,
    }));

    onIngestDirectoryAndFiles(def.id, category, nodes, `${def.name} (${nodes.length} live links)`);
    setDirSuccess(`Connected ${def.name} into sphere "${category.name}".`);
  };

  const handleImportJsonFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const result = onImportBackup(text);
      if (result.ok) {
        setBackupMessage({
          ok: true,
          text: `Restored ${result.count ?? 0} nodes from "${file.name}" into local storage.`,
        });
      } else {
        setBackupMessage({ ok: false, text: result.error || 'Could not import JSON backup.' });
      }
    } catch {
      setBackupMessage({ ok: false, text: 'Failed to read backup file.' });
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[86vh] bg-white border border-slate-200 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center">
              <HardDrive size={18} />
            </div>
            <div>
              <h2 className="font-display text-lg font-extrabold text-slate-900">
                Sources, Local Folders &amp; Cloud Sync
              </h2>
              <p className="text-xs text-slate-500">
                Local folders, manual web links &amp; JSON backup are free forever. Cloud connectors require Paid Cloud Tier.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200/70"
            aria-label="Close connectors modal"
          >
            <X size={18} />
          </button>
        </div>

        {/* Tab Bar */}
        <div className="px-6 pt-3 bg-white border-b border-slate-200 flex items-center gap-4 text-xs font-bold">
          <button
            type="button"
            onClick={() => setActiveTab('local')}
            className={`pb-3 border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === 'local'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <FolderOpen size={14} />
            <span>Local Folders &amp; Links (Free)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('cloud')}
            className={`pb-3 border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === 'cloud'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Cloud size={14} />
            <span>Cloud Connectors</span>
            {planTier === 'free' && (
              <span className="px-1.5 py-0.5 text-[10px] rounded bg-blue-100 text-blue-700 font-bold">
                PRO
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('backup')}
            className={`pb-3 border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === 'backup'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Download size={14} />
            <span>JSON Backup (Free)</span>
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {dirError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
              <AlertCircle size={14} className="shrink-0" />
              <span>{dirError}</span>
            </div>
          )}
          {dirSuccess && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 font-medium">
                <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                {dirSuccess}
              </span>
              <button
                type="button"
                onClick={() => setDirSuccess(null)}
                className="text-emerald-700 hover:text-emerald-900"
              >
                <X size={13} />
              </button>
            </div>
          )}

          {/* TAB 1: FREE LOCAL FOLDERS + MANUAL LINKS */}
          {activeTab === 'local' && (
            <div className="space-y-5">
              {/* Local Folder Picker */}
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-sm font-extrabold text-slate-900">
                      Link a Local Computer Folder (100% Free &amp; Client-Side)
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Maps your folder directly into a tactile 3D sphere using the browser’s local File System API. Nothing leaves your device.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isScanningDir}
                    onClick={handleImportLocalDirectory}
                    className="px-4 py-2.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 disabled:opacity-50 rounded-xl whitespace-nowrap shrink-0 flex items-center gap-2 shadow-sm"
                  >
                    <FolderOpen size={15} />
                    {isScanningDir ? 'Scanning Folder...' : 'Select Local Folder'}
                  </button>
                </div>

                {/* Hidden webkitdirectory fallback */}
                <input
                  ref={directoryInputRef}
                  type="file"
                  multiple
                  {...({ webkitdirectory: '', directory: '' } as any)}
                  onChange={handleFallbackDirectoryInput}
                  className="hidden"
                />

                {localConn && (
                  <div className="pt-3 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-bold text-slate-500">Sphere Color:</span>
                      {PRESET_COLORS.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => onUpdateConnectorStyle(localConn.id, { color: hex })}
                          className={`w-5 h-5 rounded-full border-2 ${
                            localConn.color === hex ? 'border-slate-900 scale-110' : 'border-transparent'
                          }`}
                          style={{ backgroundColor: hex }}
                          aria-label={`Color ${hex}`}
                        />
                      ))}
                    </div>
                    <select
                      value={localConn.finish}
                      onChange={(e) =>
                        onUpdateConnectorStyle(localConn.id, {
                          finish: e.target.value as MaterialFinish,
                        })
                      }
                      className="px-2.5 py-1 text-xs font-semibold bg-white border border-slate-200 rounded-lg text-slate-700"
                    >
                      {FINISH_OPTIONS.map((f) => (
                        <option key={f.value} value={f.value}>
                          {f.label}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* Manual Web Link / Deep-Link Creator */}
              <div className="p-5 rounded-2xl bg-white border border-slate-200 space-y-3">
                <div className="flex items-center gap-2">
                  <Link2 size={15} className="text-blue-600" />
                  <h3 className="font-display text-sm font-extrabold text-slate-900">
                    Add Unlimited Manual Web Links (Free)
                  </h3>
                </div>
                <p className="text-xs text-slate-500">
                  Add Tripadvisor, King Soopers, Walmart, Amazon, eBay, or any URL. Reactive Mind launches the canonical page natively so your browser handles login.
                </p>
                <form onSubmit={handleAddManualLink} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                  <input
                    type="text"
                    value={linkUrl}
                    onChange={(e) => setLinkUrl(e.target.value)}
                    placeholder="https://www.kingsoopers.com/"
                    className="sm:col-span-5 px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
                  />
                  <input
                    type="text"
                    value={linkLabel}
                    onChange={(e) => setLinkLabel(e.target.value)}
                    placeholder="Optional label"
                    className="sm:col-span-3 px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
                  />
                  <select
                    value={linkClusterId}
                    onChange={(e) => setLinkClusterId(e.target.value)}
                    className="sm:col-span-2 px-2 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    className="sm:col-span-2 py-2 px-3 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-xl flex items-center justify-center gap-1"
                  >
                    <Plus size={13} />
                    Add
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* TAB 2: PAID CLOUD CONNECTORS (GATED FOR FREE TIER) */}
          {activeTab === 'cloud' && (
            <div className="space-y-4">
              {planTier === 'free' && (
                <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="text-xs font-extrabold text-blue-900 flex items-center gap-1.5">
                      <Sparkles size={14} className="text-blue-600" />
                      Cloud-Connected Life OS (Paid Tier)
                    </div>
                    <p className="text-xs text-blue-800/80">
                      Click any connector below to preview how Paid Cloud Tier unlocks Gmail, Outlook, Google Drive, WhatsApp, Discord, and Phone ↔ Desktop sync.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRequestPaidUpgrade('Cloud Connectors & Sync')}
                    className="px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-xl whitespace-nowrap shrink-0"
                  >
                    Unlock Cloud Tier
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {PAID_CLOUD_CONNECTORS.map((def) => {
                  const isConnected = categories.some((c) => c.id === `cloud-${def.provider}`);
                  return (
                    <div
                      key={def.id}
                      className="p-4 rounded-xl border border-slate-200 bg-white flex flex-col justify-between gap-3"
                    >
                      <div className="flex items-start gap-3">
                        <span
                          className="w-9 h-9 rounded-full text-white font-display font-extrabold text-sm flex items-center justify-center shrink-0"
                          style={{ backgroundColor: def.color }}
                        >
                          {def.symbol}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                            <span>{def.name}</span>
                            {planTier === 'free' && (
                              <Lock size={12} className="text-slate-400 shrink-0" />
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                            {def.desc}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                        <a
                          href={def.canonicalLaunchUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] font-semibold text-slate-500 hover:text-blue-600 flex items-center gap-1"
                        >
                          <span>Open Site</span>
                          <ExternalLink size={11} />
                        </a>

                        {isConnected ? (
                          <button
                            type="button"
                            onClick={() => {
                              onFocusCategory(`cloud-${def.provider}`);
                              onClose();
                            }}
                            className="px-3 py-1.5 text-[11px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg"
                          >
                            Focus Sphere
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleConnectPaidCloud(def)}
                            className={`px-3 py-1.5 text-[11px] font-bold rounded-lg flex items-center gap-1.5 transition-colors ${
                              planTier === 'paid'
                                ? 'bg-blue-600 hover:bg-blue-500 text-white'
                                : 'bg-slate-100 hover:bg-blue-600 hover:text-white text-slate-700'
                            }`}
                          >
                            {planTier === 'free' ? (
                              <>
                                <Lock size={11} />
                                <span>Unlock</span>
                              </>
                            ) : (
                              <>
                                {def.provider === 'gmail' || def.provider === 'outlook' ? (
                                  <Mail size={11} />
                                ) : (
                                  <MessageSquare size={11} />
                                )}
                                <span>Add Sphere</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: FREE LOCAL JSON EXPORT / IMPORT BACKUP */}
          {activeTab === 'backup' && (
            <div className="space-y-4">
              {backupMessage && (
                <div
                  className={`p-3 rounded-xl border text-xs font-medium ${
                    backupMessage.ok
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border-rose-200 text-rose-700'
                  }`}
                >
                  {backupMessage.text}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                    <Download size={18} />
                  </div>
                  <h3 className="font-display text-sm font-extrabold text-slate-900">
                    Export Local JSON Backup
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Download a portable <code className="font-mono">.json</code> file containing all your spheres, colors, and instant-launch links. 100% free and offline-ready.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onExportBackup();
                      setBackupMessage({
                        ok: true,
                        text: 'Downloaded your Reactive Mind local JSON backup.',
                      });
                    }}
                    className="w-full py-2.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl flex items-center justify-center gap-1.5"
                  >
                    <Download size={14} />
                    Download Backup (.json)
                  </button>
                </div>

                <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center">
                    <Upload size={18} />
                  </div>
                  <h3 className="font-display text-sm font-extrabold text-slate-900">
                    Import Local JSON Backup
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Restore a previously exported Reactive Mind backup onto this browser or device in one click without needing a cloud account.
                  </p>
                  <input
                    ref={backupInputRef}
                    type="file"
                    accept="application/json,.json"
                    onChange={handleImportJsonFile}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => backupInputRef.current?.click()}
                    className="w-full py-2.5 text-xs font-bold text-slate-900 bg-white hover:bg-slate-100 border border-slate-300 rounded-xl flex items-center justify-center gap-1.5"
                  >
                    <Upload size={14} />
                    Choose Backup File (.json)
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
