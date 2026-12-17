# Rift Runner 3D Cloud Sync Security Specification

## 1. Data Invariants
1. A `UserProfile` document at `/users/{userId}` can only be read or written by the authenticated, email-verified user whose `request.auth.uid == userId` and `data.uid == request.auth.uid`.
2. Listing `/users` is strictly forbidden to prevent PII (`email`) scraping.
3. A `CloudGameSave` document at `/users/{userId}/cloudSaves/{saveId}` cannot exist without a valid parent `/users/{userId}` profile owned by `request.auth.uid` (Master Gate).
4. `createdAt` and `updatedAt` timestamps must match server `request.time`; `createdAt` and `ownerId`/`uid` are immutable after creation.
5. Every string field enforces strict `.size()` bounds, every array enforces `.size()` bounds and first-element type validation, and all IDs match `^[a-zA-Z0-9_\-]+$`.
6. Every update uses `affectedKeys().hasOnly(...)` combined with full `isValid...()` validation to eliminate Shadow Updates and Value Poisoning.

## 2. The "Dirty Dozen" Adversarial Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated read/write**: `auth = null` reading `/users/alice/cloudSaves/primary`.
2. **Cross-user read (PII leak)**: `auth.uid = 'bob'` reading `/users/alice`.
3. **Cross-user write (Identity spoofing)**: `auth.uid = 'bob'` writing `/users/alice/cloudSaves/primary` with `ownerId: 'alice'`.
4. **Unverified email write**: `auth.uid = 'alice'`, `email_verified = false` creating `/users/alice`.
5. **UID mismatch**: `auth.uid = 'alice'` writing `/users/alice/cloudSaves/primary` with `ownerId: 'bob'`.
6. **Orphaned cloud save**: Creating `/users/alice/cloudSaves/primary` before `/users/alice` exists.
7. **Shadow ghost field**: Creating `/users/alice` with extra field `isAdmin: true`.
8. **Shadow update field**: Updating `/users/alice/cloudSaves/primary` with extra field `vipBypass: true`.
9. **Immutable field mutation**: Updating `createdAt` or `ownerId` on `/users/alice/cloudSaves/primary`.
10. **Client-forged timestamp**: Creating `/users/alice/cloudSaves/primary` with `updatedAt: Timestamp.fromMillis(0)` instead of `serverTimestamp()`.
11. **Oversized resource poisoning**: Writing a 2,000-character `deviceName` or `selectedHeroId`, or negative `coins: -999`.
12. **Blanket list query**: Calling `getDocs(collection(db, 'users'))` as signed-in user `'bob'`.
