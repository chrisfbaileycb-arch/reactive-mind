/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  collection,
  doc,
  onSnapshot,
  query,
  where,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  isFirebaseConfigured,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signInAnonymousUser,
  signOutUser,
} from '../src/lib/firebase';
import {
  MindCategory,
  MindFileNode,
  MindEdge,
  FormationMode,
  MaterialFinish,
  WorkspaceMetadata,
} from '../types';
import { INITIAL_CATEGORIES, INITIAL_FILES } from '../data/initialData';

const IDB_NAME = 'reactive_mind_idb_v2';
const IDB_STORE = 'workspaces';

interface LocalWorkspaceSnapshot {
  id: string;
  name: string;
  formation: FormationMode;
  explosionLevel: number;
  categories: MindCategory[];
  nodes: MindFileNode[];
  edges: MindEdge[];
  updatedAt: string;
}

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 120);
  return cleaned || 'item-default';
}

function clampString(val: string | undefined | null, maxLen: number, fallback = ''): string {
  const str = (val ?? fallback).trim() || fallback;
  return str.slice(0, maxLen);
}

function normalizeLoadedCategories(rawCategories: MindCategory[]): MindCategory[] {
  const byId = new Map<string, MindCategory>();
  for (const cat of rawCategories) {
    if (!cat || !cat.id) continue;
    const isWork = cat.id === 'work';
    const fallbackDef = INITIAL_CATEGORIES.find((ic) => ic.id === cat.id);
    const resolvedName = isWork
      ? 'Work'
      : (cat.name && cat.name.trim()) || fallbackDef?.name || cat.id;
    const resolvedColor =
      isWork && (!cat.color || cat.color.toLowerCase() === '#2563eb')
        ? '#EC4899'
        : cat.color || fallbackDef?.color || '#EC4899';

    byId.set(cat.id, {
      ...fallbackDef,
      ...cat,
      name: resolvedName,
      symbol: isWork ? 'W' : (cat.symbol && cat.symbol.trim()) || resolvedName.charAt(0).toUpperCase(),
      color: resolvedColor,
    });
  }

  // Ensure all 4 core clusters (Work, Personal, Skills, Storage) exist
  for (const coreCat of INITIAL_CATEGORIES) {
    if (!byId.has(coreCat.id)) {
      byId.set(coreCat.id, { ...coreCat });
    }
  }

  return Array.from(byId.values());
}

function openLocalDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not supported in this environment'));
      return;
    }
    const request = indexedDB.open(IDB_NAME, 1);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(IDB_STORE)) {
        database.createObjectStore(IDB_STORE, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function loadLocalWorkspace(workspaceId: string): Promise<LocalWorkspaceSnapshot | null> {
  try {
    const database = await openLocalDatabase();
    return await new Promise((resolve, reject) => {
      const tx = database.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(workspaceId);
      req.onsuccess = () => resolve((req.result as LocalWorkspaceSnapshot) || null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

async function saveLocalWorkspace(snapshot: LocalWorkspaceSnapshot): Promise<void> {
  try {
    const database = await openLocalDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = database.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      const req = store.put(snapshot);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('IndexedDB write skipped:', err);
  }
}

const INITIAL_EDGES: MindEdge[] = [
  {
    id: 'edge-q3-budget-board-deck',
    workspaceId: 'local-default',
    ownerId: 'local-user',
    sourceNodeId: 'work-q3-budget',
    targetNodeId: 'work-board-deck',
    label: 'Feeds Q3 financial metrics',
  },
  {
    id: 'edge-launch-email-board-deck',
    workspaceId: 'local-default',
    ownerId: 'local-user',
    sourceNodeId: 'work-launch-email',
    targetNodeId: 'work-board-deck',
    label: 'Executive launch sign-off',
  },
  {
    id: 'edge-threejs-ui-patterns',
    workspaceId: 'local-default',
    ownerId: 'local-user',
    sourceNodeId: 'skill-threejs',
    targetNodeId: 'skill-ui-patterns',
    label: 'Spatial shader architecture',
  },
];

export interface UseMindMapStoreResult {
  user: User | null;
  authReady: boolean;
  isCloudSynced: boolean;
  persistenceMode: 'firestore' | 'indexeddb';
  workspaceId: string;
  workspaceName: string;
  categories: MindCategory[];
  files: MindFileNode[];
  edges: MindEdge[];
  formation: FormationMode;
  explosionLevel: number;
  authError: string | null;
  clearAuthError: () => void;
  setFormation: (formation: FormationMode) => void;
  setExplosionLevel: (level: number | ((prev: number) => number)) => void;
  setWorkspaceName: (name: string) => void;
  upsertCategory: (category: MindCategory) => Promise<void>;
  upsertNode: (node: MindFileNode) => Promise<void>;
  deleteNode: (nodeId: string) => Promise<void>;
  markAllCaughtUp: () => Promise<void>;
  upsertCategoriesAndNodes: (
    newCategories: MindCategory[],
    newNodes: MindFileNode[],
    newEdges?: MindEdge[]
  ) => Promise<void>;
  updateCategoryColor: (catId: string, color: string) => Promise<void>;
  updateCategoryFinish: (catId: string, finish: MaterialFinish) => Promise<void>;
  upsertEdge: (edge: Omit<MindEdge, 'workspaceId' | 'ownerId'>) => Promise<void>;
  deleteEdge: (edgeId: string) => Promise<void>;
  signInGoogle: () => Promise<void>;
  signInAnonymous: () => Promise<void>;
  logout: () => Promise<void>;
}

export function useMindMapStore(requestedWorkspaceId?: string): UseMindMapStoreResult {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(!isFirebaseConfigured || !auth);
  const [authError, setAuthError] = useState<string | null>(null);

  const [workspaceName, setWorkspaceNameState] = useState<string>('Reactive Mind Workspace');
  const [categories, setCategories] = useState<MindCategory[]>(INITIAL_CATEGORIES);
  const [files, setFiles] = useState<MindFileNode[]>(INITIAL_FILES);
  const [edges, setEdges] = useState<MindEdge[]>(INITIAL_EDGES);
  const [formation, setFormationState] = useState<FormationMode>('clusters');
  const [explosionLevel, setExplosionLevelState] = useState<number>(0.3);

  const existingCategoryIdsRef = useRef<Set<string>>(new Set());
  const existingNodeIdsRef = useRef<Set<string>>(new Set());
  const existingEdgeIdsRef = useRef<Set<string>>(new Set());
  const isSeedingRef = useRef<boolean>(false);

  const activeWorkspaceId = sanitizeId(
    requestedWorkspaceId || (user ? `ws-${user.uid}` : 'local-default')
  );
  const isCloudSynced = Boolean(isFirebaseConfigured && db && user);
  const persistenceMode: 'firestore' | 'indexeddb' = isCloudSynced ? 'firestore' : 'indexeddb';

  // 1. Track Firebase Auth state
  useEffect(() => {
    if (!auth) {
      setAuthReady(true);
      return;
    }
    const unsubscribe = onAuthStateChanged(
      auth,
      (currentUser) => {
        setUser(currentUser);
        setAuthReady(true);
      },
      (err) => {
        console.error('Firebase Auth listener error:', err);
        setAuthReady(true);
      }
    );
    return () => unsubscribe();
  }, []);

  // 2. Load from IndexedDB when unauthenticated or offline
  useEffect(() => {
    if (!authReady || isCloudSynced) return;
    let cancelled = false;
    loadLocalWorkspace(activeWorkspaceId).then((snapshot) => {
      if (cancelled || !snapshot) return;
      if (snapshot.name) setWorkspaceNameState(snapshot.name);
      if (snapshot.formation) setFormationState(snapshot.formation);
      if (typeof snapshot.explosionLevel === 'number') {
        setExplosionLevelState(snapshot.explosionLevel);
      }
      if (Array.isArray(snapshot.categories) && snapshot.categories.length > 0) {
        setCategories(normalizeLoadedCategories(snapshot.categories));
      }
      if (Array.isArray(snapshot.nodes) && snapshot.nodes.length > 0) {
        setFiles(snapshot.nodes);
      }
      if (Array.isArray(snapshot.edges)) {
        setEdges(snapshot.edges);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [authReady, isCloudSynced, activeWorkspaceId]);

  // 3. Persist local changes to IndexedDB when unauthenticated
  useEffect(() => {
    if (!authReady || isCloudSynced) return;
    saveLocalWorkspace({
      id: activeWorkspaceId,
      name: workspaceName,
      formation,
      explosionLevel,
      categories,
      nodes: files,
      edges,
      updatedAt: new Date().toISOString(),
    });
  }, [
    authReady,
    isCloudSynced,
    activeWorkspaceId,
    workspaceName,
    formation,
    explosionLevel,
    categories,
    files,
    edges,
  ]);

  // 4. Real-time Firestore subscriptions when authenticated
  useEffect(() => {
    if (!authReady || !isCloudSynced || !db || !user) return;

    const uid = user.uid;
    const wsPath = `workspaces/${activeWorkspaceId}`;
    const wsRef = doc(db, 'workspaces', activeWorkspaceId);

    // Subscribe to workspace metadata document and seed if missing
    const unsubWorkspace = onSnapshot(
      wsRef,
      async (snapshot) => {
        if (!snapshot.exists()) {
          if (isSeedingRef.current) return;
          isSeedingRef.current = true;
          try {
            // 1. Create parent Workspace document first so Master Gate exists() passes
            await setDoc(wsRef, {
              name: clampString(workspaceName, 120, 'Reactive Mind Workspace'),
              ownerId: uid,
              formation,
              explosionLevel: Math.max(0, Math.min(1, explosionLevel)),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });

            // 2. Seed initial categories, nodes, and edges in a batch
            const batch = writeBatch(db);
            for (const cat of normalizeLoadedCategories(categories)) {
              const catId = sanitizeId(cat.id);
              const catRef = doc(db, 'workspaces', activeWorkspaceId, 'categories', catId);
              batch.set(catRef, {
                workspaceId: activeWorkspaceId,
                ownerId: uid,
                name: clampString(cat.name, 80, 'Group'),
                symbol: clampString(cat.symbol, 4, 'G'),
                color: clampString(cat.color, 16, '#EC4899'),
                description: clampString(cat.description, 300, ''),
                finish: cat.finish || 'pearl',
                orbitRadius: Number(cat.orbitRadius) || 3.4,
                orbitAngle: Number(cat.orbitAngle) || 0,
                elevation: Number(cat.elevation) || 0,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }

            for (const node of files) {
              const nodeId = sanitizeId(node.id);
              const nodeRef = doc(db, 'workspaces', activeWorkspaceId, 'nodes', nodeId);
              batch.set(nodeRef, {
                workspaceId: activeWorkspaceId,
                ownerId: uid,
                title: clampString(node.title, 160, 'Untitled Item'),
                categoryId: sanitizeId(node.categoryId),
                appSymbol: clampString(node.appSymbol, 4, 'F'),
                appName: clampString(node.appName, 80, 'Workspace'),
                locationPath: clampString(node.locationPath, 300, '/Workspace'),
                storageDrive: clampString(node.storageDrive, 120, 'Cloud Workspace'),
                fileKind: node.fileKind || 'document',
                sizeLabel: clampString(node.sizeLabel, 64, '1 KB'),
                updatedAtLabel: clampString(node.updatedAt, 64, 'Just now'),
                summary: clampString(node.summary, 600, ''),
                content: clampString(node.content, 5000, ''),
                importance: Number(node.importance) || 0.75,
                workloadPriority: node.workloadPriority || 'today',
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }

            for (const edge of edges) {
              const edgeId = sanitizeId(edge.id);
              const edgeRef = doc(db, 'workspaces', activeWorkspaceId, 'edges', edgeId);
              batch.set(edgeRef, {
                workspaceId: activeWorkspaceId,
                ownerId: uid,
                sourceNodeId: sanitizeId(edge.sourceNodeId),
                targetNodeId: sanitizeId(edge.targetNodeId),
                label: clampString(edge.label, 120, 'Related'),
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }

            await batch.commit();
          } catch (err) {
            handleFirestoreError(err, OperationType.CREATE, wsPath);
          } finally {
            isSeedingRef.current = false;
          }
          return;
        }

        const data = snapshot.data() as WorkspaceMetadata;
        if (data.name) setWorkspaceNameState(data.name);
        if (data.formation) setFormationState(data.formation);
        if (typeof data.explosionLevel === 'number') {
          setExplosionLevelState(data.explosionLevel);
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, wsPath);
      }
    );

    // Subscribe to categories subcollection
    const categoriesPath = `workspaces/${activeWorkspaceId}/categories`;
    const categoriesQuery = query(
      collection(db, 'workspaces', activeWorkspaceId, 'categories'),
      where('ownerId', '==', uid)
    );
    const unsubCategories = onSnapshot(
      categoriesQuery,
      (snap) => {
        if (snap.empty && isSeedingRef.current) return;
        const loadedIds = new Set<string>();
        const loadedCategories: MindCategory[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          loadedIds.add(docSnap.id);
          loadedCategories.push({
            id: docSnap.id,
            workspaceId: d.workspaceId,
            ownerId: d.ownerId,
            name: d.name,
            symbol: d.symbol,
            color: d.color,
            description: d.description || '',
            finish: (d.finish as MaterialFinish) || 'pearl',
            orbitRadius: Number(d.orbitRadius) || 3.4,
            orbitAngle: Number(d.orbitAngle) || 0,
            elevation: Number(d.elevation) || 0,
          });
        });
        existingCategoryIdsRef.current = loadedIds;
        if (loadedCategories.length > 0) {
          setCategories(normalizeLoadedCategories(loadedCategories));
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, categoriesPath);
      }
    );

    // Subscribe to nodes subcollection
    const nodesPath = `workspaces/${activeWorkspaceId}/nodes`;
    const nodesQuery = query(
      collection(db, 'workspaces', activeWorkspaceId, 'nodes'),
      where('ownerId', '==', uid)
    );
    const unsubNodes = onSnapshot(
      nodesQuery,
      (snap) => {
        if (snap.empty && isSeedingRef.current) return;
        const loadedIds = new Set<string>();
        const loadedNodes: MindFileNode[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          loadedIds.add(docSnap.id);
          loadedNodes.push({
            id: docSnap.id,
            workspaceId: d.workspaceId,
            ownerId: d.ownerId,
            title: d.title,
            categoryId: d.categoryId,
            appSymbol: d.appSymbol,
            appName: d.appName,
            locationPath: d.locationPath,
            storageDrive: d.storageDrive,
            fileKind: d.fileKind,
            sizeLabel: d.sizeLabel,
            updatedAt: d.updatedAtLabel || 'Synced',
            summary: d.summary,
            content: d.content,
            importance: Number(d.importance) || 0.75,
            workloadPriority: d.workloadPriority || 'today',
          });
        });
        existingNodeIdsRef.current = loadedIds;
        if (loadedNodes.length > 0) {
          setFiles(loadedNodes);
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, nodesPath);
      }
    );

    // Subscribe to edges subcollection
    const edgesPath = `workspaces/${activeWorkspaceId}/edges`;
    const edgesQuery = query(
      collection(db, 'workspaces', activeWorkspaceId, 'edges'),
      where('ownerId', '==', uid)
    );
    const unsubEdges = onSnapshot(
      edgesQuery,
      (snap) => {
        const loadedIds = new Set<string>();
        const loadedEdges: MindEdge[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          loadedIds.add(docSnap.id);
          loadedEdges.push({
            id: docSnap.id,
            workspaceId: d.workspaceId,
            ownerId: d.ownerId,
            sourceNodeId: d.sourceNodeId,
            targetNodeId: d.targetNodeId,
            label: d.label || '',
          });
        });
        existingEdgeIdsRef.current = loadedIds;
        setEdges(loadedEdges);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, edgesPath);
      }
    );

    return () => {
      unsubWorkspace();
      unsubCategories();
      unsubNodes();
      unsubEdges();
    };
  }, [authReady, isCloudSynced, activeWorkspaceId, user]);

  // 5. Workspace Metadata Mutations
  const persistWorkspacePatch = useCallback(
    async (patch: { name?: string; formation?: FormationMode; explosionLevel?: number }) => {
      if (!isCloudSynced || !db || !user) return;
      const wsPath = `workspaces/${activeWorkspaceId}`;
      const wsRef = doc(db, 'workspaces', activeWorkspaceId);
      try {
        await updateDoc(wsRef, {
          ...patch,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, wsPath);
      }
    },
    [isCloudSynced, activeWorkspaceId, user]
  );

  const setFormation = useCallback(
    (nextFormation: FormationMode) => {
      setFormationState(nextFormation);
      persistWorkspacePatch({ formation: nextFormation });
    },
    [persistWorkspacePatch]
  );

  const setExplosionLevel = useCallback(
    (levelOrUpdater: number | ((prev: number) => number)) => {
      setExplosionLevelState((prev) => {
        const nextRaw =
          typeof levelOrUpdater === 'function' ? levelOrUpdater(prev) : levelOrUpdater;
        const clamped = Math.max(0, Math.min(1, Number(nextRaw.toFixed(2))));
        persistWorkspacePatch({ explosionLevel: clamped });
        return clamped;
      });
    },
    [persistWorkspacePatch]
  );

  const setWorkspaceName = useCallback(
    (name: string) => {
      const cleaned = clampString(name, 120, 'Reactive Mind Workspace');
      setWorkspaceNameState(cleaned);
      persistWorkspacePatch({ name: cleaned });
    },
    [persistWorkspacePatch]
  );

  // 6. Category & Node Mutations
  const upsertCategory = useCallback(
    async (cat: MindCategory) => {
      const catId = sanitizeId(cat.id);
      const normalizedCat: MindCategory = {
        ...cat,
        id: catId,
        workspaceId: activeWorkspaceId,
        ownerId: user?.uid || 'local-user',
      };

      setCategories((prev) => {
        const exists = prev.some((c) => c.id === catId);
        return exists ? prev.map((c) => (c.id === catId ? normalizedCat : c)) : [...prev, normalizedCat];
      });

      if (!isCloudSynced || !db || !user) return;
      const path = `workspaces/${activeWorkspaceId}/categories/${catId}`;
      const ref = doc(db, 'workspaces', activeWorkspaceId, 'categories', catId);

      const baseFields = {
        name: clampString(cat.name, 80, 'Group'),
        symbol: clampString(cat.symbol, 4, 'G'),
        color: clampString(cat.color, 16, '#3B82F6'),
        description: clampString(cat.description, 300, ''),
        finish: cat.finish || 'pearl',
        orbitRadius: Number(cat.orbitRadius) || 3.4,
        orbitAngle: Number(cat.orbitAngle) || 0,
        elevation: Number(cat.elevation) || 0,
        updatedAt: serverTimestamp(),
      };

      try {
        if (existingCategoryIdsRef.current.has(catId)) {
          await updateDoc(ref, baseFields);
        } else {
          await setDoc(ref, {
            ...baseFields,
            workspaceId: activeWorkspaceId,
            ownerId: user.uid,
            createdAt: serverTimestamp(),
          });
          existingCategoryIdsRef.current.add(catId);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    },
    [isCloudSynced, activeWorkspaceId, user]
  );

  const upsertNode = useCallback(
    async (node: MindFileNode) => {
      const nodeId = sanitizeId(node.id);
      const normalizedNode: MindFileNode = {
        ...node,
        id: nodeId,
        categoryId: sanitizeId(node.categoryId),
        workspaceId: activeWorkspaceId,
        ownerId: user?.uid || 'local-user',
      };

      setFiles((prev) => {
        const exists = prev.some((f) => f.id === nodeId);
        return exists
          ? prev.map((f) => (f.id === nodeId ? normalizedNode : f))
          : [normalizedNode, ...prev];
      });

      if (!isCloudSynced || !db || !user) return;
      const path = `workspaces/${activeWorkspaceId}/nodes/${nodeId}`;
      const ref = doc(db, 'workspaces', activeWorkspaceId, 'nodes', nodeId);

      const mutableFields = {
        title: clampString(node.title, 160, 'Untitled Item'),
        categoryId: sanitizeId(node.categoryId),
        appSymbol: clampString(node.appSymbol, 4, 'F'),
        appName: clampString(node.appName, 80, 'Workspace'),
        locationPath: clampString(node.locationPath, 300, '/Workspace'),
        storageDrive: clampString(node.storageDrive, 120, 'Cloud Workspace'),
        fileKind: node.fileKind || 'document',
        sizeLabel: clampString(node.sizeLabel, 64, '1 KB'),
        updatedAtLabel: clampString(node.updatedAt, 64, 'Just now'),
        summary: clampString(node.summary, 600, ''),
        content: clampString(node.content, 5000, ''),
        importance: Number(node.importance) || 0.75,
        workloadPriority: node.workloadPriority || 'today',
        updatedAt: serverTimestamp(),
      };

      try {
        if (existingNodeIdsRef.current.has(nodeId)) {
          await updateDoc(ref, mutableFields);
        } else {
          await setDoc(ref, {
            ...mutableFields,
            workspaceId: activeWorkspaceId,
            ownerId: user.uid,
            createdAt: serverTimestamp(),
          });
          existingNodeIdsRef.current.add(nodeId);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    },
    [isCloudSynced, activeWorkspaceId, user]
  );

  const upsertCategoriesAndNodes = useCallback(
    async (
      newCategories: MindCategory[],
      newNodes: MindFileNode[],
      newEdges: MindEdge[] = []
    ) => {
      for (const cat of newCategories) {
        await upsertCategory(cat);
      }
      for (const node of newNodes) {
        await upsertNode(node);
      }
      for (const edge of newEdges) {
        const edgeId = sanitizeId(edge.id);
        const normalizedEdge: MindEdge = {
          ...edge,
          id: edgeId,
          workspaceId: activeWorkspaceId,
          ownerId: user?.uid || 'local-user',
        };
        setEdges((prev) => {
          const exists = prev.some((e) => e.id === edgeId);
          return exists
            ? prev.map((e) => (e.id === edgeId ? normalizedEdge : e))
            : [...prev, normalizedEdge];
        });
        if (isCloudSynced && db && user) {
          const path = `workspaces/${activeWorkspaceId}/edges/${edgeId}`;
          const ref = doc(db, 'workspaces', activeWorkspaceId, 'edges', edgeId);
          try {
            if (existingEdgeIdsRef.current.has(edgeId)) {
              await updateDoc(ref, {
                sourceNodeId: sanitizeId(edge.sourceNodeId),
                targetNodeId: sanitizeId(edge.targetNodeId),
                label: clampString(edge.label, 120, 'Related'),
                updatedAt: serverTimestamp(),
              });
            } else {
              await setDoc(ref, {
                workspaceId: activeWorkspaceId,
                ownerId: user.uid,
                sourceNodeId: sanitizeId(edge.sourceNodeId),
                targetNodeId: sanitizeId(edge.targetNodeId),
                label: clampString(edge.label, 120, 'Related'),
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
              existingEdgeIdsRef.current.add(edgeId);
            }
          } catch (err) {
            handleFirestoreError(err, OperationType.WRITE, path);
          }
        }
      }
    },
    [upsertCategory, upsertNode, isCloudSynced, activeWorkspaceId, user]
  );

  const updateCategoryColor = useCallback(
    async (catId: string, color: string) => {
      const target = categories.find((c) => c.id === catId);
      if (!target) return;
      await upsertCategory({ ...target, color });
    },
    [categories, upsertCategory]
  );

  const updateCategoryFinish = useCallback(
    async (catId: string, finish: MaterialFinish) => {
      const target = categories.find((c) => c.id === catId);
      if (!target) return;
      await upsertCategory({ ...target, finish });
    },
    [categories, upsertCategory]
  );

  const upsertEdge = useCallback(
    async (edge: Omit<MindEdge, 'workspaceId' | 'ownerId'>) => {
      const edgeId = sanitizeId(edge.id);
      const fullEdge: MindEdge = {
        ...edge,
        id: edgeId,
        workspaceId: activeWorkspaceId,
        ownerId: user?.uid || 'local-user',
      };
      setEdges((prev) => {
        const exists = prev.some((e) => e.id === edgeId);
        return exists ? prev.map((e) => (e.id === edgeId ? fullEdge : e)) : [...prev, fullEdge];
      });

      if (!isCloudSynced || !db || !user) return;
      const path = `workspaces/${activeWorkspaceId}/edges/${edgeId}`;
      const ref = doc(db, 'workspaces', activeWorkspaceId, 'edges', edgeId);
      try {
        if (existingEdgeIdsRef.current.has(edgeId)) {
          await updateDoc(ref, {
            sourceNodeId: sanitizeId(edge.sourceNodeId),
            targetNodeId: sanitizeId(edge.targetNodeId),
            label: clampString(edge.label, 120, 'Related'),
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            workspaceId: activeWorkspaceId,
            ownerId: user.uid,
            sourceNodeId: sanitizeId(edge.sourceNodeId),
            targetNodeId: sanitizeId(edge.targetNodeId),
            label: clampString(edge.label, 120, 'Related'),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          existingEdgeIdsRef.current.add(edgeId);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    },
    [isCloudSynced, activeWorkspaceId, user]
  );

  const deleteEdge = useCallback(
    async (edgeId: string) => {
      const cleanId = sanitizeId(edgeId);
      setEdges((prev) => prev.filter((e) => e.id !== cleanId));
      if (!isCloudSynced || !db || !user) return;
      const path = `workspaces/${activeWorkspaceId}/edges/${cleanId}`;
      try {
        await deleteDoc(doc(db, 'workspaces', activeWorkspaceId, 'edges', cleanId));
        existingEdgeIdsRef.current.delete(cleanId);
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [isCloudSynced, activeWorkspaceId, user]
  );

  const deleteNode = useCallback(
    async (nodeId: string) => {
      const cleanId = sanitizeId(nodeId);
      setFiles((prev) => prev.filter((f) => f.id !== cleanId));
      setEdges((prev) =>
        prev.filter((e) => e.sourceNodeId !== cleanId && e.targetNodeId !== cleanId)
      );
      if (!isCloudSynced || !db || !user) return;
      const path = `workspaces/${activeWorkspaceId}/nodes/${cleanId}`;
      try {
        await deleteDoc(doc(db, 'workspaces', activeWorkspaceId, 'nodes', cleanId));
        existingNodeIdsRef.current.delete(cleanId);
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [isCloudSynced, activeWorkspaceId, user]
  );

  const markAllCaughtUp = useCallback(async () => {
    setFiles((prev) => prev.map((f) => ({ ...f, workloadPriority: 'caught-up' })));
    if (!isCloudSynced || !db || !user) return;
    for (const node of files) {
      if (node.workloadPriority !== 'caught-up') {
        await upsertNode({ ...node, workloadPriority: 'caught-up' });
      }
    }
  }, [files, isCloudSynced, user, upsertNode]);

  // 7. Authentication actions
  const signInGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setAuthError(message);
    }
  }, []);

  const signInAnonymous = useCallback(async () => {
    setAuthError(null);
    try {
      await signInAnonymousUser();
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (message.includes('auth/operation-not-allowed') || message.includes('admin-restricted-operation')) {
        setAuthError(
          'Anonymous sign-in is currently disabled in your Firebase project. Enable Anonymous Auth in the Firebase Console (Authentication -> Sign-in method -> Anonymous), or sign in with Google.'
        );
      } else {
        setAuthError(message);
      }
    }
  }, []);

  const logout = useCallback(async () => {
    setAuthError(null);
    try {
      await signOutUser();
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setAuthError(message);
    }
  }, []);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  return {
    user,
    authReady,
    isCloudSynced,
    persistenceMode,
    workspaceId: activeWorkspaceId,
    workspaceName,
    categories,
    files,
    edges,
    formation,
    explosionLevel,
    authError,
    clearAuthError,
    setFormation,
    setExplosionLevel,
    setWorkspaceName,
    upsertCategory,
    upsertNode,
    deleteNode,
    markAllCaughtUp,
    upsertCategoriesAndNodes,
    updateCategoryColor,
    updateCategoryFinish,
    upsertEdge,
    deleteEdge,
    signInGoogle,
    signInAnonymous,
    logout,
  };
}

export const useMindMap = useMindMapStore;
