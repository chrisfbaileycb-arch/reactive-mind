/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type MaterialFinish = 'glass' | 'pearl' | 'metal' | 'matte';

export type PlanTier = 'free' | 'paid';

export type FormationMode =
  | 'clusters'        // Grouped by Life Clusters (Hawaii Trip, Grocery Run, Tax Docs, Work, Personal)
  | 'daily-flow'      // Sorted along a Today's Workload Priority Arc
  | 'app-grid'        // Organized into clean columns by App Emblem
  | 'kaleidoscope'    // Balanced symmetrical color mandala when organized
  | 'caught-up-smile'; // Peaceful 3D Smile formation when everything is caught up

export type ConnectedAgentId = 'gemini' | 'claude' | 'mcp-bridge';

export interface WorkspaceMetadata {
  id: string;
  name: string;
  ownerId: string;
  formation: FormationMode;
  explosionLevel: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface MindCategory {
  id: string;
  workspaceId?: string;
  ownerId?: string;
  name: string;
  symbol: string;
  color: string;
  description: string;
  finish: MaterialFinish;
  orbitRadius: number;
  orbitAngle: number;
  elevation: number;
  isConnectorGroup?: boolean;
  connectorType?:
    | 'local-folder'
    | 'gmail'
    | 'outlook'
    | 'google-drive'
    | 'discord'
    | 'whatsapp'
    | 'email-archive'
    | 'cloud-mount';
}

export type FileKind = 'email' | 'document' | 'photo' | 'sheet' | 'note' | 'video' | 'folder' | 'chat';

export interface RealFileMetadata {
  name: string;
  relativePath: string;
  mimeType: string;
  sizeBytes: number;
  lastModified: number;
  lastModifiedISO: string;
}

export interface MindFileNode {
  id: string;
  workspaceId?: string;
  ownerId?: string;
  title: string;
  categoryId: string;
  appSymbol: string;
  appName: string;
  locationPath: string;
  storageDrive: string;
  fileKind: FileKind;
  sizeLabel: string;
  updatedAt: string;
  summary: string;
  content: string;
  importance: number;
  workloadPriority: 'urgent' | 'today' | 'caught-up';
  /** Primary deterministic launch target (canonical web URL / deep link, zero credential storage) */
  primaryUrl?: string;
  /** Optional secondary link for confirmation email, receipt, or supporting document */
  proofUrl?: string;
  /** Label for the optional secondary proof/receipt action */
  proofLabel?: string;
  /** Marks a manually added local web bookmark */
  isLocalBookmark?: boolean;
  metadata?: RealFileMetadata;
  coordinateOverride?: [number, number, number];
}

export interface MindEdge {
  id: string;
  workspaceId: string;
  ownerId: string;
  sourceNodeId: string;
  targetNodeId: string;
  label: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface StorageConnectorConfig {
  id: string;
  name: string;
  provider:
    | 'local-folder'
    | 'gmail'
    | 'outlook'
    | 'google-drive'
    | 'discord'
    | 'whatsapp'
    | 'email-vault';
  symbol: string;
  color: string;
  finish: MaterialFinish;
  categoryId: string;
  connected: boolean;
  accountOrPathLabel: string;
  itemCount: number;
  lastSynced: string;
  requiresPaidTier?: boolean;
}

export interface ShareCapturePayload {
  title: string;
  text: string;
  url: string;
}

export interface MrReactiveProgress {
  dismissed: boolean;
  completedQuickWin: boolean;
  completedDemo: boolean;
  lastCheckpoint: 'welcome' | 'quick-win' | 'micro-demo' | 'backup-or-sync';
  lastVisitedAt: string;
}

export interface GmailOAuthConfig {
  clientId: string;
  accessToken: string;
  scope: string;
  userEmail?: string;
}

export type MCPToolName = 'sort_spheres' | 'highlight_node' | 'query_cluster';

export interface MCPCommandPayload {
  id?: string;
  tool: MCPToolName;
  params: {
    formation?: FormationMode;
    nodeId?: string;
    clusterId?: string;
    query?: string;
    coordinates?: Record<string, [number, number, number]>;
    explosionLevel?: number;
  };
  agentName?: string;
  timestamp?: string;
}

export type SpatialActionType =
  | 'EXPLODE_ALL'
  | 'CLUSTER_ALL'
  | 'FOCUS_CATEGORY'
  | 'RETRIEVE_FILE'
  | 'CREATE_NODE'
  | 'UPDATE_CATEGORY_COLOR'
  | 'SET_FORMATION'
  | 'NONE';

export interface AgentToolTrace {
  id: string;
  agentName: string;
  toolName: string;
  querySummary: string;
  scannedCount: number;
  matchedCount: number;
  timestamp: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  agentName?: string;
  toolCalled?: string;
  text: string;
  timestamp: string;
  retrievedFileIds?: string[];
  actionTriggered?: SpatialActionType;
  formationTriggered?: FormationMode;
  suggestedFollowUps?: string[];
}