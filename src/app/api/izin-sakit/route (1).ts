/**
 * API Route: /api/izin-sakit
 *
 * Izin Sakit management with quota system:
 * - Max 5 sick leaves per year per employee
 * - If quota exceeded, system auto-deducts from annual leave (cuti)
 * - Actions: Approve, Ignore/Tolak, Cancel/Batalkan
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { isValidCuid, isValidDate, sanitizeString, isOneOf, isValidLength } from '@/lib/validation';

const VALID_STATUSES = ['Disetujui', 'Ditolak', 'Dibatalkan'] as const;
const MAX_KETERANGAN_LENGTH = 500;
const MAX_SAKIT_PER_YEAR = 5;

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

  return Math.max(1, count);
}

// Helper: Count approved sick leaves this year
async function countApprovedSakitThisYear(pegawaiId: string): Promise<number> {
  const currentYear = new Date().getFullYear();
  const yearStart = `${currentYear}-01-01`;
  const yearEnd = `${currentYear}-12-31`;

  const count = await db.izinSakit.count({
    where: {
      pegawaiId,
      status: 'Disetujui',
      tanggalMulai: { gte: yearStart },
      tanggalBerakhir: { lte: yearEnd },
    },
  });

  return count;
}

// GET /api/izin-sakit - List all izin sakit, filterable
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const pegawaiId = searchParams.get('pegawaiId') || '';
    const status = searchParams.get('status') || '';
    const page = Math.max(1, parseInt(searchParams.get('page') || '1') || 1);
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '20') || 20));

    if (pegawaiId && !isValidCuid(pegawaiId)) {
      return NextResponse.json({ error: 'pegawaiId tidak valid' }, { status: 400 });
    }
    if (status && !isOneOf(status, ['Pending', ...VALID_STATUSES])) {
      return NextResponse.json({ error: 'Status tidak valid' }, { status: 400 });
    }

    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};
    if (pegawaiId) where.pegawaiId = pegawaiId;
    if (status) where.status = status;

    const [izinSakit, total] = await Promise.all([
      db.izinSakit.findMany({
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
              sisaSakit: true,
            },
          },
        },
      }),
      db.izinSakit.count({ where }),
    ]);

    return NextResponse.json({
      data: izinSakit,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Error fetching izin sakit:', error);
    return NextResponse.json({ error: 'Gagal mengambil data izin sakit' }, { status: 500 });
  }
}

// POST /api/izin-sakit - Create new izin sakit request
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { pegawaiId, nama, tanggalMulai, tanggalBerakhir, suratDokter, keterangan } = body;

    if (!pegawaiId || !nama || !tanggalMulai || !tanggalBerakhir) {
      return NextResponse.json(
        { error: 'pegawaiId, nama, tanggalMulai, dan tanggalBerakhir wajib diisi' },
        { status: 400 }
      );
    }

    if (!isValidCuid(pegawaiId)) {
      return NextResponse.json({ error: 'pegawaiId tidak valid' }, { status: 400 });
    }

    if (!isValidDate(tanggalMulai)) {
      return NextResponse.json({ error: 'Format tanggalMulai tidak valid (YYYY-MM-DD)' }, { status: 400 });
    }
    if (!isValidDate(tanggalBerakhir)) {
      return NextResponse.json({ error: 'Format tanggalBerakhir tidak valid (YYYY-MM-DD)' }, { status: 400 });
    }

    if (new Date(tanggalMulai) > new Date(tanggalBerakhir)) {
      return NextResponse.json({ error: 'tanggalMulai tidak boleh lebih besar dari tanggalBerakhir' }, { status: 400 });
    }

    // Verify pegawai exists
    const pegawai = await db.pegawai.findUnique({ where: { id: pegawaiId } });
    if (!pegawai) {
      return NextResponse.json({ error: 'Pegawai tidak ditemukan' }, { status: 404 });
    }

    const sanitizedNama = sanitizeString(nama);
    const sanitizedKeterangan = keterangan ? sanitizeString(keterangan) : '';

    if (sanitizedKeterangan && !isValidLength(sanitizedKeterangan, 0, MAX_KETERANGAN_LENGTH)) {
      return NextResponse.json(
        { error: `Keterangan maksimal ${MAX_KETERANGAN_LENGTH} karakter` },
        { status: 400 }
      );
    }

    const jumlahHari = calculateWorkingDays(tanggalMulai, tanggalBerakhir);

    // Check how many approved sick leaves this year
    const approvedCount = await countApprovedSakitThisYear(pegawaiId);
    const willExceedQuota = (approvedCount + 1) > MAX_SAKIT_PER_YEAR;

    // If quota will be exceeded, check if employee has enough annual leave
    let potongCuti = false;
    if (willExceedQuota) {
      if (pegawai.sisaCuti < jumlahHari) {
        return NextResponse.json(
          {
            error: `Kuota izin sakit (${MAX_SAKIT_PER_YEAR}x/tahun) sudah terpenuhi dan sisa cuti tidak mencukupi untuk potong cuti. Sisa cuti: ${pegawai.sisaCuti} hari, dibutuhkan: ${jumlahHari} hari.`,
          },
          { status: 400 }
        );
      }
      potongCuti = true;
    }

    const izinSakit = await db.izinSakit.create({
      data: {
        nama: sanitizedNama,
        tanggalMulai,
        tanggalBerakhir,
        suratDokter: suratDokter || '',
        keterangan: sanitizedKeterangan,
        status: 'Pending',
        jumlahHari,
        potongCuti,
        pegawaiId,
      },
      include: {
        pegawai: {
          select: {
            id: true,
            nama: true,
            jabatan: true,
            sisaCuti: true,
            sisaSakit: true,
          },
        },
      },
    });

    return NextResponse.json(
      {
        data: izinSakit,
        message: potongCuti
          ? `Pengajuan izin sakit ditambahkan. Kuota sakit sudah penuh, ${jumlahHari} hari akan dipotong dari jatah cuti jika disetujui.`
          : 'Pengajuan izin sakit berhasil ditambahkan',
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error creating izin sakit:', error);
    return NextResponse.json({ error: 'Gagal menambahkan pengajuan izin sakit' }, { status: 500 });
  }
}

// PUT /api/izin-sakit - Update status (approve/reject/cancel)
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, status } = body;

    if (!id || !status) {
      return NextResponse.json({ error: 'ID dan status wajib diisi' }, { status: 400 });
    }

    if (!isValidCuid(id)) {
      return NextResponse.json({ error: 'ID izin sakit tidak valid' }, { status: 400 });
    }

    if (!isOneOf(status, VALID_STATUSES)) {
      return NextResponse.json(
        { error: `Status harus salah satu dari: ${VALID_STATUSES.join(', ')}` },
        { status: 400 }
      );
    }

    const existing = await db.izinSakit.findUnique({
      where: { id },
      include: { pegawai: true },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Data izin sakit tidak ditemukan' }, { status: 404 });
    }

    // Allowed transitions: Pending -> Disetujui/Ditolak, Disetujui -> Dibatalkan
    const allowedTransitions: Record<string, string[]> = {
      Pending: ['Disetujui', 'Ditolak'],
      Disetujui: ['Dibatalkan'],
    };

    if (!allowedTransitions[existing.status] || !allowedTransitions[existing.status].includes(status)) {
      return NextResponse.json(
        { error: `Tidak dapat mengubah status dari "${existing.status}" ke "${status}"` },
        { status: 400 }
      );
    }

    // Use transaction for atomic operations
    const result = await db.$transaction(async (tx) => {
      // If approved
      if (status === 'Disetujui') {
        // If potongCuti is true, deduct from annual leave
        if (existing.potongCuti) {
          const newSisaCuti = existing.pegawai.sisaCuti - existing.jumlahHari;
          if (newSisaCuti < 0) {
            throw new Error('Sisa cuti tidak mencukupi untuk potong cuti');
          }
          await tx.pegawai.update({
            where: { id: existing.pegawaiId },
            data: { sisaCuti: newSisaCuti },
          });
        } else {
          // Decrement sisaSakit
          const newSisaSakit = Math.max(0, existing.pegawai.sisaSakit - 1);
          await tx.pegawai.update({
            where: { id: existing.pegawaiId },
            data: { sisaSakit: newSisaSakit },
          });
        }
      }

      // If canceling an approved izin sakit, restore the deducted quota
      if (status === 'Dibatalkan' && existing.status === 'Disetujui') {
        if (existing.potongCuti) {
          // Restore annual leave
          const newSisaCuti = existing.pegawai.sisaCuti + existing.jumlahHari;
          await tx.pegawai.update({
            where: { id: existing.pegawaiId },
            data: { sisaCuti: newSisaCuti },
          });
        } else {
          // Restore sick leave quota
          const newSisaSakit = Math.min(MAX_SAKIT_PER_YEAR, existing.pegawai.sisaSakit + 1);
          await tx.pegawai.update({
            where: { id: existing.pegawaiId },
            data: { sisaSakit: newSisaSakit },
          });
        }
      }

      // Update izin sakit status
      return tx.izinSakit.update({
        where: { id },
        data: { status },
        include: {
          pegawai: {
            select: {
              id: true,
              nama: true,
              jabatan: true,
              sisaCuti: true,
              sisaSakit: true,
            },
          },
        },
      });
    });

    const messages: Record<string, string> = {
      Disetujui: existing.potongCuti
        ? 'Izin sakit disetujui. Jatah cuti telah dipotong karena kuota sakit sudah penuh.'
        : 'Izin sakit berhasil disetujui',
      Ditolak: 'Izin sakit ditolak',
      Dibatalkan: existing.potongCuti
        ? 'Izin sakit dibatalkan. Jatah cuti yang dipotong telah dikembalikan.'
        : 'Izin sakit berhasil dibatalkan',
    };

    return NextResponse.json({ data: result, message: messages[status] });
  } catch (error) {
    console.error('Error updating izin sakit:', error);
    if (error instanceof Error && error.message === 'Sisa cuti tidak mencukupi untuk potong cuti') {
      return NextResponse.json({ error: 'Sisa cuti tidak mencukupi untuk potong cuti' }, { status: 400 });
    }
    return NextResponse.json({ error: 'Gagal memperbarui status izin sakit' }, { status: 500 });
  }
}

// DELETE /api/izin-sakit - Delete izin sakit
export async function DELETE(request: NextRequest) {
  try {
    const body = await request.json();
    const { id } = body;

    if (!id) {
      return NextResponse.json({ error: 'ID izin sakit wajib diisi' }, { status: 400 });
    }

    if (!isValidCuid(id)) {
      return NextResponse.json({ error: 'ID izin sakit tidak valid' }, { status: 400 });
    }

    const existing = await db.izinSakit.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Data izin sakit tidak ditemukan' }, { status: 404 });
    }

    if (existing.status === 'Disetujui') {
      return NextResponse.json(
        { error: 'Izin sakit yang sudah disetujui tidak dapat dihapus, gunakan batalkan' },
        { status: 400 }
      );
    }

    await db.izinSakit.delete({ where: { id } });

    return NextResponse.json({ message: 'Pengajuan izin sakit berhasil dihapus' });
  } catch (error) {
    console.error('Error deleting izin sakit:', error);
    return NextResponse.json({ error: 'Gagal menghapus izin sakit' }, { status: 500 });
  }
}
