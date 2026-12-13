/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Search,
  Plus,
  X,
  ExternalLink,
  Copy,
  Check,
  Trash2,
  Smile,
  Sparkles,
  LayoutGrid,
  CalendarClock,
  CircleDot,
  Cloud,
  Database,
  LogIn,
  LogOut,
  UserCheck,
  Share2,
  Receipt,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
  Download,
  Upload,
  Link2,
  Lock,
  RotateCcw,
} from 'lucide-react';
import { SpatialMindMap } from './components/SpatialMindMap';
import { ConnectorsModal } from './components/ConnectorsModal';
import { QuickLaunchModal } from './components/QuickLaunchModal';
import { UpgradeModal } from './components/UpgradeModal';
import { MrReactiveDrawer } from './components/MrReactiveDrawer';
import { ShareCaptureModal } from './components/ShareCaptureModal';
import { PWAInstallModalTrigger, OfflineIndicator } from './components/PWAInstallButton';
import { useMindMapStore } from './hooks/useMindMapStore';
import { parseUrlToQuickNode } from './data/initialData';
import {
  MindCategory,
  MindFileNode,
  MaterialFinish,
  FormationMode,
  StorageConnectorConfig,
  MCPCommandPayload,
  MCPToolName,
  ShareCapturePayload,
  MrReactiveProgress,
} from './types';

const PRESET_COLORS = [
  '#06B6D4', // Ocean Cyan (Hawaii Trip)
  '#F97316', // Coral Orange (Grocery Run)
  '#EC4899', // Vibrant Pink (Work)
  '#8B5CF6', // Amethyst Violet (Tax Docs)
  '#10B981', // Fresh Mint (Personal)
  '#2563EB', // Royal Blue
  '#5865F2', // Indigo
  '#14B8A6', // Teal
  '#EAB308', // Warm Gold
];

const FINISH_OPTIONS: { value: MaterialFinish; label: string }[] = [
  { value: 'pearl', label: 'Glossy Pearl' },
  { value: 'glass', label: 'Clear Glass' },
  { value: 'metal', label: 'Polished Metallic' },
  { value: 'matte', label: 'Soft Matte' },
];

const FORMATIONS: {
  id: FormationMode;
  label: string;
  desc: string;
}[] = [
  {
    id: 'clusters',
    label: 'Color Spheres',
    desc: 'Life clusters grouped as glossy 3D spheres',
  },
  {
    id: 'daily-flow',
    label: 'Daily Workload',
    desc: 'Urgent items up front, caught-up items behind',
  },
  {
    id: 'app-grid',
    label: 'App Columns',
    desc: 'Lined up by emblem across clean lanes',
  },
  {
    id: 'kaleidoscope',
    label: 'Kaleidoscope',
    desc: 'Symmetrical color mandala when organized',
  },
  {
    id: 'caught-up-smile',
    label: 'Caught-Up Smile',
    desc: 'Peaceful 3D smile when everything is handled',
  },
];

const INITIAL_CONNECTORS: StorageConnectorConfig[] = [
  {
    id: 'conn-local-folder',
    name: 'Local Computer Folder',
    provider: 'local-folder',
    symbol: 'F',
    color: '#06B6D4',
    finish: 'pearl',
    categoryId: 'conn-group-local',
    connected: false,
    accountOrPathLabel: '100% private local folder access',
    itemCount: 0,
    lastSynced: 'Not connected',
    requiresPaidTier: false,
  },
  {
    id: 'conn-gmail',
    name: 'Gmail',
    provider: 'gmail',
    symbol: 'G',
    color: '#EA4335',
    finish: 'glass',
    categoryId: 'cloud-gmail',
    connected: false,
    accountOrPathLabel: 'Paid Cloud Tier deep-link connector',
    itemCount: 0,
    lastSynced: 'Not connected',
    requiresPaidTier: true,
  },
  {
    id: 'conn-outlook',
    name: 'Microsoft Outlook',
    provider: 'outlook',
    symbol: 'O',
    color: '#0078D4',
    finish: 'glass',
    categoryId: 'cloud-outlook',
    connected: false,
    accountOrPathLabel: 'Paid Cloud Tier deep-link connector',
    itemCount: 0,
    lastSynced: 'Not connected',
    requiresPaidTier: true,
  },
  {
    id: 'conn-drive',
    name: 'Google Drive',
    provider: 'google-drive',
    symbol: 'D',
    color: '#0F9D58',
    finish: 'pearl',
    categoryId: 'cloud-google-drive',
    connected: false,
    accountOrPathLabel: 'Paid Cloud Tier deep-link connector',
    itemCount: 0,
    lastSynced: 'Not connected',
    requiresPaidTier: true,
  },
  {
    id: 'conn-whatsapp',
    name: 'WhatsApp',
    provider: 'whatsapp',
    symbol: 'W',
    color: '#10B981',
    finish: 'pearl',
    categoryId: 'cloud-whatsapp',
    connected: false,
    accountOrPathLabel: 'Paid Cloud Tier deep-link connector',
    itemCount: 0,
    lastSynced: 'Not connected',
    requiresPaidTier: true,
  },
  {
    id: 'conn-discord',
    name: 'Discord',
    provider: 'discord',
    symbol: 'D',
    color: '#5865F2',
    finish: 'glass',
    categoryId: 'cloud-discord',
    connected: false,
    accountOrPathLabel: 'Paid Cloud Tier deep-link connector',
    itemCount: 0,
    lastSynced: 'Not connected',
    requiresPaidTier: true,
  },
];

const MR_REACTIVE_STORAGE_KEY = 'reactive_mind_mr_reactive_v1';

const DEFAULT_MR_REACTIVE_PROGRESS: MrReactiveProgress = {
  dismissed: true,
  completedQuickWin: false,
  completedDemo: false,
  lastCheckpoint: 'welcome',
  lastVisitedAt: new Date().toISOString(),
};

export const App: React.FC = () => {
  const {
    user,
    planTier,
    setPlanTier,
    isCloudSynced,
    persistenceMode,
    workspaceId,
    categories,
    files,
    formation,
    explosionLevel,
    authError,
    clearAuthError,
    setFormation,
    setExplosionLevel,
    upsertCategory,
    deleteCategory,
    upsertNode,
    deleteNode,
    markAllCaughtUp,
    upsertCategoriesAndNodes,
    exportWorkspaceJson,
    importWorkspaceJson,
    resetToSandboxDefaults,
    signInGoogle,
    signInAnonymous,
    logout,
  } = useMindMapStore();

  const [connectors, setConnectors] = useState<StorageConnectorConfig[]>(() => {
    try {
      const saved = localStorage.getItem('reactive_mind_connectors_v6');
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return INITIAL_CONNECTORS;
  });

  // Mr. Reactive ephemeral onboarding progress (persisted so Pause & Play resumes smoothly)
  const [mrReactiveProgress, setMrReactiveProgress] = useState<MrReactiveProgress>(() => {
    try {
      const saved = localStorage.getItem(MR_REACTIVE_STORAGE_KEY);
      if (saved) return { ...DEFAULT_MR_REACTIVE_PROGRESS, ...JSON.parse(saved) };
    } catch {
      // ignore
    }
    return DEFAULT_MR_REACTIVE_PROGRESS;
  });

  const [isMrReactiveOpen, setIsMrReactiveOpen] = useState<boolean>(false);

  // Collapsible Bottom Launcher Drawer (isDockCollapsed defaults to false)
  const [isDockCollapsed, setIsDockCollapsed] = useState<boolean>(false);
  const [dockTab, setDockTab] = useState<'launcher' | 'formations' | 'clusters'>('launcher');

  // Modals at z-50
  const [isConnectorsOpen, setIsConnectorsOpen] = useState<boolean>(false);
  const [isQuickLaunchOpen, setIsQuickLaunchOpen] = useState<boolean>(false);
  const [quickLaunchQuery, setQuickLaunchQuery] = useState<string>('');
  const [quickLaunchIndex, setQuickLaunchIndex] = useState<number>(0);

  // Upgrade Modal (Freemium Unit Economics Gate)
  const [upgradeModalState, setUpgradeModalState] = useState<{
    open: boolean;
    feature?: string;
  }>({ open: false });

  // PWA Share Target & 1-Tap URL Capture Modal
  const [isShareCaptureOpen, setIsShareCaptureOpen] = useState<boolean>(false);
  const [sharePayload, setSharePayload] = useState<ShareCapturePayload | null>(null);

  // 3D Spatial Viewport State
  const [expandedCategoryIds, setExpandedCategoryIds] = useState<string[]>([]);
  const [focusedCategoryId, setFocusedCategoryId] = useState<string | null>(null);
  const [selectedFileId, setSelectedFileId] = useState<string | null>(null);
  const [retrievedFileIds, setRetrievedFileIds] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [cameraPreset, setCameraPreset] = useState<'overview' | 'top' | 'focus'>('overview');

  const coordinateOverridesRef = useRef<Record<string, [number, number, number]>>({});
  const [isSorting, setIsSorting] = useState<boolean>(false);
  const [activeToolName, setActiveToolName] = useState<string | null>(null);

  // Overlay Sheets
  const [activeSheet, setActiveSheet] = useState<
    'none' | 'inspector' | 'all-files' | 'categories' | 'cloud-auth'
  >('none');

  // Quick 1-Tap Dock Capture Bar state
  const [dockUrlInput, setDockUrlInput] = useState<string>('');
  const [dockClusterId, setDockClusterId] = useState<string>(categories[0]?.id || 'hawaii-trip');

  // New Ephemeral Cluster Form state
  const [newCategoryName, setNewCategoryName] = useState<string>('');
  const [newCategoryColor, setNewCategoryColor] = useState<string>('#06B6D4');
  const [newCategoryFinish, setNewCategoryFinish] = useState<MaterialFinish>('pearl');

  // Node Edit State
  const [isEditingFile, setIsEditingFile] = useState<boolean>(false);
  const [editTitle, setEditTitle] = useState<string>('');
  const [editPrimaryUrl, setEditPrimaryUrl] = useState<string>('');
  const [editProofUrl, setEditProofUrl] = useState<string>('');
  const [editProofLabel, setEditProofLabel] = useState<string>('');
  const [editSummary, setEditSummary] = useState<string>('');
  const [copiedPath, setCopiedPath] = useState<boolean>(false);

  // Non-blocking confirmation toast
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const dockBackupInputRef = useRef<HTMLInputElement>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
    }, 3200);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('reactive_mind_connectors_v6', JSON.stringify(connectors));
    } catch {
      // ignore
    }
  }, [connectors]);

  useEffect(() => {
    if (categories.length > 0 && !categories.some((c) => c.id === dockClusterId)) {
      setDockClusterId(categories[0].id);
    }
  }, [categories, dockClusterId]);

  const updateMrReactiveProgress = useCallback((patch: Partial<MrReactiveProgress>) => {
    setMrReactiveProgress((prev) => {
      const next: MrReactiveProgress = {
        ...prev,
        ...patch,
        lastVisitedAt: new Date().toISOString(),
      };
      try {
        localStorage.setItem(MR_REACTIVE_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  // PWA Web Share Target (/share-capture?title=...&text=...&url=...) handler
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sharedUrl = params.get('url') || '';
    const sharedTitle = params.get('title') || '';
    const sharedText = params.get('text') || '';
    const isShareRoute = window.location.pathname.includes('share-capture');

    if (isShareRoute || sharedUrl || sharedTitle || sharedText) {
      setSharePayload({
        title: sharedTitle,
        text: sharedText,
        url: sharedUrl,
      });
      setIsShareCaptureOpen(true);
      // Clean URL without reloading
      window.history.replaceState({}, '', '/');
    }
  }, []);

  // Global Cmd+K / Ctrl+K, Escape, and H shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsQuickLaunchOpen((prev) => {
          const next = !prev;
          if (next) {
            setQuickLaunchQuery('');
            setQuickLaunchIndex(0);
          }
          return next;
        });
        return;
      }

      if (e.key === 'Escape') {
        if (isQuickLaunchOpen) {
          e.preventDefault();
          setIsQuickLaunchOpen(false);
          return;
        }
        if (isShareCaptureOpen) {
          e.preventDefault();
          setIsShareCaptureOpen(false);
          return;
        }
        if (isConnectorsOpen) {
          e.preventDefault();
          setIsConnectorsOpen(false);
          return;
        }
        if (upgradeModalState.open) {
          e.preventDefault();
          setUpgradeModalState({ open: false });
          return;
        }
        if (isMrReactiveOpen) {
          e.preventDefault();
          setIsMrReactiveOpen(false);
          return;
        }
        setActiveSheet('none');
        return;
      }

      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key.toLowerCase() === 'h') {
        setIsDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    isQuickLaunchOpen,
    isShareCaptureOpen,
    isConnectorsOpen,
    upgradeModalState.open,
    isMrReactiveOpen,
  ]);

  const selectedFile = useMemo(
    () => files.find((f) => f.id === selectedFileId) || null,
    [files, selectedFileId]
  );

  useEffect(() => {
    if (selectedFile) {
      setEditTitle(selectedFile.title);
      setEditPrimaryUrl(selectedFile.primaryUrl || '');
      setEditProofUrl(selectedFile.proofUrl || '');
      setEditProofLabel(selectedFile.proofLabel || 'Confirmation / Receipt');
      setEditSummary(selectedFile.summary);
      setIsEditingFile(false);
    }
  }, [selectedFile]);

  // Deterministic spatial sorting handler
  const handleDispatchSpatialCommand = useCallback(
    (tool: MCPToolName, params: MCPCommandPayload['params']) => {
      setIsSorting(true);
      setActiveToolName(tool);

      if (tool === 'sort_spheres') {
        coordinateOverridesRef.current = params.coordinates ? { ...params.coordinates } : {};
        const nextFormation = params.formation || 'clusters';
        setFormation(nextFormation);
        if (typeof params.explosionLevel === 'number') {
          setExplosionLevel(params.explosionLevel);
        } else if (nextFormation === 'clusters') {
          setExplosionLevel(0.85);
        }
        setSelectedFileId(null);
        setFocusedCategoryId(null);
      } else if (tool === 'highlight_node' && params.nodeId) {
        const targetNode = files.find((f) => f.id === params.nodeId);
        if (targetNode) {
          setSelectedFileId(targetNode.id);
          setRetrievedFileIds([targetNode.id]);
          setFocusedCategoryId(targetNode.categoryId);
          setExpandedCategoryIds((prev) =>
            prev.includes(targetNode.categoryId) ? prev : [...prev, targetNode.categoryId]
          );
          setExplosionLevel(Math.max(explosionLevel, 0.9));
          setCameraPreset('focus');
          setActiveSheet('inspector');
        }
      } else if (tool === 'query_cluster' && params.clusterId) {
        coordinateOverridesRef.current = {};
        setFormation('clusters');
        setFocusedCategoryId(params.clusterId);
        setExpandedCategoryIds((prev) =>
          prev.includes(params.clusterId!) ? prev : [...prev, params.clusterId!]
        );
        setExplosionLevel(params.explosionLevel ?? 0.95);
        setCameraPreset('focus');
      }

      window.setTimeout(() => {
        setIsSorting(false);
        setActiveToolName(null);
      }, 450);
    },
    [files, explosionLevel, setFormation, setExplosionLevel]
  );

  const handleToggleExplodeAll = () => {
    coordinateOverridesRef.current = {};
    if (formation !== 'clusters') {
      setFormation('clusters');
      setExplosionLevel(1.0);
      setExpandedCategoryIds(categories.map((c) => c.id));
      return;
    }
    if (explosionLevel > 0.5) {
      setExplosionLevel(0.0);
      setExpandedCategoryIds([]);
      setFocusedCategoryId(null);
      setSelectedFileId(null);
      setRetrievedFileIds([]);
      setCameraPreset('overview');
    } else {
      setExplosionLevel(1.0);
      setExpandedCategoryIds(categories.map((c) => c.id));
      setCameraPreset('overview');
    }
  };

  const handleSelectCategory = (categoryId: string) => {
    coordinateOverridesRef.current = {};
    setFormation('clusters');
    if (focusedCategoryId === categoryId) {
      setFocusedCategoryId(null);
      setExpandedCategoryIds((prev) => prev.filter((id) => id !== categoryId));
      setCameraPreset('overview');
    } else {
      setFocusedCategoryId(categoryId);
      setExpandedCategoryIds((prev) =>
        prev.includes(categoryId) ? prev : [...prev, categoryId]
      );
      setExplosionLevel(0.95);
      setCameraPreset('focus');
    }
  };

  const handleSelectFile = (fileId: string) => {
    const target = files.find((f) => f.id === fileId);
    setSelectedFileId(fileId);
    setRetrievedFileIds([fileId]);
    if (target && formation === 'clusters') {
      setFocusedCategoryId(target.categoryId);
      setExpandedCategoryIds((prev) =>
        prev.includes(target.categoryId) ? prev : [...prev, target.categoryId]
      );
      setExplosionLevel(Math.max(explosionLevel, 0.88));
    }
    setCameraPreset('focus');
    setActiveSheet('inspector');
  };

  // Prominent One-Tap "Share with a Friend" Button
  const handleShareWithFriend = async () => {
    const shareUrl = window.location.origin;
    const shareData = {
      title: 'Reactive Mind — Visual Life Launcher',
      text: 'Check out my interactive 3D sphere home screen for trips, shopping carts, and everyday links:',
      url: shareUrl,
    };

    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share(shareData);
        showToast('Shared Reactive Mind!');
        return;
      } catch (err: any) {
        if (err?.name === 'AbortError') return;
      }
    }

    try {
      await navigator.clipboard.writeText(`${shareData.text} ${shareUrl}`);
      showToast('Share link copied to clipboard!');
    } catch {
      showToast(`Share URL ready: ${shareUrl}`);
    }
  };

  const handleExportLocalBackup = useCallback(() => {
    const jsonStr = exportWorkspaceJson();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reactive-mind-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Downloaded local JSON backup.');
  }, [exportWorkspaceJson, showToast]);

  const handleDockQuickCapture = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dockUrlInput.trim()) return;
    const targetCatId = categories.some((c) => c.id === dockClusterId)
      ? dockClusterId
      : categories[0]?.id || 'personal';
    const created = parseUrlToQuickNode(dockUrlInput, targetCatId, {
      workspaceId,
      ownerId: user?.uid || 'local-user',
    });
    if (!created) {
      showToast('Enter a valid URL like kingsoopers.com or tripadvisor.com');
      return;
    }
    upsertNode(created);
    setDockUrlInput('');
    setFormation('clusters');
    setFocusedCategoryId(created.categoryId);
    setExpandedCategoryIds((prev) =>
      prev.includes(created.categoryId) ? prev : [...prev, created.categoryId]
    );
    setExplosionLevel(0.95);
    setSelectedFileId(created.id);
    setActiveSheet('inspector');
    showToast(`Dropped "${created.title}" into your 3D sphere!`);
  };

  const handleSaveCapturedNode = (node: MindFileNode, newCategory?: MindCategory) => {
    if (newCategory) {
      upsertCategoriesAndNodes([newCategory], [node]);
    } else {
      upsertNode(node);
    }
    setFormation('clusters');
    setFocusedCategoryId(node.categoryId);
    setExpandedCategoryIds((prev) =>
      prev.includes(node.categoryId) ? prev : [...prev, node.categoryId]
    );
    setExplosionLevel(0.95);
    setSelectedFileId(node.id);
    setCameraPreset('focus');
    setActiveSheet('inspector');
    showToast(`Saved "${node.title}" to your spheres!`);
  };

  const handleCreateQuickCluster = (name: string, color: string): MindCategory => {
    const slug = name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');
    const count = categories.length;
    const created: MindCategory = {
      id: `${slug || 'sphere'}-${Date.now().toString().slice(-3)}`,
      workspaceId,
      ownerId: user?.uid || 'local-user',
      name: name.trim(),
      symbol: name.trim().charAt(0).toUpperCase(),
      color,
      description: `Ephemeral life cluster · ${name.trim()}`,
      finish: newCategoryFinish,
      orbitRadius: 4.8,
      orbitAngle: (count * (Math.PI * 2)) / Math.max(count + 1, 1),
      elevation: count % 2 === 0 ? 0.45 : -0.45,
    };
    upsertCategory(created);
    showToast(`Created "${created.name}" sphere.`);
    return created;
  };

  const handleDeleteCluster = (cat: MindCategory) => {
    deleteCategory(cat.id);
    if (focusedCategoryId === cat.id) {
      setFocusedCategoryId(null);
      setCameraPreset('overview');
    }
    if (selectedFile && selectedFile.categoryId === cat.id) {
      setSelectedFileId(null);
      setActiveSheet('none');
    }
    showToast(`Deleted "${cat.name}" sphere.`);
  };

  const handleIngestDirectoryAndFiles = (
    connectorId: string,
    category: MindCategory,
    newNodes: MindFileNode[],
    sourceLabel: string
  ) => {
    coordinateOverridesRef.current = {};
    upsertCategoriesAndNodes([category], newNodes);
    setConnectors((prev) =>
      prev.map((c) =>
        c.id === connectorId
          ? {
              ...c,
              categoryId: category.id,
              connected: true,
              accountOrPathLabel: sourceLabel,
              itemCount: newNodes.length,
              lastSynced: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            }
          : c
      )
    );
    setFormation('clusters');
    setFocusedCategoryId(category.id);
    setExpandedCategoryIds((prev) =>
      prev.includes(category.id) ? prev : [...prev, category.id]
    );
    setExplosionLevel(0.95);
    setRetrievedFileIds(newNodes.slice(0, 8).map((n) => n.id));
    setCameraPreset('focus');
    showToast(`Added ${newNodes.length} items into "${category.name}".`);
  };

  const handleUpdateConnectorStyle = (
    connId: string,
    updates: Partial<Pick<StorageConnectorConfig, 'color' | 'finish' | 'symbol' | 'name'>>
  ) => {
    const targetConn = connectors.find((c) => c.id === connId);
    if (!targetConn) return;
    setConnectors((prev) =>
      prev.map((c) => (c.id === connId ? { ...c, ...updates } : c))
    );
    const targetCat = categories.find((cat) => cat.id === targetConn.categoryId);
    if (targetCat) {
      upsertCategory({
        ...targetCat,
        ...(updates.color ? { color: updates.color } : {}),
        ...(updates.finish ? { finish: updates.finish } : {}),
        ...(updates.symbol ? { symbol: updates.symbol } : {}),
        ...(updates.name ? { name: updates.name } : {}),
      });
    }
  };

  const handleUpdateCategory = (
    catId: string,
    updates: Partial<Pick<MindCategory, 'color' | 'name' | 'finish' | 'symbol'>>
  ) => {
    const targetCat = categories.find((c) => c.id === catId);
    if (targetCat) {
      upsertCategory({ ...targetCat, ...updates });
    }
  };

  const handleSaveEditedFile = () => {
    if (!selectedFile) return;
    const cleanPrimary = editPrimaryUrl.trim();
    const cleanProof = editProofUrl.trim();
    upsertNode({
      ...selectedFile,
      title: editTitle.trim() || selectedFile.title,
      primaryUrl: cleanPrimary
        ? /^https?:\/\//i.test(cleanPrimary)
          ? cleanPrimary
          : `https://${cleanPrimary}`
        : undefined,
      proofUrl: cleanProof
        ? /^https?:\/\//i.test(cleanProof)
          ? cleanProof
          : `https://${cleanProof}`
        : undefined,
      proofLabel: editProofLabel.trim() || 'Confirmation / Receipt',
      summary: editSummary.trim(),
      updatedAt: 'Just now',
    });
    setIsEditingFile(false);
    showToast('Updated link details.');
  };

  const handleDeleteFile = (fileId: string) => {
    deleteNode(fileId);
    if (selectedFileId === fileId) {
      setSelectedFileId(null);
      setActiveSheet('none');
    }
    showToast('Removed node from sphere.');
  };

  const handleRunMicroDemo = (demo: 'hawaii' | 'grocery' | 'share-capture') => {
    if (demo === 'share-capture') {
      setIsMrReactiveOpen(false);
      setSharePayload({
        title: 'Road to Hana Top Stops — Tripadvisor',
        text: 'Shared from mobile browser',
        url: 'https://www.tripadvisor.com/Attraction_Review-g60634-d105197-Reviews-Hana_Highway_Road_to_Hana-Maui_Hawaii.html',
      });
      setIsShareCaptureOpen(true);
      return;
    }

    const targetClusterId = demo === 'hawaii' ? 'hawaii-trip' : 'grocery-run';
    const cluster = categories.find((c) => c.id === targetClusterId) || categories[0];
    if (!cluster) return;

    const firstNode = files.find((f) => f.categoryId === cluster.id);
    setFormation('clusters');
    setFocusedCategoryId(cluster.id);
    setExpandedCategoryIds((prev) =>
      prev.includes(cluster.id) ? prev : [...prev, cluster.id]
    );
    setExplosionLevel(0.95);
    setCameraPreset('focus');
    if (firstNode) {
      setSelectedFileId(firstNode.id);
      setRetrievedFileIds([firstNode.id]);
      setActiveSheet('inspector');
    }
    showToast(`Popped open "${cluster.name}" — tap "Go to Source" to launch instantly!`);
  };

  const handleCloudSyncButtonClick = () => {
    if (planTier === 'free') {
      setUpgradeModalState({
        open: true,
        feature: 'Phone ↔ Desktop Cloud Sync',
      });
      return;
    }
    setActiveSheet(activeSheet === 'cloud-auth' ? 'none' : 'cloud-auth');
  };

  const copyFilePath = (pathStr: string) => {
    navigator.clipboard.writeText(pathStr);
    setCopiedPath(true);
    setTimeout(() => setCopiedPath(false), 1800);
  };

  const filteredDirectoryFiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return files.filter((f) => {
      if (focusedCategoryId && f.categoryId !== focusedCategoryId) return false;
      if (!q) return true;
      return (
        f.title.toLowerCase().includes(q) ||
        f.appName.toLowerCase().includes(q) ||
        f.locationPath.toLowerCase().includes(q) ||
        (f.primaryUrl || '').toLowerCase().includes(q) ||
        f.summary.toLowerCase().includes(q)
      );
    });
  }, [files, focusedCategoryId, searchQuery]);

  const urgentOrTodayCount = useMemo(
    () => files.filter((f) => f.workloadPriority !== 'caught-up').length,
    [files]
  );

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#F8FAFC] text-slate-900 font-sans">
      <OfflineIndicator />

      {/* Top Bar Contract: 1-row, 3-zone header (crisp solid-tint, zero backdrop-blur over WebGL) */}
      <header className="fixed top-0 left-0 right-0 z-30 flex items-center justify-between gap-4 px-4 sm:px-6 py-3 bg-white/95 border-b border-slate-200/90 shadow-xs">
        {/* Zone 1: Brand Title */}
        <a
          href="#home"
          onClick={(e) => {
            e.preventDefault();
            coordinateOverridesRef.current = {};
            setActiveSheet('none');
            setFormation('clusters');
            setFocusedCategoryId(null);
            setSelectedFileId(null);
            setRetrievedFileIds([]);
            setCameraPreset('overview');
          }}
          className="font-display text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          Reactive Mind
        </a>

        {/* Zone 2: Clean Single-Line Nav Links */}
        <nav className="hidden lg:flex items-center gap-6 text-sm font-semibold text-slate-600">
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              coordinateOverridesRef.current = {};
              setActiveSheet('none');
              setFocusedCategoryId(null);
              setSelectedFileId(null);
              setCameraPreset('overview');
            }}
            className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 ${
              activeSheet === 'none' && !isConnectorsOpen
                ? 'text-blue-600 underline underline-offset-8 decoration-2 decoration-blue-600'
                : ''
            }`}
          >
            Home Map
          </a>
          <a
            href="#sources"
            onClick={(e) => {
              e.preventDefault();
              setIsConnectorsOpen(true);
            }}
            className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 ${
              isConnectorsOpen
                ? 'text-blue-600 underline underline-offset-8 decoration-2 decoration-blue-600'
                : ''
            }`}
          >
            Sources &amp; Backup
          </a>
          <a
            href="#links"
            onClick={(e) => {
              e.preventDefault();
              setActiveSheet(activeSheet === 'all-files' ? 'none' : 'all-files');
            }}
            className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 ${
              activeSheet === 'all-files'
                ? 'text-blue-600 underline underline-offset-8 decoration-2 decoration-blue-600'
                : ''
            }`}
          >
            All Links ({files.length})
          </a>
          <a
            href="#spheres"
            onClick={(e) => {
              e.preventDefault();
              setActiveSheet(activeSheet === 'categories' ? 'none' : 'categories');
            }}
            className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 ${
              activeSheet === 'categories'
                ? 'text-blue-600 underline underline-offset-8 decoration-2 decoration-blue-600'
                : ''
            }`}
          >
            Spheres ({categories.length})
          </a>
        </nav>

        {/* Zone 3: Share with a Friend + 1-Tap Capture + Cloud Sync + Quick Launch + Explode */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleShareWithFriend}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl transition-colors whitespace-nowrap shrink-0"
            title="Share Reactive Mind with a friend"
          >
            <Share2 size={13} className="text-blue-600" />
            <span className="hidden sm:inline">Share with a Friend</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSharePayload(null);
              setIsShareCaptureOpen(true);
            }}
            className="flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors whitespace-nowrap shrink-0"
            title="1-Tap URL Capture — drop any web link into a sphere"
          >
            <Plus size={14} className="text-blue-600" />
            <span className="hidden md:inline">Add Link</span>
          </button>

          <button
            type="button"
            onClick={handleCloudSyncButtonClick}
            className={`hidden sm:flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border transition-colors whitespace-nowrap shrink-0 ${
              isCloudSynced
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
            title={
              planTier === 'free'
                ? 'Free Local Tier — click to unlock Phone ↔ Desktop Cloud Sync'
                : 'Cloud Sync Settings'
            }
          >
            {isCloudSynced ? (
              <>
                <Cloud size={13} className="text-emerald-600" />
                <span className="hidden xl:inline">Cloud Sync</span>
              </>
            ) : (
              <>
                <Database size={13} className="text-slate-500" />
                <span className="hidden xl:inline">
                  {planTier === 'paid' ? 'Sign In Sync' : 'Local Free'}
                </span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setQuickLaunchQuery('');
              setQuickLaunchIndex(0);
              setIsQuickLaunchOpen(true);
            }}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200/80 border border-slate-200 rounded-xl transition-colors whitespace-nowrap shrink-0"
            title="Quick Launch & Paste URL (Cmd+K / Ctrl+K)"
          >
            <Search size={13} className="text-slate-500" />
            <kbd className="px-1 py-0.5 text-[10px] font-mono font-bold bg-white text-slate-600 rounded border border-slate-200">
              ⌘K
            </kbd>
          </button>

          <button
            type="button"
            onClick={handleToggleExplodeAll}
            className="px-3.5 py-1.5 text-xs font-bold text-white bg-blue-600 rounded-xl hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0 shadow-sm"
          >
            {formation === 'clusters' && explosionLevel > 0.5
              ? 'Group Balls Together'
              : 'Break Apart All Balls'}
          </button>
        </div>
      </header>

      {/* Non-blocking Toast Banner */}
      {toastMsg && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-xl flex items-center gap-2">
          <Check size={14} className="text-emerald-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Full-Viewport 3D Tactile Sphere Map (retains full pointer events) */}
      <main className="w-full h-full pointer-events-auto">
        <SpatialMindMap
          categories={categories}
          files={files}
          formation={formation}
          explosionLevel={explosionLevel}
          expandedCategoryIds={expandedCategoryIds}
          focusedCategoryId={focusedCategoryId}
          selectedFileId={selectedFileId}
          retrievedFileIds={retrievedFileIds}
          isSorting={isSorting}
          activeToolName={activeToolName}
          searchQuery={searchQuery}
          cameraPreset={cameraPreset}
          coordinateOverridesRef={coordinateOverridesRef}
          onSelectCategory={handleSelectCategory}
          onSelectFile={handleSelectFile}
          onToggleExplodeAll={handleToggleExplodeAll}
        />
      </main>

      {/* Subtle Corner HUD: Relaunch Mr. Reactive anytime + PWA Install */}
      <div className="fixed bottom-4 right-4 z-30 flex flex-col items-end gap-2">
        <PWAInstallModalTrigger />
        <button
          type="button"
          onClick={() => setIsMrReactiveOpen(true)}
          className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200/90 shadow-md text-xs font-bold text-slate-800 flex items-center gap-2 transition-all"
          title="Open Mr. Reactive Setup & Add Connections"
        >
          <SlidersHorizontal size={14} className="text-blue-600" />
          <span>Setup / Add Connections</span>
        </button>
      </div>

      {/* z-50 Modals & Drawers */}
      <QuickLaunchModal
        isOpen={isQuickLaunchOpen}
        onClose={() => setIsQuickLaunchOpen(false)}
        query={quickLaunchQuery}
        onQueryChange={setQuickLaunchQuery}
        selectedIndex={quickLaunchIndex}
        onSelectIndex={setQuickLaunchIndex}
        agentLabel="Reactive Mind"
        categories={categories}
        files={files}
        onSelectFile={handleSelectFile}
        onQuickCaptureNode={(node) => handleSaveCapturedNode(node)}
        onDispatchMCP={handleDispatchSpatialCommand}
        onOpenConnectors={() => setIsConnectorsOpen(true)}
      />

      <ConnectorsModal
        isOpen={isConnectorsOpen}
        onClose={() => setIsConnectorsOpen(false)}
        planTier={planTier}
        categories={categories}
        connectors={connectors}
        onIngestDirectoryAndFiles={handleIngestDirectoryAndFiles}
        onQuickAddWebNode={(node) => handleSaveCapturedNode(node)}
        onUpdateConnectorStyle={handleUpdateConnectorStyle}
        onFocusCategory={(catId) => {
          setFormation('clusters');
          setFocusedCategoryId(catId);
          setExpandedCategoryIds((prev) => (prev.includes(catId) ? prev : [...prev, catId]));
          setExplosionLevel(0.95);
          setCameraPreset('focus');
        }}
        onRequestPaidUpgrade={(featureName) => {
          setIsConnectorsOpen(false);
          setUpgradeModalState({ open: true, feature: featureName });
        }}
        onExportBackup={handleExportLocalBackup}
        onImportBackup={importWorkspaceJson}
      />

      <UpgradeModal
        isOpen={upgradeModalState.open}
        onClose={() => setUpgradeModalState({ open: false })}
        triggerFeature={upgradeModalState.feature}
        planTier={planTier}
        onUnlockPaidTier={() => {
          setPlanTier('paid');
          showToast('Paid Cloud Tier enabled! Cloud connectors & sync are now unlocked.');
        }}
        onStayFreeTier={() => {
          setPlanTier('free');
          showToast('Using Free Local Tier (100% client-side, zero cloud cost).');
        }}
      />

      <MrReactiveDrawer
        isOpen={isMrReactiveOpen}
        onClose={() => setIsMrReactiveOpen(false)}
        planTier={planTier}
        categories={categories}
        files={files}
        connectors={connectors}
        progress={mrReactiveProgress}
        onUpdateProgress={updateMrReactiveProgress}
        onQuickAddNode={(node, cat) => handleSaveCapturedNode(node, cat)}
        onCreateCluster={handleCreateQuickCluster}
        onRunMicroDemo={handleRunMicroDemo}
        onOpenLocalFolderPicker={() => setIsConnectorsOpen(true)}
        onTriggerPaidUpgrade={(feature) => {
          setIsMrReactiveOpen(false);
          setUpgradeModalState({ open: true, feature });
        }}
        onExportBackup={handleExportLocalBackup}
      />

      <ShareCaptureModal
        isOpen={isShareCaptureOpen}
        onClose={() => {
          setIsShareCaptureOpen(false);
          setSharePayload(null);
        }}
        initialPayload={sharePayload}
        categories={categories}
        onSaveNode={handleSaveCapturedNode}
      />

      {/* Paid Tier Cloud Sync Sheet */}
      {activeSheet === 'cloud-auth' && (
        <div className="fixed inset-x-0 top-16 z-30 flex justify-center px-4 pointer-events-none">
          <div className="w-full max-w-xl bg-white border border-slate-200 rounded-2xl p-6 shadow-2xl pointer-events-auto space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-lg font-extrabold text-slate-900">
                    Phone ↔ Desktop Cloud Sync
                  </h2>
                  <span
                    className={`px-2 py-0.5 text-[10px] font-mono font-bold rounded-md ${
                      persistenceMode === 'firestore'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {persistenceMode === 'firestore' ? 'LIVE CLOUD SYNC' : 'LOCAL INDEXEDDB'}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Sign in with Google to keep your 3D spheres synced across phone and desktop automatically.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveSheet('none')}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            {authError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center justify-between gap-2">
                <span>{authError}</span>
                <button
                  type="button"
                  onClick={clearAuthError}
                  className="text-rose-500 hover:text-rose-800 font-bold"
                >
                  <X size={14} />
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {user ? (
                <>
                  <div className="flex-1 text-xs text-slate-700 font-medium">
                    Signed in as{' '}
                    <span className="font-bold">
                      {user.displayName || user.email || 'Guest Sync Session'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={logout}
                    className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1.5"
                  >
                    <LogOut size={14} />
                    Sign Out
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={signInGoogle}
                    className="flex-1 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center justify-center gap-2"
                  >
                    <LogIn size={14} />
                    Sign In with Google
                  </button>
                  <button
                    type="button"
                    onClick={signInAnonymous}
                    className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1.5"
                  >
                    <UserCheck size={14} />
                    Guest Cloud Session
                  </button>
                </>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-slate-500">Prefer zero-cost offline storage?</span>
              <button
                type="button"
                onClick={() => {
                  setPlanTier('free');
                  setActiveSheet('none');
                  showToast('Switched back to Free Local Tier.');
                }}
                className="font-bold text-slate-700 hover:text-slate-900 underline"
              >
                Switch to Free Local Tier
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Two-Tier Deterministic Node Action Card (Right Inspector Sheet) */}
      {activeSheet === 'inspector' && selectedFile && (
        <div className="fixed top-16 right-4 z-30 w-full max-w-sm bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden">
          {(() => {
            const cat = categories.find((c) => c.id === selectedFile.categoryId);
            return (
              <div className="p-5 space-y-4 max-h-[calc(100vh-11rem)] overflow-y-auto">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-10 h-10 rounded-full text-white font-display font-extrabold text-sm flex items-center justify-center shrink-0 shadow-xs"
                      style={{ backgroundColor: cat?.color || '#06B6D4' }}
                    >
                      {selectedFile.appSymbol}
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-display text-base font-extrabold text-slate-900 truncate">
                        {selectedFile.title}
                      </h3>
                      <p className="text-xs text-slate-500 truncate">
                        {cat?.name || 'Sphere'} · {selectedFile.appName}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSheet('none');
                      setSelectedFileId(null);
                    }}
                    className="p-1 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100"
                    aria-label="Close item card"
                  >
                    <X size={16} />
                  </button>
                </div>

                {/* PRIMARY + SECONDARY DETERMINISTIC ACTIONS */}
                {!isEditingFile && (
                  <div className="space-y-2">
                    {selectedFile.primaryUrl ? (
                      <a
                        href={selectedFile.primaryUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-extrabold flex items-center justify-center gap-2 shadow-sm transition-colors"
                      >
                        <span>Go to Source</span>
                        <ExternalLink size={15} />
                      </a>
                    ) : (
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-center justify-between gap-2">
                        <span className="truncate font-mono text-[11px]">
                          {selectedFile.metadata?.relativePath || selectedFile.locationPath}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            copyFilePath(
                              selectedFile.metadata?.relativePath || selectedFile.locationPath
                            )
                          }
                          className="px-2 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 font-semibold flex items-center gap-1 shrink-0"
                        >
                          {copiedPath ? <Check size={12} /> : <Copy size={12} />}
                          {copiedPath ? 'Copied' : 'Copy Path'}
                        </button>
                      </div>
                    )}

                    {selectedFile.proofUrl && (
                      <a
                        href={selectedFile.proofUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center justify-center gap-2 transition-colors"
                      >
                        <Receipt size={14} className="text-slate-600" />
                        <span>{selectedFile.proofLabel || 'Proof / Receipt'}</span>
                        <ExternalLink size={12} className="text-slate-500" />
                      </a>
                    )}
                  </div>
                )}

                {isEditingFile ? (
                  <div className="space-y-3 pt-1">
                    <div>
                      <label className="text-[11px] font-bold text-slate-600">Title</label>
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="w-full mt-1 px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-600">
                        Primary Live Action URL
                      </label>
                      <input
                        type="text"
                        value={editPrimaryUrl}
                        onChange={(e) => setEditPrimaryUrl(e.target.value)}
                        placeholder="https://..."
                        className="w-full mt-1 px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[11px] font-bold text-slate-600">Proof Label</label>
                        <input
                          type="text"
                          value={editProofLabel}
                          onChange={(e) => setEditProofLabel(e.target.value)}
                          className="w-full mt-1 px-2.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-600">Proof URL</label>
                        <input
                          type="text"
                          value={editProofUrl}
                          onChange={(e) => setEditProofUrl(e.target.value)}
                          placeholder="Optional..."
                          className="w-full mt-1 px-2.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-600">Quick Note</label>
                      <textarea
                        rows={3}
                        value={editSummary}
                        onChange={(e) => setEditSummary(e.target.value)}
                        className="w-full mt-1 px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl resize-none"
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setIsEditingFile(false)}
                        className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleSaveEditedFile}
                        className="px-4 py-1.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-lg"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                      <p className="text-xs text-slate-700 leading-relaxed">
                        {selectedFile.summary}
                      </p>
                      <div className="text-[11px] text-slate-400 font-mono truncate">
                        {selectedFile.locationPath}
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => setIsEditingFile(true)}
                        className="text-xs font-bold text-slate-600 hover:text-blue-600"
                      >
                        Edit Link
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteFile(selectedFile.id)}
                        className="text-xs font-bold text-rose-600 hover:text-rose-700 flex items-center gap-1"
                      >
                        <Trash2 size={13} />
                        Delete Item
                      </button>
                    </div>
                  </>
                )}
              </div>
            );
          })()}
        </div>
      )}

      {/* All Links Sheet */}
      {activeSheet === 'all-files' && (
        <div className="fixed inset-x-0 top-16 z-30 flex justify-center px-4 pointer-events-none">
          <div className="w-full max-w-3xl max-h-[70vh] bg-white border border-slate-200 rounded-2xl shadow-2xl pointer-events-auto flex flex-col overflow-hidden">
            <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3">
              <h2 className="font-display text-base font-extrabold text-slate-900">
                All Links &amp; Local Files ({filteredDirectoryFiles.length})
              </h2>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter links..."
                  className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
                />
                <button
                  type="button"
                  onClick={() => setActiveSheet('none')}
                  className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200/70"
                >
                  <X size={16} />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {filteredDirectoryFiles.map((file) => {
                const cat = categories.find((c) => c.id === file.categoryId);
                return (
                  <div
                    key={file.id}
                    className="px-5 py-3 hover:bg-slate-50 flex items-center justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectFile(file.id)}
                      className="flex items-center gap-3 min-w-0 flex-1 text-left"
                    >
                      <span
                        className="w-8 h-8 rounded-full text-white font-display font-extrabold text-xs flex items-center justify-center shrink-0"
                        style={{ backgroundColor: cat?.color || '#06B6D4' }}
                      >
                        {file.appSymbol}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 truncate">
                          {file.title}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {cat?.name} · {file.locationPath}
                        </div>
                      </div>
                    </button>
                    <div className="flex items-center gap-2 shrink-0">
                      {file.primaryUrl && (
                        <a
                          href={file.primaryUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold flex items-center gap-1"
                        >
                          <span>Launch</span>
                          <ExternalLink size={11} />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeleteFile(file.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50"
                        aria-label={`Delete ${file.title}`}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Ephemeral Spheres & Colors Sheet ("Add It, Use It, Delete It") */}
      {activeSheet === 'categories' && (
        <div className="fixed inset-x-0 top-16 z-30 flex justify-center px-4 pointer-events-none">
          <div className="w-full max-w-2xl max-h-[72vh] bg-white border border-slate-200 rounded-2xl shadow-2xl pointer-events-auto flex flex-col overflow-hidden">
            <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-extrabold text-slate-900">
                  Ephemeral Life Spheres (&ldquo;Add It, Use It, Delete It&rdquo;)
                </h2>
                <p className="text-xs text-slate-500">
                  Create temporary spheres for trips or projects, recolor them, and delete them when done.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveSheet('none')}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200/70"
              >
                <X size={16} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {/* Create new sphere */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newCategoryName.trim()) return;
                  handleCreateQuickCluster(newCategoryName, newCategoryColor);
                  setNewCategoryName('');
                }}
                className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3"
              >
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    placeholder="New sphere name (e.g., Ski Trip, Kitchen Remodel)..."
                    className="flex-1 px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-xl flex items-center gap-1"
                  >
                    <Plus size={14} />
                    Create Sphere
                  </button>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {PRESET_COLORS.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => setNewCategoryColor(hex)}
                        className={`w-5 h-5 rounded-full border-2 ${
                          newCategoryColor === hex ? 'border-slate-900 scale-110' : 'border-transparent'
                        }`}
                        style={{ backgroundColor: hex }}
                        aria-label={`Color ${hex}`}
                      />
                    ))}
                  </div>
                  <select
                    value={newCategoryFinish}
                    onChange={(e) => setNewCategoryFinish(e.target.value as MaterialFinish)}
                    className="px-2.5 py-1 text-xs font-semibold bg-white border border-slate-200 rounded-lg"
                  >
                    {FINISH_OPTIONS.map((f) => (
                      <option key={f.value} value={f.value}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </div>
              </form>

              {/* Existing spheres */}
              <div className="space-y-2.5">
                {categories.map((cat) => {
                  const count = files.filter((f) => f.categoryId === cat.id).length;
                  return (
                    <div
                      key={cat.id}
                      className="p-3.5 rounded-xl border border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className="w-8 h-8 rounded-full text-white font-display font-extrabold text-xs flex items-center justify-center shrink-0"
                          style={{ backgroundColor: cat.color }}
                        >
                          {cat.symbol}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold text-slate-900 truncate">
                            {cat.name} ({count})
                          </div>
                          <div className="text-[11px] text-slate-500 truncate">
                            {cat.description}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <div className="flex items-center gap-1">
                          {PRESET_COLORS.slice(0, 5).map((hex) => (
                            <button
                              key={hex}
                              type="button"
                              onClick={() => handleUpdateCategory(cat.id, { color: hex })}
                              className={`w-4 h-4 rounded-full border ${
                                cat.color.toLowerCase() === hex.toLowerCase()
                                  ? 'border-slate-900 scale-110'
                                  : 'border-transparent'
                              }`}
                              style={{ backgroundColor: hex }}
                              aria-label={`Set ${cat.name} color`}
                            />
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            handleSelectCategory(cat.id);
                            setActiveSheet('none');
                          }}
                          className="px-2.5 py-1 text-[11px] font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg"
                        >
                          Open
                        </button>
                        {categories.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleDeleteCluster(cat)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg"
                            title={`Delete ${cat.name} sphere`}
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-500">Want the original starter spheres back?</span>
                <button
                  type="button"
                  onClick={() => {
                    resetToSandboxDefaults();
                    showToast('Restored interactive sandbox starter spheres.');
                  }}
                  className="font-bold text-slate-700 hover:text-blue-600 flex items-center gap-1"
                >
                  <RotateCcw size={12} />
                  Reset Sandbox Defaults
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Integrated Collapsible Bottom Launcher Drawer (38px header, smooth transform) */}
      <div
        className={`fixed bottom-0 left-1/2 -translate-x-1/2 z-40 w-[min(94vw,44rem)] transition-transform duration-300 ease-in-out ${
          isDockCollapsed ? 'translate-y-[calc(100%-38px)]' : 'translate-y-0'
        }`}
      >
        <div className="bg-white border border-b-0 border-slate-200/90 rounded-t-2xl shadow-2xl overflow-hidden">
          {/* Flush 38px Integrated Header Bar */}
          <button
            type="button"
            onClick={() => setIsDockCollapsed((prev) => !prev)}
            className="w-full h-[38px] px-4 bg-slate-50 hover:bg-slate-100/90 border-b border-slate-200/80 flex items-center justify-between gap-3 transition-colors"
            aria-expanded={!isDockCollapsed}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="font-display text-xs font-extrabold text-slate-900 whitespace-nowrap">
                Life Launcher Bar
              </span>
              <span className="text-[11px] font-medium text-slate-500 truncate hidden sm:inline">
                {categories.length} spheres · {files.length} instant links ·{' '}
                {planTier === 'free' ? 'Free Local Mode' : 'Paid Cloud OS'}
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs font-bold text-slate-600 shrink-0">
              <span className="text-[10px] font-mono text-slate-400 hidden sm:inline">
                Press H
              </span>
              {isDockCollapsed ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
            </div>
          </button>

          {/* Drawer Content */}
          <div className="p-3.5 space-y-3">
            {/* Compact Tab Selector */}
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center bg-slate-100 rounded-xl p-0.5 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setDockTab('launcher')}
                  className={`px-3 py-1 rounded-lg transition-colors ${
                    dockTab === 'launcher'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Quick Launch &amp; Capture
                </button>
                <button
                  type="button"
                  onClick={() => setDockTab('formations')}
                  className={`px-3 py-1 rounded-lg transition-colors ${
                    dockTab === 'formations'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  3D Layouts
                </button>
                <button
                  type="button"
                  onClick={() => setDockTab('clusters')}
                  className={`px-3 py-1 rounded-lg transition-colors ${
                    dockTab === 'clusters'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Backup &amp; Cloud
                </button>
              </div>

              {urgentOrTodayCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    markAllCaughtUp();
                    handleDispatchSpatialCommand('sort_spheres', { formation: 'caught-up-smile' });
                    showToast('All caught up! Enjoy the 3D Smile.');
                  }}
                  className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[11px] font-bold flex items-center gap-1 whitespace-nowrap"
                >
                  <Smile size={13} />
                  <span>All Caught Up</span>
                </button>
              )}
            </div>

            {/* TAB 1: DETERMINISTIC 1-TAP URL CAPTURE + SPHERE PILLS */}
            {dockTab === 'launcher' && (
              <div className="space-y-2.5">
                {/* Tap a life cluster sphere to pop it open immediately */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  {categories.map((cat) => {
                    const isFocused = focusedCategoryId === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => handleSelectCategory(cat.id)}
                        className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all ${
                          isFocused
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-slate-50 hover:bg-slate-100 text-slate-800 border-slate-200'
                        }`}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: cat.color }}
                        />
                        <span>{cat.name}</span>
                      </button>
                    );
                  })}
                </div>

                {/* 1-Tap Desktop URL Paste Capture Bar */}
                <form onSubmit={handleDockQuickCapture} className="flex items-center gap-2">
                  <div className="flex-1 flex items-center gap-2 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus-within:border-blue-500">
                    <Link2 size={14} className="text-slate-400 shrink-0" />
                    <input
                      type="text"
                      value={dockUrlInput}
                      onChange={(e) => setDockUrlInput(e.target.value)}
                      placeholder="Paste any URL (kingsoopers.com, tripadvisor.com) to drop into a sphere..."
                      className="flex-1 text-xs text-slate-900 placeholder-slate-400 bg-transparent focus:outline-none"
                    />
                  </div>
                  <select
                    value={dockClusterId}
                    onChange={(e) => setDockClusterId(e.target.value)}
                    className="hidden sm:block px-2.5 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl text-slate-700"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1 whitespace-nowrap shrink-0"
                  >
                    <Plus size={14} />
                    <span>Drop</span>
                  </button>
                </form>
              </div>
            )}

            {/* TAB 2: 3D SPATIAL FORMATIONS */}
            {dockTab === 'formations' && (
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {FORMATIONS.map((f) => {
                  const active = formation === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() =>
                        handleDispatchSpatialCommand('sort_spheres', { formation: f.id })
                      }
                      className={`p-2.5 rounded-xl border text-left transition-all ${
                        active
                          ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                          : 'bg-slate-50 hover:bg-slate-100 text-slate-800 border-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-xs font-extrabold">
                        {f.id === 'clusters' && <CircleDot size={13} />}
                        {f.id === 'daily-flow' && <CalendarClock size={13} />}
                        {f.id === 'app-grid' && <LayoutGrid size={13} />}
                        {f.id === 'kaleidoscope' && <Sparkles size={13} />}
                        {f.id === 'caught-up-smile' && <Smile size={13} />}
                        <span className="truncate">{f.label}</span>
                      </div>
                      <div
                        className={`text-[10px] mt-1 line-clamp-2 ${
                          active ? 'text-blue-100' : 'text-slate-500'
                        }`}
                      >
                        {f.desc}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* TAB 3: FREE LOCAL JSON BACKUP & PAID CLOUD SYNC GATE */}
            {dockTab === 'clusters' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={handleExportLocalBackup}
                  className="p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-left flex items-center gap-2.5"
                >
                  <Download size={15} className="text-emerald-600 shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-slate-900">Export JSON</div>
                    <div className="text-[10px] text-slate-500">Free local backup</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => dockBackupInputRef.current?.click()}
                  className="p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-left flex items-center gap-2.5"
                >
                  <Upload size={15} className="text-blue-600 shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-slate-900">Import JSON</div>
                    <div className="text-[10px] text-slate-500">Restore from file</div>
                  </div>
                </button>
                <input
                  ref={dockBackupInputRef}
                  type="file"
                  accept="application/json,.json"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const txt = await file.text();
                    const res = importWorkspaceJson(txt);
                    if (res.ok) {
                      showToast(`Restored ${res.count ?? 0} nodes from backup.`);
                    } else {
                      showToast(res.error || 'Invalid backup file.');
                    }
                    e.target.value = '';
                  }}
                />

                <button
                  type="button"
                  onClick={handleCloudSyncButtonClick}
                  className="p-2.5 rounded-xl bg-blue-50 hover:bg-blue-100/80 border border-blue-200 text-left flex items-center gap-2.5"
                >
                  {planTier === 'free' ? (
                    <Lock size={15} className="text-blue-600 shrink-0" />
                  ) : (
                    <Cloud size={15} className="text-blue-600 shrink-0" />
                  )}
                  <div>
                    <div className="text-xs font-bold text-blue-900">
                      {planTier === 'free' ? 'Phone ↔ PC Sync' : 'Cloud Sync Active'}
                    </div>
                    <div className="text-[10px] text-blue-700">
                      {planTier === 'free' ? 'Paid Cloud Tier' : 'Manage account'}
                    </div>
                  </div>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;
