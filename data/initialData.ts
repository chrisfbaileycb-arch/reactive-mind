/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  MindCategory,
  MindFileNode,
  FileKind,
  MaterialFinish,
  RealFileMetadata,
} from '../types';

export interface ParsedDirectoryEntry {
  name: string;
  relativePath: string;
  topFolderName: string;
  mimeType: string;
  sizeBytes: number;
  lastModified: number;
  textPreview?: string;
}

/**
 * Deterministic canonical URL launcher using an anchor element with target="_blank"
 * (zero LLM latency, zero credential storage, iframe-safe without window.open).
 */
export function launchExternalUrl(rawUrl?: string): boolean {
  if (!rawUrl || !rawUrl.trim()) return false;
  const trimmed = rawUrl.trim();
  const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(normalized);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    const anchor = document.createElement('a');
    anchor.href = parsed.toString();
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    return true;
  } catch {
    return false;
  }
}

/**
 * Checks whether an input string looks like a web URL or domain (e.g., "kingsoopers.com", "https://tripadvisor.com/...").
 */
export function looksLikeUrl(input: string): boolean {
  const trimmed = input.trim();
  if (!trimmed || /\s/.test(trimmed)) return false;
  if (/^https?:\/\/[^\s]+/i.test(trimmed)) return true;
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+(\/[^\s]*)?$/i.test(trimmed);
}

/**
 * Normalizes a pasted URL and creates a deterministic 3D sphere node with inferred title, domain, and emblem.
 */
export function parseUrlToQuickNode(
  rawUrl: string,
  categoryId: string,
  options?: {
    customTitle?: string;
    proofUrl?: string;
    proofLabel?: string;
    workspaceId?: string;
    ownerId?: string;
  }
): MindFileNode | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

  try {
    const parsed = new URL(normalized);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;

    const hostClean = parsed.hostname.replace(/^www\./i, '');
    const domainParts = hostClean.split('.');
    const brandRaw = domainParts[0] || 'Web';
    const brandLabel = brandRaw.charAt(0).toUpperCase() + brandRaw.slice(1);

    const KNOWN_BRANDS: Record<string, { name: string; symbol: string; kind: FileKind }> = {
      tripadvisor: { name: 'Tripadvisor', symbol: 'T', kind: 'note' },
      kingsoopers: { name: 'King Soopers', symbol: 'K', kind: 'note' },
      walmart: { name: 'Walmart', symbol: 'W', kind: 'note' },
      amazon: { name: 'Amazon', symbol: 'A', kind: 'note' },
      ebay: { name: 'eBay', symbol: 'E', kind: 'note' },
      mail: { name: 'Gmail / Mail', symbol: 'G', kind: 'email' },
      outlook: { name: 'Outlook', symbol: 'O', kind: 'email' },
      drive: { name: 'Google Drive', symbol: 'D', kind: 'document' },
      docs: { name: 'Google Docs', symbol: 'D', kind: 'document' },
      sheets: { name: 'Google Sheets', symbol: '$', kind: 'sheet' },
      youtube: { name: 'YouTube', symbol: 'Y', kind: 'video' },
      airbnb: { name: 'Airbnb', symbol: 'A', kind: 'note' },
      delta: { name: 'Delta Air', symbol: 'D', kind: 'email' },
      united: { name: 'United Air', symbol: 'U', kind: 'email' },
      irs: { name: 'IRS Portal', symbol: 'T', kind: 'document' },
      target: { name: 'Target', symbol: 'T', kind: 'note' },
      costco: { name: 'Costco', symbol: 'C', kind: 'note' },
    };

    const matchedBrand = KNOWN_BRANDS[brandRaw.toLowerCase()];
    const appName = matchedBrand?.name || brandLabel;
    const appSymbol = matchedBrand?.symbol || brandLabel.charAt(0).toUpperCase();
    const fileKind: FileKind = matchedBrand?.kind || 'note';

    const pathSlug = parsed.pathname
      .split('/')
      .filter(Boolean)
      .pop()
      ?.replace(/[-_]+/g, ' ')
      .replace(/\.[a-z0-9]+$/i, '')
      .trim();

    const inferredTitle =
      options?.customTitle?.trim() ||
      (pathSlug && pathSlug.length > 2
        ? `${appName} — ${pathSlug.charAt(0).toUpperCase() + pathSlug.slice(1).slice(0, 42)}`
        : `${appName} Quick Link`);

    return {
      id: `link-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      workspaceId: options?.workspaceId,
      ownerId: options?.ownerId,
      title: inferredTitle.slice(0, 120),
      categoryId,
      appSymbol,
      appName,
      locationPath: hostClean + (parsed.pathname !== '/' ? parsed.pathname.slice(0, 48) : ''),
      storageDrive: 'Live Web Link',
      fileKind,
      sizeLabel: 'Web Link',
      updatedAt: 'Just added',
      summary: `1-tap deterministic link to ${hostClean}. Opens natively in your browser with zero stored passwords.`,
      content: `${inferredTitle}\nPrimary Live Action URL: ${parsed.toString()}\n${
        options?.proofUrl ? `Proof / Receipt URL: ${options.proofUrl}\n` : ''
      }\nTap "Go to Source" to launch immediately.`,
      importance: 1.15,
      workloadPriority: 'today',
      primaryUrl: parsed.toString(),
      proofUrl: options?.proofUrl?.trim() || undefined,
      proofLabel: options?.proofLabel?.trim() || (options?.proofUrl ? 'Proof / Receipt' : undefined),
      isLocalBookmark: true,
    };
  } catch {
    return null;
  }
}

export function inferFileKindFromMimeOrName(filename: string, mimeType = ''): FileKind {
  const lower = filename.toLowerCase();
  const mime = mimeType.toLowerCase();
  if (
    mime.startsWith('image/') ||
    /\.(png|jpg|jpeg|webp|gif|svg|heic|avif)$/i.test(lower)
  ) {
    return 'photo';
  }
  if (mime.startsWith('video/') || /\.(mp4|mov|webm|mkv)$/i.test(lower)) {
    return 'video';
  }
  if (
    mime.includes('spreadsheet') ||
    mime.includes('csv') ||
    /\.(csv|xlsx|xls|numbers|tsv)$/i.test(lower)
  ) {
    return 'sheet';
  }
  if (mime.includes('message/rfc822') || /\.(eml|mbox|msg)$/i.test(lower)) {
    return 'email';
  }
  if (/\.(md|txt|rtf|org|todo)$/i.test(lower)) {
    return 'note';
  }
  return 'document';
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 1024) return `${bytes || 0} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Dynamically maps real parsed directory entries from File System Access API
 * or HTML5 webkitdirectory input into the 3D scene data schema (MindCategory + MindFileNode[]).
 */
export function mapDirectoryEntriesToSceneNodes(
  rootFolderName: string,
  entries: ParsedDirectoryEntry[],
  existingCategories: MindCategory[],
  options?: {
    customColor?: string;
    customFinish?: MaterialFinish;
    customSymbol?: string;
    targetCategoryId?: string;
  }
): {
  category: MindCategory;
  nodes: MindFileNode[];
} {
  const categoryId =
    options?.targetCategoryId ||
    `dir-${rootFolderName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

  const existing = existingCategories.find((c) => c.id === categoryId);
  const count = existingCategories.length;
  const symbol = (
    options?.customSymbol ||
    rootFolderName.trim().charAt(0) ||
    'F'
  ).toUpperCase();

  const category: MindCategory = existing
    ? {
        ...existing,
        color: options?.customColor || existing.color,
        finish: options?.customFinish || existing.finish,
        symbol,
        description: `Local folder: ${rootFolderName} (${entries.length} files)`,
      }
    : {
        id: categoryId,
        name: rootFolderName,
        symbol,
        color: options?.customColor || '#06B6D4',
        description: `Local folder: ${rootFolderName} (${entries.length} files)`,
        finish: options?.customFinish || 'pearl',
        orbitRadius: 5.0,
        orbitAngle: (count * (Math.PI * 2)) / Math.max(count + 1, 1),
        elevation: count % 2 === 0 ? 0.65 : -0.65,
        isConnectorGroup: true,
        connectorType: 'local-folder',
      };

  const nodes: MindFileNode[] = entries.map((entry, idx) => {
    const metadata: RealFileMetadata = {
      name: entry.name,
      relativePath: entry.relativePath,
      mimeType: entry.mimeType || 'application/octet-stream',
      sizeBytes: entry.sizeBytes,
      lastModified: entry.lastModified,
      lastModifiedISO: new Date(entry.lastModified || Date.now()).toISOString(),
    };

    const kind = inferFileKindFromMimeOrName(entry.name, entry.mimeType);
    const sizeLabel = formatFileSize(entry.sizeBytes);
    const modifiedDate = new Date(entry.lastModified || Date.now()).toLocaleDateString(
      undefined,
      { month: 'short', day: 'numeric', year: 'numeric' }
    );

    const subFolder = entry.relativePath.includes('/')
      ? entry.relativePath.split('/').slice(0, -1).join(' / ')
      : rootFolderName;

    return {
      id: `fs-${categoryId}-${entry.relativePath.replace(/[^a-zA-Z0-9_-]/g, '_')}-${idx}`,
      title: entry.name,
      categoryId: category.id,
      appSymbol: symbol,
      appName: `Local Folder (${rootFolderName})`,
      locationPath: `${subFolder} · ${entry.name}`,
      storageDrive: rootFolderName,
      fileKind: kind,
      sizeLabel,
      updatedAt: modifiedDate,
      summary: `${entry.mimeType || kind.toUpperCase()} · ${sizeLabel} · Modified ${modifiedDate}`,
      content:
        entry.textPreview && entry.textPreview.trim().length > 0
          ? `File: ${entry.name}\nRelative Path: ${entry.relativePath}\nMIME Type: ${metadata.mimeType}\nSize: ${sizeLabel}\nLast Modified: ${metadata.lastModifiedISO}\n\n--- Preview ---\n${entry.textPreview}`
          : `File: ${entry.name}\nRelative Path: ${entry.relativePath}\nMIME Type: ${metadata.mimeType}\nSize: ${sizeLabel}\nLast Modified: ${metadata.lastModifiedISO}`,
      importance: Math.min(1.3, Math.max(0.9, 0.95 + Math.log10(Math.max(entry.sizeBytes, 100)) * 0.05)),
      workloadPriority: idx < 3 ? 'urgent' : idx < 8 ? 'today' : 'caught-up',
      metadata,
    };
  });

  return { category, nodes };
}

/**
 * Zero-Signup Interactive Sandbox Life Clusters
 * Ephemeral, everyday clusters ("Add It, Use It, Delete It") with deterministic live links.
 */
export const INITIAL_CATEGORIES: MindCategory[] = [
  {
    id: 'hawaii-trip',
    name: 'Hawaii Trip',
    symbol: 'H',
    color: '#06B6D4', // Ocean Cyan
    description: 'Flight boarding, Tripadvisor spots, and hotel check-in — pop open for the trip, delete when back home',
    finish: 'pearl',
    orbitRadius: 4.7,
    orbitAngle: 0.25,
    elevation: 0.45,
  },
  {
    id: 'grocery-run',
    name: 'Grocery Run',
    symbol: 'G',
    color: '#F97316', // Coral Orange
    description: 'King Soopers cart, Walmart pickup, and Amazon pantry restock in one tap',
    finish: 'pearl',
    orbitRadius: 4.7,
    orbitAngle: 1.5,
    elevation: -0.35,
  },
  {
    id: 'work',
    name: 'Work',
    symbol: 'W',
    color: '#EC4899', // Vibrant Pink (Work Cluster)
    description: 'Client proposals, team docs, Q4 budget sheet, and launch calendar',
    finish: 'pearl',
    orbitRadius: 4.7,
    orbitAngle: 2.75,
    elevation: 0.35,
  },
  {
    id: 'tax-docs',
    name: 'Tax Docs',
    symbol: 'T',
    color: '#8B5CF6', // Amethyst Violet
    description: 'IRS portal, 2025 Tax Return PDF, W-2s, and deductible receipts',
    finish: 'glass',
    orbitRadius: 4.7,
    orbitAngle: 4.0,
    elevation: -0.4,
  },
  {
    id: 'personal',
    name: 'Personal',
    symbol: 'P',
    color: '#10B981', // Fresh Mint Emerald
    description: 'Everyday favorites, family album, recipes, and home plans',
    finish: 'glass',
    orbitRadius: 4.7,
    orbitAngle: 5.25,
    elevation: 0.3,
  },
];

export const INITIAL_FILES: MindFileNode[] = [
  // HAWAII TRIP (Ocean Cyan)
  {
    id: 'hawaii-tripadvisor-guide',
    title: 'Tripadvisor Maui & Oahu Spots',
    categoryId: 'hawaii-trip',
    appSymbol: 'T',
    appName: 'Tripadvisor',
    locationPath: 'tripadvisor.com · Saved Hawaii Itinerary',
    storageDrive: 'Live Web Link',
    fileKind: 'note',
    sizeLabel: 'Web Link',
    updatedAt: 'Today',
    summary: 'Snorkel beaches, sunset dinners, and Road to Hana stops saved for the trip.',
    content: `Hawaii Trip — Tripadvisor Itinerary\nTap "Go to Source" to jump straight to Tripadvisor.\n\n• Wailea Beach sunrise snorkel\n• Mama's Fish House reservation\n• Haleakala sunset overlook`,
    importance: 1.25,
    workloadPriority: 'urgent',
    primaryUrl: 'https://www.tripadvisor.com/Tourism-g28932-Hawaii-Vacations.html',
    proofUrl: 'https://mail.google.com/mail/u/0/#search/Tripadvisor+Hawaii',
    proofLabel: 'Booking Email',
    isLocalBookmark: true,
  },
  {
    id: 'hawaii-flight-boarding',
    title: 'Hawaii Flight #HNL849',
    categoryId: 'hawaii-trip',
    appSymbol: 'H',
    appName: 'Hawaiian Air',
    locationPath: 'hawaiianairlines.com · My Trips',
    storageDrive: 'Live Web Link',
    fileKind: 'email',
    sizeLabel: 'Boarding Link',
    updatedAt: 'Yesterday',
    summary: 'Direct check-in portal for Honolulu flight (Seat 12A) plus static confirmation email link.',
    content: `Airline Confirmation: #HNL849\nDeparture: Friday at 8:45 AM (Seat 12A)\n\nPrimary Action opens Hawaiian Airlines My Trips.\nProof / Receipt opens your Gmail confirmation search.`,
    importance: 1.2,
    workloadPriority: 'urgent',
    primaryUrl: 'https://www.hawaiianairlines.com/my-trips',
    proofUrl: 'https://mail.google.com/mail/u/0/#search/HNL849+Hawaii+Flight',
    proofLabel: 'Confirmation Email',
    isLocalBookmark: true,
  },
  {
    id: 'hawaii-hotel-checkin',
    title: 'Royal Hawaiian Oceanfront',
    categoryId: 'hawaii-trip',
    appSymbol: 'R',
    appName: 'Hotel Portal',
    locationPath: 'royal-hawaiian.com · Check-In 3 PM',
    storageDrive: 'Live Web Link',
    fileKind: 'note',
    sizeLabel: 'Web Link',
    updatedAt: '2 days ago',
    summary: 'Direct resort info, digital check-in, and valet parking details.',
    content: `Royal Hawaiian Resort\nCheck-in: 3:00 PM · Waikiki Beachfront\nDirect resort portal with no passwords stored in Reactive Mind.`,
    importance: 1.05,
    workloadPriority: 'today',
    primaryUrl: 'https://www.royal-hawaiian.com/',
    proofUrl: 'https://outlook.office.com/mail/deeplink/compose?subject=Hotel%20Receipt',
    proofLabel: 'Hotel Receipt',
    isLocalBookmark: true,
  },

  // GROCERY RUN (Coral Orange)
  {
    id: 'grocery-king-soopers',
    title: 'King Soopers Weekly Cart',
    categoryId: 'grocery-run',
    appSymbol: 'K',
    appName: 'King Soopers',
    locationPath: 'kingsoopers.com · Weekly Pickup Cart',
    storageDrive: 'Live Web Link',
    fileKind: 'note',
    sizeLabel: 'Live Cart',
    updatedAt: '1 hour ago',
    summary: 'Open your active King Soopers digital coupons and curbside pickup cart in one tap.',
    content: `King Soopers Weekly Cart\n• Sourdough loaf & honeycrisp apples\n• Espresso beans & oat milk\n• Fresh salmon & baby spinach`,
    importance: 1.25,
    workloadPriority: 'urgent',
    primaryUrl: 'https://www.kingsoopers.com/',
    proofUrl: 'https://www.kingsoopers.com/mypurchases',
    proofLabel: 'Past Receipts',
    isLocalBookmark: true,
  },
  {
    id: 'grocery-walmart-pickup',
    title: 'Walmart Household Restock',
    categoryId: 'grocery-run',
    appSymbol: 'W',
    appName: 'Walmart',
    locationPath: 'walmart.com · Grocery & Household',
    storageDrive: 'Live Web Link',
    fileKind: 'note',
    sizeLabel: 'Web Link',
    updatedAt: 'Today',
    summary: 'Paper towels, laundry pods, and weekend barbecue supplies.',
    content: `Walmart Pickup List\nTap "Go to Source" to open Walmart Grocery directly in your signed-in browser.`,
    importance: 1.1,
    workloadPriority: 'today',
    primaryUrl: 'https://www.walmart.com/grocery',
    isLocalBookmark: true,
  },
  {
    id: 'grocery-amazon-pantry',
    title: 'Amazon Pantry & Orders',
    categoryId: 'grocery-run',
    appSymbol: 'A',
    appName: 'Amazon',
    locationPath: 'amazon.com · Cart & Subscribe',
    storageDrive: 'Live Web Link',
    fileKind: 'note',
    sizeLabel: 'Web Link',
    updatedAt: 'Yesterday',
    summary: 'Coffee filters, sparkling water packs, and package tracking.',
    content: `Amazon Pantry Restock\nPrimary link opens your live Amazon cart. Proof link opens Your Orders for returns/receipts.`,
    importance: 1.0,
    workloadPriority: 'caught-up',
    primaryUrl: 'https://www.amazon.com/gp/cart/view.html',
    proofUrl: 'https://www.amazon.com/gp/css/order-history',
    proofLabel: 'Order Receipts',
    isLocalBookmark: true,
  },

  // WORK (Vibrant Pink #EC4899)
  {
    id: 'work-gmail-proposal',
    title: 'Client Proposal Thread',
    categoryId: 'work',
    appSymbol: 'G',
    appName: 'Gmail',
    locationPath: 'mail.google.com · Starred Inbox',
    storageDrive: 'Google Workspace',
    fileKind: 'email',
    sizeLabel: 'Deep Link',
    updatedAt: 'Today, 10:30 AM',
    summary: 'Email thread from Sarah with the updated spring project budget and timeline approval.',
    content: `From: Sarah Jenkins <sarah@brightstudio.co>\nSubject: Approved Spring Project Proposal\n\nTap "Go to Source" to jump straight to Gmail Starred Inbox natively.`,
    importance: 1.25,
    workloadPriority: 'urgent',
    primaryUrl: 'https://mail.google.com/mail/u/0/#starred',
    proofUrl: 'https://drive.google.com/drive/my-drive',
    proofLabel: 'Signed PDF',
  },
  {
    id: 'work-docs-meeting',
    title: 'Monday Team Notes',
    categoryId: 'work',
    appSymbol: 'D',
    appName: 'Google Docs',
    locationPath: 'docs.google.com · Weekly Notes',
    storageDrive: 'Google Drive',
    fileKind: 'document',
    sizeLabel: 'Live Doc',
    updatedAt: 'Yesterday',
    summary: 'Action items from Monday morning standup, launch checklist, and design feedback.',
    content: `Monday Team Check-In\n• Finalize slides for Thursday's client call\n• Send updated invoice to accounting\n• Confirm catering for Friday team lunch`,
    importance: 1.1,
    workloadPriority: 'today',
    primaryUrl: 'https://docs.google.com/document/u/0/',
  },
  {
    id: 'work-sheets-budget',
    title: 'Q4 Expense Tracker',
    categoryId: 'work',
    appSymbol: '$',
    appName: 'Google Sheets',
    locationPath: 'sheets.google.com · Finance Folder',
    storageDrive: 'Google Drive',
    fileKind: 'sheet',
    sizeLabel: 'Live Sheet',
    updatedAt: '2 days ago',
    summary: 'Monthly breakdown of software subscriptions, travel reimbursements, and team budget.',
    content: `Q4 Expense Tracker\n• Cloud Subscriptions: $140/mo\n• Client Travel & Meals: $480\n• Remaining Quarterly Balance: $3,820`,
    importance: 1.05,
    workloadPriority: 'today',
    primaryUrl: 'https://docs.google.com/spreadsheets/u/0/',
  },
  {
    id: 'work-calendar-schedule',
    title: 'Launch Calendar',
    categoryId: 'work',
    appSymbol: 'C',
    appName: 'Calendar',
    locationPath: 'calendar.google.com · Work Events',
    storageDrive: 'Google Calendar',
    fileKind: 'note',
    sizeLabel: 'Schedule',
    updatedAt: 'This week',
    summary: 'Key dates for the product review, marketing shoot, and team celebration.',
    content: `Upcoming Work Milestones:\n• Thu 2:00 PM — Design Walkthrough\n• Next Tue 11:00 AM — Final Launch Review`,
    importance: 0.95,
    workloadPriority: 'caught-up',
    primaryUrl: 'https://calendar.google.com/calendar/u/0/r',
  },

  // TAX DOCS (Amethyst Violet)
  {
    id: 'tax-irs-account',
    title: '2025 Tax Return & IRS Portal',
    categoryId: 'tax-docs',
    appSymbol: 'T',
    appName: 'IRS Online',
    locationPath: 'irs.gov · Online Account & Transcripts',
    storageDrive: 'Local & Portal',
    fileKind: 'document',
    sizeLabel: '4.2 MB PDF',
    updatedAt: 'Oct 2026',
    summary: 'Direct link to IRS account plus quick reference to your local Form 1040 filing summary.',
    content: `2025 Federal & State Tax Return\nStatus: E-Filed & Accepted\nIncludes: Form 1040, Schedule C receipts, and CPA summary letter.`,
    importance: 1.25,
    workloadPriority: 'today',
    primaryUrl: 'https://www.irs.gov/payments/your-online-account',
    proofUrl: 'https://mail.google.com/mail/u/0/#search/IRS+e-file+accepted',
    proofLabel: 'E-File Receipt',
    isLocalBookmark: true,
  },
  {
    id: 'tax-drive-w2',
    title: 'W-2s & CPA Shared Folder',
    categoryId: 'tax-docs',
    appSymbol: 'D',
    appName: 'Google Drive',
    locationPath: 'drive.google.com · Taxes 2025',
    storageDrive: 'Google Drive',
    fileKind: 'folder',
    sizeLabel: '6 PDFs',
    updatedAt: 'Sep 2026',
    summary: 'W-2 statements, 1099-INT bank forms, and accountant upload folder.',
    content: `W-2 & 1099 Vault\nDirect jump into Google Drive without storing credentials in Reactive Mind.`,
    importance: 1.1,
    workloadPriority: 'caught-up',
    primaryUrl: 'https://drive.google.com/drive/search?q=tax',
  },
  {
    id: 'tax-receipts-search',
    title: 'Deductible Receipts Archive',
    categoryId: 'tax-docs',
    appSymbol: 'R',
    appName: 'Receipts',
    locationPath: 'Gmail · Search "tax receipt"',
    storageDrive: 'Gmail Search',
    fileKind: 'email',
    sizeLabel: '14 Receipts',
    updatedAt: 'Aug 2026',
    summary: 'One-tap filtered Gmail search showing charitable donations and home office receipts.',
    content: `Deductible Receipts\nTap "Go to Source" to launch the pre-filtered Gmail search query.`,
    importance: 0.95,
    workloadPriority: 'caught-up',
    primaryUrl: 'https://mail.google.com/mail/u/0/#search/receipt+OR+invoice',
  },

  // PERSONAL (Fresh Mint Emerald)
  {
    id: 'personal-ebay-watchlist',
    title: 'eBay Vintage Watchlist',
    categoryId: 'personal',
    appSymbol: 'E',
    appName: 'eBay',
    locationPath: 'ebay.com · Saved Watchlist',
    storageDrive: 'Live Web Link',
    fileKind: 'note',
    sizeLabel: 'Web Link',
    updatedAt: 'Today',
    summary: 'Tracked auctions and vintage camera lenses on your watchlist.',
    content: `eBay Watchlist\nTap "Go to Source" to jump right to your active eBay watchlist.`,
    importance: 1.15,
    workloadPriority: 'today',
    primaryUrl: 'https://www.ebay.com/mye/myebay/watchlist',
    isLocalBookmark: true,
  },
  {
    id: 'personal-youtube-spanish',
    title: 'Spanish & Cooking Playlist',
    categoryId: 'personal',
    appSymbol: 'Y',
    appName: 'YouTube',
    locationPath: 'youtube.com · Saved Learning',
    storageDrive: 'Live Web Link',
    fileKind: 'video',
    sizeLabel: 'Playlist',
    updatedAt: 'Yesterday',
    summary: '15-minute travel Spanish phrases and Sunday sourdough baking tutorials.',
    content: `Everyday Learning Playlist\nOpens YouTube Library directly with one tap.`,
    importance: 1.05,
    workloadPriority: 'caught-up',
    primaryUrl: 'https://www.youtube.com/feed/playlists',
    isLocalBookmark: true,
  },
  {
    id: 'personal-photos-album',
    title: 'Family Summer Album',
    categoryId: 'personal',
    appSymbol: 'P',
    appName: 'Google Photos',
    locationPath: 'photos.google.com · Favorites',
    storageDrive: 'Cloud Photos',
    fileKind: 'photo',
    sizeLabel: '68 Photos',
    updatedAt: '4 days ago',
    summary: 'Beach sunset portraits, family dinner, and favorite prints.',
    content: `Family Summer Memories\nTap "Go to Source" to open Google Photos Favorites.`,
    importance: 1.0,
    workloadPriority: 'caught-up',
    primaryUrl: 'https://photos.google.com/favorites',
  },
];
