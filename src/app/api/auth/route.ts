/**
 * API Route: /api/auth
 *
 * Authentication endpoints for the eMS (Ekbang Management System).
 *
 * Actions:
 *   POST /api/auth?action=register  - Register a new pegawai account
 *   POST /api/auth?action=login     - Login with email & password
 *   GET  /api/auth?email=xxx        - Check if an email is already registered
 *
 * PRODUCTION NOTE: Passwords are stored as plain text for demo purposes only.
 * In production, ALWAYS use a hashing library like bcrypt or argon2:
 *   import bcrypt from 'bcryptjs';
 *   const hashed = await bcrypt.hash(password, 12);
 *   // Compare: await bcrypt.compare(password, hashed)
 *
 * PRODUCTION NOTE: Rate limiting middleware should be added to prevent
 * brute-force attacks on the login endpoint.
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { isValidEmail, isValidTelepon, sanitizeString, isValidLength } from '@/lib/validation';

// ---------------------------------------------------------------------------
// GET /api/auth?email=xxx — Check if email exists (for registration validation)
// ---------------------------------------------------------------------------
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const email = sanitizeString(searchParams.get('email') || '');

    if (!email) {
      return NextResponse.json(
        { error: 'Parameter email wajib diisi' },
        { status: 400 }
      );
    }

    if (!isValidEmail(email)) {
      return NextResponse.json(
        { error: 'Format email tidak valid' },
        { status: 400 }
      );
    }

    const existing = await db.pegawai.findUnique({ where: { email } });

    return NextResponse.json({
      exists: !!existing,
      email,
    });
  } catch (error) {
    console.error('Error checking email:', error);
    return NextResponse.json(
      { error: 'Gagal memeriksa email' },
      { status: 500 }
    );
  }
}

// ---------------------------------------------------------------------------
// POST /api/auth?action=register | action=login
// ---------------------------------------------------------------------------
export async function POST(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action');

    if (action === 'register') {
      return handleRegister(request);
    }

    if (action === 'login') {
      return handleLogin(request);
    }

    return NextResponse.json(
      { error: 'Action tidak valid. Gunakan action=register atau action=login' },
      { status: 400 }
    );
  } catch (error) {
    console.error('Error in auth POST:', error);
    return NextResponse.json(
      { error: 'Terjadi kesalahan pada server' },
      { status: 500 }
    );
  }
}

// ---------------------------------------------------------------------------
// Register handler
// ---------------------------------------------------------------------------
async function handleRegister(request: NextRequest): Promise<NextResponse> {
  const body = await request.json();
  const { nama, email, password, telepon, jabatan, groupKerja } = body;

  // --- Required field checks ---
  if (!nama || !email || !password || !telepon) {
    return NextResponse.json(
      { error: 'Nama, email, password, dan telepon wajib diisi' },
      { status: 400 }
    );
  }

  // --- Type checks ---
  if (
    typeof nama !== 'string' ||
    typeof email !== 'string' ||
    typeof password !== 'string' ||
    typeof telepon !== 'string'
  ) {
    return NextResponse.json(
      { error: 'Nama, email, password, dan telepon harus berupa teks' },
      { status: 400 }
    );
  }

  // --- Sanitize inputs ---
  const sanitizedNama = sanitizeString(nama);
  const sanitizedEmail = sanitizeString(email);
  const sanitizedTelepon = sanitizeString(telepon);

  // --- Validate name length ---
  if (!isValidLength(sanitizedNama, 2, 100)) {
    return NextResponse.json(
      { error: 'Nama harus antara 2-100 karakter' },
      { status: 400 }
    );
  }

  // --- Validate email format ---
  if (!isValidEmail(sanitizedEmail)) {
    return NextResponse.json(
      { error: 'Format email tidak valid' },
      { status: 400 }
    );
  }

  // --- Validate password length ---
  if (!isValidLength(password, 6, 100)) {
    return NextResponse.json(
      { error: 'Password harus minimal 6 karakter' },
      { status: 400 }
    );
  }

  // --- Validate phone format ---
  if (!isValidTelepon(sanitizedTelepon)) {
    return NextResponse.json(
      { error: 'Format telepon tidak valid (gunakan 8-15 digit, prefiks +62/62/0)' },
      { status: 400 }
    );
  }

  // --- Check email uniqueness ---
  const existing = await db.pegawai.findUnique({ where: { email: sanitizedEmail } });
  if (existing) {
    return NextResponse.json(
      { error: 'Email sudah terdaftar' },
      { status: 409 }
    );
  }

  // --- Optional fields with defaults ---
  const finalJabatan = jabatan ? sanitizeString(jabatan) : 'PPSU/PJLP';
  const finalGroupKerja = groupKerja ? sanitizeString(groupKerja) : 'Reguler 1';

  // --- Role is ALWAYS "pegawai" for self-registration ---
  // Admin and pimpinan accounts must be created through the admin panel.
  const role = 'pegawai';

  /*
   * PRODUCTION NOTE:
   * Passwords are stored as plain text here for demo simplicity only.
   * In a real production application, you MUST hash passwords using
   * a library like bcrypt or argon2 before storing them:
   *
   *   import bcrypt from 'bcryptjs';
   *   const hashedPassword = await bcrypt.hash(password, 12);
   *
   * And compare using:
   *   await bcrypt.compare(inputPassword, hashedPassword)
   */
  const pegawai = await db.pegawai.create({
    data: {
      nama: sanitizedNama,
      email: sanitizedEmail,
      password, // plain text — see PRODUCTION NOTE above
      telepon: sanitizedTelepon,
      jabatan: finalJabatan,
      groupKerja: finalGroupKerja,
      role,
    },
  });

  // Return the pegawai object without the password field
  const { password: _, ...pegawaiWithoutPassword } = pegawai;

  return NextResponse.json(
    {
      data: pegawaiWithoutPassword,
      message: 'Registrasi berhasil',
    },
    { status: 201 }
  );
}

// ---------------------------------------------------------------------------
// Login handler
// ---------------------------------------------------------------------------
async function handleLogin(request: NextRequest): Promise<NextResponse> {
  const body = await request.json();
  const { email, password } = body;

  // --- Required field checks ---
  if (!email || !password) {
    return NextResponse.json(
      { error: 'Email dan password wajib diisi' },
      { status: 400 }
    );
  }

  // --- Type checks ---
  if (typeof email !== 'string' || typeof password !== 'string') {
    return NextResponse.json(
      { error: 'Email dan password harus berupa teks' },
      { status: 400 }
    );
  }

  const sanitizedEmail = sanitizeString(email);

  // --- Validate email format ---
  if (!isValidEmail(sanitizedEmail)) {
    return NextResponse.json(
      { error: 'Format email tidak valid' },
      { status: 400 }
    );
  }

  // --- Find pegawai by email ---
  const pegawai = await db.pegawai.findUnique({ where: { email: sanitizedEmail } });
  if (!pegawai) {
    return NextResponse.json(
      { error: 'Email atau password salah' },
      { status: 401 }
    );
  }

  // --- Compare password ---
  // PRODUCTION NOTE: Use bcrypt.compare(password, pegawai.password) instead
  if (password !== pegawai.password) {
    return NextResponse.json(
      { error: 'Email atau password salah' },
      { status: 401 }
    );
  }

  // Return pegawai object with role, excluding password
  const { password: _, ...pegawaiWithoutPassword } = pegawai;

  return NextResponse.json({
    data: {
      ...pegawaiWithoutPassword,
      role: pegawai.role, // explicitly include role (pegawai, admin, pimpinan)
    },
    message: 'Login berhasil',
  });
}
