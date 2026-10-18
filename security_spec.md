# Security Specification — Reactive Mind (Multi-Tenant Firestore Architecture)

## 1. Data Invariants
1. **Global Default Deny**: Any path not explicitly matched under `/workspaces/{workspaceId}` and its subcollections (`categories`, `nodes`, `edges`) is denied by default (`allow read, write: if false`).
2. **Strict Tenant Ownership (`ownerId == request.auth.uid`)**:
   - A `Workspace` document at `/workspaces/{workspaceId}` can only be read, created, updated, or deleted when `request.auth != null` and `ownerId == request.auth.uid`.
   - Subcollection documents (`categories/{categoryId}`, `nodes/{nodeId}`, `edges/{edgeId}`) require both:
     1. The incoming/existing document's `ownerId == request.auth.uid` and `workspaceId == workspaceId`.
     2. Master Gate relational verification: `get(/databases/$(database)/documents/workspaces/$(workspaceId)).data.ownerId == request.auth.uid` on single-document reads/writes, and `resource.data.ownerId == request.auth.uid` on `list` queries (avoiding O(N) `get()` calls inside `allow list`).
3. **Immutable Identity & Creation Metadata**:
   - `ownerId`, `workspaceId`, and `createdAt` can never be mutated during an `update` operation.
4. **Temporal Integrity**:
   - `createdAt == request.time` on `create`.
   - `updatedAt == request.time` on `create` and `update`.
5. **Path & Payload Volumetric Guards**:
   - Every document ID variable (`workspaceId`, `categoryId`, `nodeId`, `edgeId`) is validated with `isValidId(id)` (`size() >= 1 && size() <= 128 && matches('^[a-zA-Z0-9_\\-]+$')`).
   - Every string field enforces strict `.size()` bounds matching `firebase-blueprint.json`.
   - Every `create` enforces `hasAll` + `hasOnly` key allowlists, and every `update` wraps the operation in `isValid[Entity](incoming())` + `incoming().diff(existing()).affectedKeys().hasOnly(...)`.

---

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Workspace Read/Write**: `auth = null` attempting to read or create `/workspaces/ws-1`.
2. **Cross-Tenant Workspace Spoofing (`ownerId` Mismatch)**: Authenticated user `uid = "user-A"` attempting to create `/workspaces/ws-1` with `ownerId: "user-B"`.
3. **Shadow Field Injection on Workspace Create**: Authenticated user `uid = "user-A"` sending an undeclared field `isAdmin: true` to `/workspaces/ws-1`.
4. **Immutable `ownerId` Hijack on Workspace Update**: Owner `uid = "user-A"` attempting to update `ownerId` to `"user-B"` on `/workspaces/ws-1`.
5. **Client-Spoofed `createdAt` Timestamp**: Authenticated user sending a past/future timestamp instead of `request.time` for `createdAt`.
6. **ID Poisoning Attack**: Attempting to create a node with a 500-character document ID or special path-traversal characters.
7. **Orphaned Subcollection Write**: Authenticated user `uid = "user-A"` attempting to create `/workspaces/non-existent-ws/nodes/node-1` where parent workspace does not exist or belongs to `"user-B"`.
8. **Cross-Tenant Subcollection `list` Scraping**: Authenticated user `uid = "user-B"` attempting to list `/workspaces/ws-A/nodes` where `resource.data.ownerId == "user-A"`.
9. **Denial-of-Wallet Oversized Content**: Authenticated owner sending a 50,000-character `content` string to `/workspaces/ws-1/nodes/node-1` (exceeding the 5,000-char blueprint limit).
10. **Invalid Enum State Injection**: Authenticated owner setting `formation: "hacked-mode"` on `/workspaces/ws-1` or `workloadPriority: "infinite"` on a node.
11. **Immutable `createdAt` Mutation on Node Update**: Authenticated owner attempting to overwrite `createdAt` during an update to `/workspaces/ws-1/nodes/node-1`.
12. **Workspace ID Mismatch in Subcollection Document**: Authenticated owner creating `/workspaces/ws-1/categories/cat-1` with payload `workspaceId: "ws-2"`.
