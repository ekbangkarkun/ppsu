/**
 * API Route: /api/pegawai
 *
 * PRODUCTION NOTE: Rate limiting middleware should be added to this route
 * to prevent abuse. Consider using a rate limiter like `upstash/ratelimit`
 * or a custom middleware with in-memory sliding window (e.g., 100 req/min).
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import {
  isValidEmail,
  isValidTelepon,
  isValidCuid,
  sanitizeString,
  isValidLength,
  isOneOf,
} from '@/lib/validation';

const VALID_JABATAN = ['Kasi Ekbang', 'Admin', 'PPSU/PJLP'] as const;
const VALID_GROUPS = ['Reguler 1', 'Reguler 2', 'Reguler 3', 'Admin CS & Driver', 'Jalur', 'PK'] as const;

// GET /api/pegawai - List all pegawai with pagination
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get('page') || '1') || 1);
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '10') || 10));
    const search = sanitizeString(searchParams.get('search') || '');
    const jabatan = sanitizeString(searchParams.get('jabatan') || '');
    const groupKerja = sanitizeString(searchParams.get('groupKerja') || '');

    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};
    if (search) {
      where.OR = [
        { nama: { contains: search } },
        { email: { contains: search } },
        { telepon: { contains: search } },
      ];
    }
    if (jabatan) {
      where.jabatan = jabatan;
    }
    if (groupKerja) {
      where.groupKerja = groupKerja;
    }

    const [pegawai, total] = await Promise.all([
      db.pegawai.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          nama: true,
          email: true,
          telepon: true,
          profilPict: true,
          jabatan: true,
          groupKerja: true,
          role: true,
          sisaCuti: true,
          createdAt: true,
          updatedAt: true,
          _count: {
            select: {
              jadwalKerja: true,
              absensi: true,
              laporanKerja: true,
              cuti: true,
              tarunaPimpinan: true,
            },
          },
        },
      }),
      db.pegawai.count({ where }),
    ]);

    return NextResponse.json({
      data: pegawai,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Error fetching pegawai:', error);
    return NextResponse.json(
      { error: 'Gagal mengambil data pegawai' },
      { status: 500 }
    );
  }
}

// POST /api/pegawai - Create new pegawai
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { nama, email, telepon, profilPict, jabatan, groupKerja, sisaCuti } = body;

    // Required field checks
    if (!nama || !email || !telepon) {
      return NextResponse.json(
        { error: 'Nama, email, dan telepon wajib diisi' },
        { status: 400 }
      );
    }

    // Type checks
    if (typeof nama !== 'string' || typeof email !== 'string' || typeof telepon !== 'string') {
      return NextResponse.json(
        { error: 'Nama, email, dan telepon harus berupa teks' },
        { status: 400 }
      );
    }

    // Sanitize string inputs
    const sanitizedNama = sanitizeString(nama);
    const sanitizedEmail = sanitizeString(email);
    const sanitizedTelepon = sanitizeString(telepon);

    // Validate email format
    if (!isValidEmail(sanitizedEmail)) {
      return NextResponse.json(
        { error: 'Format email tidak valid' },
        { status: 400 }
      );
    }

    // Validate phone format
    if (!isValidTelepon(sanitizedTelepon)) {
      return NextResponse.json(
        { error: 'Format telepon tidak valid (gunakan 8-15 digit, prefiks +62/62/0)' },
        { status: 400 }
      );
    }

    // Validate name length
    if (!isValidLength(sanitizedNama, 2, 100)) {
      return NextResponse.json(
        { error: 'Nama harus antara 2-100 karakter' },
        { status: 400 }
      );
    }

    // Validate jabatan if provided
    const finalJabatan = jabatan || 'PPSU/PJLP';
    if (!isOneOf(finalJabatan, VALID_JABATAN)) {
      return NextResponse.json(
        { error: `Jabatan harus salah satu dari: ${VALID_JABATAN.join(', ')}` },
        { status: 400 }
      );
    }

    // Validate group if provided
    const finalGroup = groupKerja || 'Reguler 1';
    if (!isOneOf(finalGroup, VALID_GROUPS)) {
      return NextResponse.json(
        { error: `Group kerja harus salah satu dari: ${VALID_GROUPS.join(', ')}` },
        { status: 400 }
      );
    }

    // Validate sisaCuti if provided
    const finalSisaCuti = sisaCuti ?? 12;
    if (typeof finalSisaCuti !== 'number' || finalSisaCuti < 0 || finalSisaCuti > 365) {
      return NextResponse.json(
        { error: 'Sisa cuti harus berupa angka antara 0-365' },
        { status: 400 }
      );
    }

    // Check if email already exists
    const existing = await db.pegawai.findUnique({ where: { email: sanitizedEmail } });
    if (existing) {
      return NextResponse.json(
        { error: 'Email sudah terdaftar' },
        { status: 409 }
      );
    }

    const pegawai = await db.pegawai.create({
      data: {
        nama: sanitizedNama,
        email: sanitizedEmail,
        telepon: sanitizedTelepon,
        profilPict: typeof profilPict === 'string' ? sanitizeString(profilPict) : '',
        jabatan: finalJabatan,
        groupKerja: finalGroup,
        sisaCuti: finalSisaCuti,
      },
    });

    return NextResponse.json({ data: pegawai, message: 'Pegawai berhasil ditambahkan' }, { status: 201 });
  } catch (error) {
    console.error('Error creating pegawai:', error);
    return NextResponse.json(
      { error: 'Gagal menambahkan pegawai' },
      { status: 500 }
    );
  }
}

// PUT /api/pegawai - Update pegawai
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, nama, email, telepon, profilPict, jabatan, groupKerja, sisaCuti } = body;

    if (!id) {
      return NextResponse.json(
        { error: 'ID pegawai wajib diisi' },
        { status: 400 }
      );
    }

    if (!isValidCuid(id)) {
      return NextResponse.json(
        { error: 'ID pegawai tidak valid' },
        { status: 400 }
      );
    }

    const existing = await db.pegawai.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: 'Pegawai tidak ditemukan' },
        { status: 404 }
      );
    }

    // Validate email if being changed
    if (email !== undefined) {
      if (typeof email !== 'string') {
        return NextResponse.json({ error: 'Email harus berupa teks' }, { status: 400 });
      }
      const sanitizedEmail = sanitizeString(email);
      if (!isValidEmail(sanitizedEmail)) {
        return NextResponse.json({ error: 'Format email tidak valid' }, { status: 400 });
      }
      if (sanitizedEmail !== existing.email) {
        const emailExists = await db.pegawai.findUnique({ where: { email: sanitizedEmail } });
        if (emailExists) {
          return NextResponse.json(
            { error: 'Email sudah digunakan oleh pegawai lain' },
            { status: 409 }
          );
        }
      }
    }

    // Validate nama if provided
    if (nama !== undefined) {
      if (typeof nama !== 'string' || !isValidLength(sanitizeString(nama), 2, 100)) {
        return NextResponse.json({ error: 'Nama harus antara 2-100 karakter' }, { status: 400 });
      }
    }

    // Validate telepon if provided
    if (telepon !== undefined) {
      if (typeof telepon !== 'string' || !isValidTelepon(telepon)) {
        return NextResponse.json({ error: 'Format telepon tidak valid' }, { status: 400 });
      }
    }

    // Validate jabatan if provided
    if (jabatan !== undefined && !isOneOf(jabatan, VALID_JABATAN)) {
      return NextResponse.json({ error: `Jabatan harus salah satu dari: ${VALID_JABATAN.join(', ')}` }, { status: 400 });
    }

    // Validate groupKerja if provided
    if (groupKerja !== undefined && !isOneOf(groupKerja, VALID_GROUPS)) {
      return NextResponse.json({ error: `Group kerja harus salah satu dari: ${VALID_GROUPS.join(', ')}` }, { status: 400 });
    }

    // Validate sisaCuti if provided
    if (sisaCuti !== undefined) {
      if (typeof sisaCuti !== 'number' || sisaCuti < 0 || sisaCuti > 365) {
        return NextResponse.json({ error: 'Sisa cuti harus berupa angka antara 0-365' }, { status: 400 });
      }
    }

    const updateData: Record<string, unknown> = {};
    if (nama !== undefined) updateData.nama = sanitizeString(nama);
    if (email !== undefined) updateData.email = sanitizeString(email);
    if (telepon !== undefined) updateData.telepon = telepon;
    if (profilPict !== undefined) updateData.profilPict = typeof profilPict === 'string' ? sanitizeString(profilPict) : '';
    if (jabatan !== undefined) updateData.jabatan = jabatan;
    if (groupKerja !== undefined) updateData.groupKerja = groupKerja;
    if (sisaCuti !== undefined) updateData.sisaCuti = sisaCuti;

    const pegawai = await db.pegawai.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({ data: pegawai, message: 'Pegawai berhasil diperbarui' });
  } catch (error) {
    console.error('Error updating pegawai:', error);
    return NextResponse.json(
      { error: 'Gagal memperbarui pegawai' },
      { status: 500 }
    );
  }
}

// DELETE /api/pegawai - Delete pegawai
export async function DELETE(request: NextRequest) {
  try {
    const body = await request.json();
    const { id } = body;

    if (!id) {
      return NextResponse.json(
        { error: 'ID pegawai wajib diisi' },
        { status: 400 }
      );
    }

    if (!isValidCuid(id)) {
      return NextResponse.json(
        { error: 'ID pegawai tidak valid' },
        { status: 400 }
      );
    }

    const existing = await db.pegawai.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: 'Pegawai tidak ditemukan' },
        { status: 404 }
      );
    }

    await db.pegawai.delete({ where: { id } });

    return NextResponse.json({ message: 'Pegawai berhasil dihapus' });
  } catch (error) {
    console.error('Error deleting pegawai:', error);
    return NextResponse.json(
      { error: 'Gagal menghapus pegawai' },
      { status: 500 }
    );
  }
}
