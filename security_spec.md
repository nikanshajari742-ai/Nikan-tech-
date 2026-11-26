# NIKAN TECH Firestore Security Specification

## 1. Data Invariants
1. **Strict Ownership & PII Isolation**: Only the authenticated, email-verified user (`request.auth.uid == userId && request.auth.token.email_verified == true`) can read, create, update, or delete their own `/users/{userId}` profile and `/users/{userId}/bookmarks/{bookmarkId}` documents.
2. **Immutable Ownership & Identifiers**: `uid` on `/users/{userId}`, and `id` + `userId` on `/users/{userId}/bookmarks/{bookmarkId}`, cannot be altered after creation.
3. **Strict Schema & Size Bounds**: Every document enforces exact `hasAll` + `hasOnly` key allowlists, enum checks (`themePreference`, `category`), ID regex (`^[a-zA-Z0-9_\-]+$`, max 128 chars), and explicit string length limits.
4. **Server Timestamp Integrity**: `createdAt`, `updatedAt`, and `savedAt` must equal `request.time` on writes.

## 2. The "Dirty Dozen" Attack Payloads
1. Unauthenticated write to `/users/user123` -> `PERMISSION_DENIED`
2. Unverified email (`email_verified: false`) creating `/users/user123` -> `PERMISSION_DENIED`
3. Cross-user read of `/users/otherUser/bookmarks/bm1` -> `PERMISSION_DENIED`
4. Identity spoofing (`userId: "victim"` inside `/users/attacker/bookmarks/bm1`) -> `PERMISSION_DENIED`
5. Shadow field injection (`isAdmin: true` in `/users/user123`) -> `PERMISSION_DENIED`
6. Oversized ID poisoning (200-char `bookmarkId`) -> `PERMISSION_DENIED`
7. Invalid category enum (`category: "crypto-scam"`) -> `PERMISSION_DENIED`
8. Client-forged timestamp (`savedAt: "1999-01-01"`) -> `PERMISSION_DENIED`
9. Oversized summary DoW payload (50,000 chars in `summary`) -> `PERMISSION_DENIED`
10. Immutable field mutation (`userId` changed on bookmark update) -> `PERMISSION_DENIED`
11. Unauthenticated or cross-user `list` query on `/users/otherUser/bookmarks` -> `PERMISSION_DENIED`
12. Unknown collection write (`/admin_settings/global`) -> `PERMISSION_DENIED`
