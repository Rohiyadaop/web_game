# College Battle Championship — Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Default-Deny Gate**: Every path not explicitly matched is denied read and write.
2. **Identity Integrity**: Writes to `/players/{userId}`, `/users/{userId}/private/info`, `/colleges/{collegeId}/members/{userId}`, and `/matches/{matchId}` require a verified authenticated account (`request.auth != null && request.auth.token.email_verified == true`) whose `uid` matches the payload owner/player field.
3. **PII Isolation**: Email addresses live strictly inside `/users/{userId}/private/info` readable only by `isOwner(userId)`. Public leaderboard (`/colleges`), member stats (`/colleges/{collegeId}/members`), public player cards (`/players`), and match history (`/matches`) contain zero emails or phone numbers.
4. **No Duplicate Scoring**: Every completed match uses a unique immutable `/matches/{matchId}` (`allow update, delete: if false;`) and enforces exact round-point correspondence:
   - `qualifier` win = `10` (loss = `0`)
   - `pre_quarter` win = `15` (loss = `0`)
   - `quarter` win = `20` (loss = `0`)
   - `semi` win = `30` (loss = `0`)
   - `grand_final` win = `50` (loss = `0`)
5. **Bounded Score Transitions**: `/colleges/{collegeId}` updates can only increment `totalPoints` by `0..50`, `totalMatches` by `0..1`, `totalWins` by `0..1`, `totalLosses` by `0..1`, and `playerCount` by `0..1`. No client can wipe or arbitrarily inflate scores.
6. **Temporal Integrity & Path Hardening**: Every single-document operation enforces `isValidId()` (`^[a-zA-Z0-9_\-]+$`, `<= 128`), and timestamps enforce `== request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Shadow Field Injection** on `/matches/{id}`: adding `isAdmin: true` → DENIED by `hasOnly(...)`.
2. **Point Inflation** on `/matches/{id}`: `roundKey: "qualifier"`, `won: true`, `pointsAwarded: 500` → DENIED by `isExpectedPoints()`.
3. **Loss With Points** on `/matches/{id}`: `won: false`, `pointsAwarded: 10` → DENIED by `isExpectedPoints()`.
4. **Duplicate Match Overwrite** on `/matches/{id}`: `update` existing match doc → DENIED (`allow update, delete: if false`).
5. **Impersonated Player** on `/matches/{id}`: `playerUid: "otherUser"` → DENIED (`playerUid == request.auth.uid`).
6. **Spoofed Unverified Email** on `/players/{uid}`: `email_verified: false` → DENIED by `isVerified()`.
7. **PII Read Leak** on `/users/{otherUid}/private/info`: `get` by another signed-in user → DENIED (`isOwner(userId)`).
8. **ID Poisoning** on `/colleges/{longJunkId}`: 200-char or special-char ID → DENIED by `isValidId()`.
9. **Score Wipe** on `/colleges/iit_bombay`: `totalPoints: 0` when existing is `120` → DENIED (`incoming().totalPoints >= existing().totalPoints`).
10. **Massive Score Jump** on `/colleges/iit_bombay`: `totalPoints` jumped by `+500` in one update → DENIED (`diff <= 50`).
11. **Backdated Timestamp** on `/matches/{id}`: `createdAt: "2020-01-01"` → DENIED (`createdAt == request.time`).
12. **Orphan Match Without College Doc** on `/matches/{id}`: creating match without college doc existing after write → DENIED (`existsAfter(/databases/$(database)/documents/colleges/$(incoming().collegeId))`).
