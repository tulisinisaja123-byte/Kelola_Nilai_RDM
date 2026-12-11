# Security Specification — Daftar Nilai Sumatif & Kalibrasi Skor RDM

## 1. Data Invariants
1. Setiap dokumen `/users/{userId}` hanya boleh dibaca dan ditulis oleh pemilik terverifikasi (`request.auth.uid == userId && request.auth.token.email_verified == true`), atau dibaca oleh Admin (`isAdmin()`). Tidak ada akses `list` global pada `/users`.
2. Setiap dokumen `/users/{userId}/workbooks/{workbookId}` terikat ke dokumen induk `/users/{userId}` melalui Master Gate (`exists(/databases/.../users/$(userId)) && get(...).data.uid == request.auth.uid`), dan wajib memiliki `ownerId == request.auth.uid` yang bersifat immutable. Nilai siswa bersifat privat dan hanya bisa diakses oleh pemiliknya (`isOwner(userId)`).
3. Koleksi `/admins/{adminUid}` hanya dapat di-list dan ditulis oleh Admin (`isAdmin()`), sementara pengguna terautentikasi dapat mengecek dokumen admin miliknya sendiri (`get` jika `isOwner(adminUid) || isAdmin()`). Admin utama (`tulisinisaja123@gmail.com` dengan `email_verified == true`) menjadi bootstrap admin.
4. Koleksi `/teacherUsages/{usageId}` menyimpan ringkasan aktivitas penggunaan aplikasi per guru (`usageId == request.auth.uid`). Karena mengandung `email` (PII), akses `get` dibatasi hanya untuk pemilik (`isOwner(usageId)`) atau `isAdmin()`, dan akses `list` semua guru hanya diperbolehkan untuk `isAdmin()` (non-admin hanya bisa `list` miliknya sendiri via `resource.data.uid == request.auth.uid`).
5. Seluruh field wajib diperiksa dengan `hasAll(...)` dan `hasOnly(...)` pada `create`, serta `affectedKeys().hasOnly(...)` dan validasi helper pada `update`.
6. `createdAt` harus bernilai `request.time` saat `create` dan tetap immutable saat `update`; `updatedAt` / `lastActiveAt` harus bernilai `request.time` pada `create` dan `update`.
7. Batas ukuran ditetapkan pada seluruh ID (`<= 128`, regex `^[a-zA-Z0-9_\\-]+$`), string (`schoolName <= 160`, `teacherNames <= 240`, `appHost <= 120`, dll.), integer bounds (`subjectCount`, `classCount`, `studentCount`, `archiveCount`), serta array & map (`classes.size() <= 60`, `subjects.size() <= 40`, `classStudents.size() <= 60`, `colWidths.size() <= 50`, `semesterArchives.size() <= 20`).

## 2. The "Dirty Dozen" Payloads (All Must Return PERMISSION_DENIED)
1. Unauthenticated read/write on `/users/u1/workbooks/default` or `/teacherUsages/u1` (`request.auth == null`).
2. Unverified email write (`request.auth.token.email_verified == false`), including admin email spoofing without `email_verified == true`.
3. Cross-user read on private gradebook (`/users/u1/workbooks/default` read by `u2` or even non-owner).
4. Cross-user write on `/users/u1/workbooks/default` or `/teacherUsages/u1` by `u2`.
5. Identity spoofing (`auth.uid == 'u1'` creating `/teacherUsages/u1` with `uid: 'u2'` or workbook with `ownerId: 'u2'`).
6. Shadow/Ghost field injection (`create` or `update` with extra field `isAdmin: true` or `role: 'superadmin'`).
7. ID poisoning (`workbookId` or `usageId` containing invalid characters or > 128 chars).
8. Client timestamp forgery (`createdAt`, `updatedAt`, or `lastActiveAt` forged to client timestamp instead of `request.time`).
9. Mutable ownership/createdAt tampering (`update` attempting to modify `ownerId`, `uid`, or `createdAt`).
10. Self-assigned admin privilege escalation (non-admin creating `/admins/{uid}`).
11. Unbounded list / resource exhaustion (`classes.size() > 60`, `subjects.size() > 40`, `studentCount > 5000`, or oversized `schoolName > 160`).
12. Blanket user/PII scraping (`list` query on `/users` or `/teacherUsages` by a non-admin user).
