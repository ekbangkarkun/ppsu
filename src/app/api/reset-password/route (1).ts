/**
 * API Route: /api/reset-password
 *
 * Password reset flow:
 * 1. POST /api/reset-password?action=request - Request a reset token (sent to email)
 * 2. POST /api/reset-password?action=confirm - Confirm reset with token and new password
 *
 * Since this is a demo application without real email service,
 * the reset token is returned in the response for testing.
 * In production, this would be sent via email.
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { isValidEmail, sanitizeString, isValidLength } from '@/lib/validation';
import crypto from 'crypto';

const TOKEN_EXPIRY_HOURS = 1;

// GET /api/reset-password?token=xxx - Verify if a reset token is valid
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get('token') || '';

    if (!token) {
      return NextResponse.json({ error: 'Token wajib diisi' }, { status: 400 });
    }

    const pegawai = await db.pegawai.findFirst({
      where: {
        resetToken: token,
        resetTokenExpiry: {
          gte: new Date(),
        },
      },
    });

    if (!pegawai) {
      return NextResponse.json(
        { error: 'Token tidak valid atau sudah kedaluwarsa' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      valid: true,
      email: pegawai.email,
      nama: pegawai.nama,
    });
  } catch (error) {
    console.error('Error verifying reset token:', error);
    return NextResponse.json({ error: 'Gagal memverifikasi token' }, { status: 500 });
  }
}

// POST /api/reset-password?action=request|confirm
export async function POST(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action');
    if (action === 'request') {
      return handleRequestReset(request);
    }

    if (action === 'confirm') {
      return handleConfirmReset(request);
    }

    return NextResponse.json(
      { error: 'Action tidak valid. Gunakan action=request atau action=confirm' },
      { status: 400 }
    );
  } catch (error) {
    console.error('Error in reset-password POST:', error);
    return NextResponse.json(
      { error: 'Terjadi kesalahan pada server' },
      { status: 500 }
    );
  }
}

// Step 1: Request password reset
async function handleRequestReset(request: NextRequest): Promise<NextResponse> {
  const body = await request.json();
  const { email } = body;

  if (!email) {
    return NextResponse.json(
      { error: 'Email wajib diisi' },
      { status: 400 }
    );
  }

  if (typeof email !== 'string' || !isValidEmail(email)) {
    return NextResponse.json(
      { error: 'Format email tidak valid' },
      { status: 400 }
    );
  }

  const sanitizedEmail = sanitizeString(email);

  // Find pegawai by email
  const pegawai = await db.pegawai.findUnique({
    where: { email: sanitizedEmail },
  });

  if (!pegawai) {
    // For security, don't reveal whether the email exists
    return NextResponse.json({
      message: 'Jika email terdaftar, instruksi reset password akan dikirim',
    });
  }

  // Generate reset token
  const resetToken = crypto.randomBytes(32).toString('hex');
  const resetTokenExpiry = new Date(Date.now() + TOKEN_EXPIRY_HOURS * 60 * 60 * 1000);

  // Save token to database
  await db.pegawai.update({
    where: { id: pegawai.id },
    data: {
      resetToken,
      resetTokenExpiry,
    },
  });

  // In production, send email with reset link
  // For demo purposes, return the token in the response
  return NextResponse.json({
    message: 'Token reset password berhasil dibuat',
    // In production, remove these fields - they're only for demo
    token: resetToken,
    email: sanitizedEmail,
  });
}

// Step 2: Confirm password reset
async function handleConfirmReset(request: NextRequest): Promise<NextResponse> {
  const body = await request.json();
  const { token, newPassword } = body;

  if (!token || !newPassword) {
    return NextResponse.json(
      { error: 'Token dan password baru wajib diisi' },
      { status: 400 }
    );
  }

  if (typeof token !== 'string' || typeof newPassword !== 'string') {
    return NextResponse.json(
      { error: 'Token dan password baru harus berupa teks' },
      { status: 400 }
    );
  }

  if (!isValidLength(newPassword, 6, 100)) {
    return NextResponse.json(
      { error: 'Password baru harus minimal 6 karakter' },
      { status: 400 }
    );
  }

  // Find pegawai with valid token
  const pegawai = await db.pegawai.findFirst({
    where: {
      resetToken: token,
      resetTokenExpiry: {
        gte: new Date(),
      },
    },
  });

  if (!pegawai) {
    return NextResponse.json(
      { error: 'Token tidak valid atau sudah kedaluwarsa' },
      { status: 400 }
    );
  }

  // Update password and clear reset token
  // PRODUCTION NOTE: Hash the password with bcrypt before storing
  await db.pegawai.update({
    where: { id: pegawai.id },
    data: {
      password: newPassword, // plain text - see PRODUCTION NOTE
      resetToken: '',
      resetTokenExpiry: null,
    },
  });

  return NextResponse.json({
    message: 'Password berhasil direset. Silakan login dengan password baru.',
  });
}
