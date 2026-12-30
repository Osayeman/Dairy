# Security Specification — DoodleMemories

## 1. Data Invariants
1. **Default-Deny Baseline**: Every unspecified collection/path is denied read and write access.
2. **Admin-Only Mutations**: Only verified admins (`request.auth.token.email_verified == true` and either matching bootstrapped owner email `kingbarry334@gmail.com` or existing in `/admins/{uid}`) may create, update, or delete diaries, memories, or admin records.
3. **Public Published Reading**: Published diaries and their 12 published memory stops are readable by visitors without exposing PII (no emails, phone numbers, or user profiles exist in `/diaries` or `/diaries/{diaryId}/memories`).
4. **Master Gate**: Writes to `/diaries/{diaryId}/memories/{memoryId}` require `diaryId` to pass `isValidId()` and the parent `/diaries/{diaryId}` document to exist (checked via `exists()` on `create`/`update`, `get()` check on `allow read` avoided for cost optimization on list queries).
5. **Safe Media URLs**: `mediaSrc` only accepts empty string `""`, `https://` URLs, or built-in `/src/assets/images/` paths — blocking `javascript:` URLs and oversized `data:` base64 blobs.
6. **Strict Keys & Types**: All creates enforce `hasAll` + `hasOnly`, all updates enforce `affectedKeys().hasOnly(...)` and call the standalone validation blueprint helper.
7. **Temporal & Identity Integrity**: `updatedBy` must equal `request.auth.uid`; `updatedAt` / `createdAt` must equal `request.time`.

## 2. The "Dirty Dozen" Attack Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Write**: Anonymous client attempts to update `/diaries/main/memories/memory-01`.
2. **Unverified Admin Email Spoof**: Signed-in user with `email: "kingbarry334@gmail.com"` and `email_verified: false` writes to `/diaries/main`.
3. **Non-Admin Authenticated Write**: Random verified user writes to `/diaries/main/memories/memory-03`.
4. **Self-Assigned Admin**: Non-admin creates `/admins/{ownUid}` to escalate privileges.
5. **Shadow Ghost Field**: Admin includes `extraAdminFlag: true` when updating a memory stop.
6. **XSS Media URL**: Admin writes `mediaSrc: "javascript:alert(1)"` to a memory.
7. **Base64 Blob Bomb**: Admin attempts to store a 200KB `data:image/png;base64,...` string in `mediaSrc`.
8. **Invalid Doodle Enum**: Admin submits `doodleTheme: "chaos"` (outside allowed 6 themes).
9. **Slot Out-of-Bounds**: Admin sets `slotNumber: 99` (outside 1..12).
10. **Forged Timestamp**: Admin passes a client timestamp `updatedAt: new Date("2020-01-01")` instead of `serverTimestamp()`.
11. **Forged Identity**: Admin passes `updatedBy: "some-other-uid"` instead of their own `request.auth.uid`.
12. **ID Poisoning**: Client reads/writes `/diaries/main/memories/` with a 150-character or punctuation-filled document ID.
