---
Task ID: 1
Agent: Main Agent
Task: Session 6 - Final features: Laporan Apel for all non-Admin, Rekap Apel admin, Password Reset

Work Log:
- Read and analyzed existing codebase (schema, employee-view, admin-view, leadership-view, all API routes)
- Updated Prisma schema to add `resetToken` (String) and `resetTokenExpiry` (DateTime?) fields to Pegawai model
- Ran `bun run db:push` to update the database
- Updated `/api/apel` route to allow all non-Admin pegawai (not just specific APEL_GROUPS) to submit apel reports
  - Added new jenis "Laporan" for apel submitted from the laporan kerja dialog
  - Kept APEL_GROUPS restriction for absensi-based apel (Masuk/Pulang jenis)
  - Admin jabatan cannot submit any apel reports
- Created `/api/reset-password` API route with two-step flow:
  - Step 1: POST action=request - Generates crypto token, stores in DB, returns token (demo mode)
  - Step 2: POST action=confirm - Validates token, updates password, clears token
  - GET endpoint to verify token validity
- Updated `employee-view.tsx` CreateLaporanDialog:
  - Added "Kirim Laporan Apel" checkbox with Bell icon next to "Kirim Foto Laporan"
  - Only shows for non-Admin pegawai (jabatan !== 'Admin')
  - When checked, reveals sub-form with Status Kehadiran (Hadir/Tidak Hadir) and Keterangan
  - Apel is submitted alongside laporan kerja when both are filled
- Updated `admin-view.tsx` ApelRecapTab:
  - Expanded Group filter to show all 6 groups (Reguler 1-3, Admin CS & Driver, Jalur, PK)
  - Added "Laporan" option in Jenis filter (in addition to Masuk and Pulang)
  - Updated badge colors for Laporan jenis (blue style)
- Updated `app-shell.tsx` AuthScreen:
  - Added "Lupa Password?" link in login form
  - Created ResetPasswordDialog with two-step flow:
    - Step 1: Enter email to request reset token
    - Step 2: Enter token (pre-filled in demo) and new password
  - Handles unregistered email gracefully with info message
  - After successful reset, redirects to login with success toast
- Lint check passes clean
- Verified all APIs work correctly via curl testing

Stage Summary:
- Laporan Apel feature: All non-Admin pegawai can now submit apel reports from the "Buat Laporan" dialog
- Rekap Apel: Admin can see all groups (6 groups) and filter by all jenis (Masuk, Pulang, Laporan)
- Password Reset: Two-step reset flow with token generation and confirmation
- Database: Added resetToken and resetTokenExpiry fields to Pegawai model
- All features verified working via API testing
