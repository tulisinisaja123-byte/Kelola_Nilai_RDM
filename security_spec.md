# Security Specification — Daftar Nilai Sumatif & Kalibrasi Skor RDM

## 1. Data Invariants
1. Setiap dokumen `/users/{userId}` hanya boleh dibaca dan ditulis oleh pemilik terverifikasi (`request.auth.uid == userId && request.auth.token.email_verified == true`). Tidak ada akses `list` global pada `/users`.
2. Setiap dokumen `/users/{userId}/workbooks/{workbookId}` terikat ke dokumen induk `/users/{userId}` melalui Master Gate (`exists(/databases/.../users/$(userId)) && get(...).data.uid == request.auth.uid`), dan wajib memiliki `ownerId == request.auth.uid` yang bersifat immutable.
3. Seluruh field wajib diperiksa dengan `hasAll(...)` dan `hasOnly(...)` pada `create`, serta `affectedKeys().hasOnly(...)` dan validasi helper `isValidUserProfile` / `isValidGradebookWorkbook` pada `update`.
4. `createdAt` harus bernilai `request.time` saat `create` dan tetap immutable saat `update`; `updatedAt` harus bernilai `request.time` pada `create` dan `update`.
5. Batas ukuran ditetapkan pada seluruh ID (`<= 128`, regex `^[a-zA-Z0-9_\\-]+$`), string (`schoolName <= 160`, dll.), serta array & map (`classes.size() <= 60`, `subjects.size() <= 40`, `classStudents.size() <= 60`, `colWidths.size() <= 50`).

## 2. The "Dirty Dozen" Payloads (All Must Return PERMISSION_DENIED)
1. Unauthenticated read/write on `/users/u1/workbooks/default` (`request.auth == null`).
2. Unverified email write (`request.auth.token.email_verified == false`).
3. Cross-user read (`auth.uid == 'u2'` reading `/users/u1` or `/users/u1/workbooks/default`).
4. Cross-user write (`auth.uid == 'u2'` writing `/users/u1/workbooks/default` even with `ownerId: 'u2'`).
5. Identity spoofing (`auth.uid == 'u1'` creating workbook with `ownerId: 'u2'`).
6. Shadow/Ghost field injection (`create` or `update` with extra field `isAdmin: true` or `role: 'superadmin'`).
7. ID poisoning (`workbookId` containing invalid characters or > 128 chars).
8. Client timestamp forgery (`createdAt` or `updatedAt` forged to past client timestamp instead of `request.time`).
9. Mutable ownership/createdAt tampering (`update` attempting to modify `ownerId` or `createdAt`).
10. Orphaned workbook creation (`/users/u1/workbooks/default` created when `/users/u1` parent profile does not exist).
11. Unbounded list / resource exhaustion (`classes.size() > 60` or `subjects.size() > 40` or oversized `schoolName > 160`).
12. Blanket user scraping (`list` query on `/users` collection).
