/**
 * API Route: /api/cuti
 *
 * PRODUCTION NOTE: Rate limiting middleware should be added to this route
 * to prevent abuse (e.g., mass cuti submissions). Consider using a rate
 * limiter like `upstash/ratelimit` or a custom middleware (e.g., 20 req/min).
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import {
  isValidCuid,
  isValidDate,
  sanitizeString,
  isValidLength,
  isOneOf,
} from '@/lib/validation';

const VALID_CUTI_STATUSES = ['Disetujui', 'Ditolak', 'Dibatalkan'] as const;
const MAX_ALASAN_LENGTH = 500;

// Helper: Calculate working days between two dates (excluding Sundays)
function calculateWorkingDays(startDate: string, endDate: string): number {
  const start = new Date(startDate);
  const end = new Date(endDate);
  let count = 0;
  const current = new Date(start);

  while (current <= end) {
    const dayOfWeek = current.getDay();
    if (dayOfWeek !== 0) { // Exclude Sundays
      count++;
    }
    current.setDate(current.getDate() + 1);
  }

  return count;
}

// GET /api/cuti - List all cuti, filterable by pegawaiId, status
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const pegawaiId = searchParams.get('pegawaiId') || '';
    const status = searchParams.get('status') || '';
    const page = Math.max(1, parseInt(searchParams.get('page') || '1') || 1);
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '20') || 20));

    // Validate filter params
    if (pegawaiId && !isValidCuid(pegawaiId)) {
      return NextResponse.json({ error: 'pegawaiId tidak valid' }, { status: 400 });
    }
    if (status && !isOneOf(status, ['Pending', ...VALID_CUTI_STATUSES])) {
      return NextResponse.json({ error: 'Status cuti tidak valid' }, { status: 400 });
    }

    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};
    if (pegawaiId) where.pegawaiId = pegawaiId;
    if (status) where.status = status;

    const [cuti, total] = await Promise.all([
      db.cuti.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          pegawai: {
            select: {
              id: true,
              nama: true,
              jabatan: true,
              groupKerja: true,
              sisaCuti: true,
            },
          },
        },
      }),
      db.cuti.count({ where }),
    ]);

    return NextResponse.json({
      data: cuti,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Error fetching cuti:', error);
    return NextResponse.json(
      { error: 'Gagal mengambil data cuti' },
      { status: 500 }
    );
  }
}

// POST /api/cuti - Create new cuti request
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { pegawaiId, nama, tanggalMulai, tanggalBerakhir, alasan } = body;

    if (!pegawaiId || !nama || !tanggalMulai || !tanggalBerakhir || !alasan) {
      return NextResponse.json(
        { error: 'pegawaiId, nama, tanggalMulai, tanggalBerakhir, dan alasan wajib diisi' },
        { status: 400 }
      );
    }

    // Validate pegawaiId
    if (!isValidCuid(pegawaiId)) {
      return NextResponse.json({ error: 'pegawaiId tidak valid' }, { status: 400 });
    }

    // Validate and sanitize nama
    if (typeof nama !== 'string') {
      return NextResponse.json({ error: 'Nama harus berupa teks' }, { status: 400 });
    }
    const sanitizedNama = sanitizeString(nama);

    // Validate date formats
    if (!isValidDate(tanggalMulai)) {
      return NextResponse.json({ error: 'Format tanggalMulai tidak valid (YYYY-MM-DD)' }, { status: 400 });
    }
    if (!isValidDate(tanggalBerakhir)) {
      return NextResponse.json({ error: 'Format tanggalBerakhir tidak valid (YYYY-MM-DD)' }, { status: 400 });
    }

    // Validate date range
    if (new Date(tanggalMulai) > new Date(tanggalBerakhir)) {
      return NextResponse.json({ error: 'tanggalMulai tidak boleh lebih besar dari tanggalBerakhir' }, { status: 400 });
    }

    // Validate alasan
    if (typeof alasan !== 'string') {
      return NextResponse.json({ error: 'Alasan harus berupa teks' }, { status: 400 });
    }
    const sanitizedAlasan = sanitizeString(alasan);
    if (!isValidLength(sanitizedAlasan, 3, MAX_ALASAN_LENGTH)) {
      return NextResponse.json(
        { error: `Alasan harus antara 3-${MAX_ALASAN_LENGTH} karakter` },
        { status: 400 }
      );
    }

    // Verify pegawai exists
    const pegawai = await db.pegawai.findUnique({ where: { id: pegawaiId } });
    if (!pegawai) {
      return NextResponse.json(
        { error: 'Pegawai tidak ditemukan' },
        { status: 404 }
      );
    }

    // Calculate working days for the leave
    const workingDays = calculateWorkingDays(tanggalMulai, tanggalBerakhir);

    // Check if pegawai has enough remaining leave
    if (workingDays > pegawai.sisaCuti) {
      return NextResponse.json(
        { error: `Sisa cuti tidak mencukupi. Sisa cuti: ${pegawai.sisaCuti} hari, permintaan: ${workingDays} hari kerja` },
        { status: 400 }
      );
    }

    // Check for overlapping cuti
    const overlapping = await db.cuti.findFirst({
      where: {
        pegawaiId,
        status: { in: ['Pending', 'Disetujui'] },
        OR: [
          {
            tanggalMulai: { lte: tanggalBerakhir },
            tanggalBerakhir: { gte: tanggalMulai },
          },
        ],
      },
    });

    if (overlapping) {
      return NextResponse.json(
        { error: 'Terdapat cuti yang tumpang tindih dengan periode ini' },
        { status: 409 }
      );
    }

    const cuti = await db.cuti.create({
      data: {
        nama: sanitizedNama,
        tanggalMulai,
        tanggalBerakhir,
        alasan: sanitizedAlasan,
        sisaCuti: pegawai.sisaCuti,
        status: 'Pending',
        pegawaiId,
      },
      include: {
        pegawai: {
          select: {
            id: true,
            nama: true,
            jabatan: true,
            sisaCuti: true,
          },
        },
      },
    });

    return NextResponse.json({ data: cuti, message: 'Pengajuan cuti berhasil ditambahkan' }, { status: 201 });
  } catch (error) {
    console.error('Error creating cuti:', error);
    return NextResponse.json(
      { error: 'Gagal menambahkan pengajuan cuti' },
      { status: 500 }
    );
  }
}

// PUT /api/cuti - Update cuti status (approve/reject/cancel)
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, status, alasan } = body;

    if (!id || !status) {
      return NextResponse.json(
        { error: 'ID dan status wajib diisi' },
        { status: 400 }
      );
    }

    if (!isValidCuid(id)) {
      return NextResponse.json({ error: 'ID cuti tidak valid' }, { status: 400 });
    }

    if (!isOneOf(status, VALID_CUTI_STATUSES)) {
      return NextResponse.json(
        { error: `Status harus salah satu dari: ${VALID_CUTI_STATUSES.join(', ')}` },
        { status: 400 }
      );
    }

    // Validate alasan if provided
    if (alasan !== undefined && typeof alasan !== 'string') {
      return NextResponse.json({ error: 'Alasan harus berupa teks' }, { status: 400 });
    }

    const existing = await db.cuti.findUnique({
      where: { id },
      include: { pegawai: true },
    });

    if (!existing) {
      return NextResponse.json(
        { error: 'Data cuti tidak ditemukan' },
        { status: 404 }
      );
    }

    // Allow: Pending -> Disetujui, Pending -> Ditolak, Disetujui -> Dibatalkan
    const allowedTransitions: Record<string, string[]> = {
      Pending: ['Disetujui', 'Ditolak'],
      Disetujui: ['Dibatalkan'],
    };

    if (!allowedTransitions[existing.status] || !allowedTransitions[existing.status].includes(status)) {
      return NextResponse.json(
        { error: `Tidak dapat mengubah status cuti dari "${existing.status}" ke "${status}"` },
        { status: 400 }
      );
    }

    // Use transaction to update cuti and pegawai's sisaCuti atomically
    const cuti = await db.$transaction(async (tx) => {
      // If approved, decrement pegawai's sisaCuti
      if (status === 'Disetujui') {
        const workingDays = calculateWorkingDays(existing.tanggalMulai, existing.tanggalBerakhir);
        const newSisaCuti = existing.pegawai.sisaCuti - workingDays;

        if (newSisaCuti < 0) {
          throw new Error('Sisa cuti tidak mencukupi');
        }

        await tx.pegawai.update({
          where: { id: existing.pegawaiId },
          data: { sisaCuti: newSisaCuti },
        });
      }

      // If canceling an approved cuti, restore pegawai's sisaCuti
      if (status === 'Dibatalkan' && existing.status === 'Disetujui') {
        const workingDays = calculateWorkingDays(existing.tanggalMulai, existing.tanggalBerakhir);
        const newSisaCuti = existing.pegawai.sisaCuti + workingDays;

        await tx.pegawai.update({
          where: { id: existing.pegawaiId },
          data: { sisaCuti: newSisaCuti },
        });
      }

      // Update cuti status
      return tx.cuti.update({
        where: { id },
        data: { status },
        include: {
          pegawai: {
            select: {
              id: true,
              nama: true,
              jabatan: true,
              sisaCuti: true,
            },
          },
        },
      });
    });

    const messages: Record<string, string> = {
      Disetujui: 'Cuti berhasil disetujui',
      Ditolak: 'Cuti berhasil ditolak',
      Dibatalkan: 'Cuti berhasil dibatalkan',
    };

    return NextResponse.json({ data: cuti, message: messages[status] });
  } catch (error) {
    console.error('Error updating cuti:', error);
    if (error instanceof Error && error.message === 'Sisa cuti tidak mencukupi') {
      return NextResponse.json(
        { error: 'Sisa cuti tidak mencukupi' },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: 'Gagal memperbarui status cuti' },
      { status: 500 }
    );
  }
}

// DELETE /api/cuti - Delete cuti
export async function DELETE(request: NextRequest) {
  try {
    const body = await request.json();
    const { id } = body;

    if (!id) {
      return NextResponse.json(
        { error: 'ID cuti wajib diisi' },
        { status: 400 }
      );
    }

    if (!isValidCuid(id)) {
      return NextResponse.json({ error: 'ID cuti tidak valid' }, { status: 400 });
    }

    const existing = await db.cuti.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: 'Data cuti tidak ditemukan' },
        { status: 404 }
      );
    }

    // Can only delete pending cuti
    if (existing.status === 'Disetujui') {
      return NextResponse.json(
        { error: 'Cuti yang sudah disetujui tidak dapat dihapus' },
        { status: 400 }
      );
    }

    await db.cuti.delete({ where: { id } });

    return NextResponse.json({ message: 'Pengajuan cuti berhasil dihapus' });
  } catch (error) {
    console.error('Error deleting cuti:', error);
    return NextResponse.json(
      { error: 'Gagal menghapus cuti' },
      { status: 500 }
    );
  }
}
