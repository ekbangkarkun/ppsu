/**
 * API Route: /api/apel
 *
 * Laporan Apel for all non-Admin pegawai.
 * In Session 5, this was restricted to specific groups.
 * In Session 6, it's available for ALL pegawai except Admin.
 *
 * The Apel can be submitted from:
 * 1. AbsensiTab (check-in/checkout) for specific groups
 * 2. Laporan Kerja creation (Buat Laporan) for all non-Admin
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { isValidCuid, isValidDate, sanitizeString, isOneOf } from '@/lib/validation';

const VALID_JENIS = ['Masuk', 'Pulang', 'Laporan'] as const;
const VALID_STATUS = ['Hadir', 'Tidak Hadir'] as const;

// Groups that get Apel prompts during check-in/checkout
const ABSENSI_APEL_GROUPS = ['Reguler 2', 'Admin CS & Driver', 'Jalur'];

// GET /api/apel - List all apel, filterable
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const pegawaiId = searchParams.get('pegawaiId') || '';
    const tanggal = searchParams.get('tanggal') || '';
    const jenis = searchParams.get('jenis') || '';
    const groupKerja = searchParams.get('groupKerja') || '';
    const jabatan = searchParams.get('jabatan') || '';
    const page = Math.max(1, parseInt(searchParams.get('page') || '1') || 1);
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '20') || 20));

    if (pegawaiId && !isValidCuid(pegawaiId)) {
      return NextResponse.json({ error: 'pegawaiId tidak valid' }, { status: 400 });
    }
    if (tanggal && !isValidDate(tanggal)) {
      return NextResponse.json({ error: 'Format tanggal tidak valid (YYYY-MM-DD)' }, { status: 400 });
    }
    if (jenis && !isOneOf(jenis, VALID_JENIS)) {
      return NextResponse.json({ error: 'Jenis apel tidak valid' }, { status: 400 });
    }

    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};
    if (pegawaiId) where.pegawaiId = pegawaiId;
    if (tanggal) where.tanggal = tanggal;
    if (jenis) where.jenis = jenis;
    if (groupKerja || jabatan) {
      const pegawaiWhere: Record<string, unknown> = {};
      if (groupKerja) pegawaiWhere.groupKerja = groupKerja;
      if (jabatan) pegawaiWhere.jabatan = jabatan;
      where.pegawai = { ...pegawaiWhere };
    }

    const [apel, total] = await Promise.all([
      db.apel.findMany({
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
            },
          },
        },
      }),
      db.apel.count({ where }),
    ]);

    return NextResponse.json({
      data: apel,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Error fetching apel:', error);
    return NextResponse.json({ error: 'Gagal mengambil data apel' }, { status: 500 });
  }
}

// POST /api/apel - Create apel report
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { pegawaiId, nama, jenis, status, keterangan, tanggal, foto } = body;

    if (!pegawaiId || !nama) {
      return NextResponse.json({ error: 'pegawaiId dan nama wajib diisi' }, { status: 400 });
    }

    if (!isValidCuid(pegawaiId)) {
      return NextResponse.json({ error: 'pegawaiId tidak valid' }, { status: 400 });
    }

    // Verify pegawai exists and is NOT Admin
    const pegawai = await db.pegawai.findUnique({ where: { id: pegawaiId } });
    if (!pegawai) {
      return NextResponse.json({ error: 'Pegawai tidak ditemukan' }, { status: 404 });
    }

    // Admin cannot submit apel reports
    if (pegawai.jabatan === 'Admin') {
      return NextResponse.json(
        { error: 'Admin tidak dapat melaporkan apel' },
        { status: 400 }
      );
    }

    // For Absensi-based apel (Masuk/Pulang), check if user is in eligible group
    const apelJenis = isOneOf(jenis, VALID_JENIS) ? jenis : 'Laporan';
    if ((apelJenis === 'Masuk' || apelJenis === 'Pulang') && !ABSENSI_APEL_GROUPS.includes(pegawai.groupKerja)) {
      return NextResponse.json(
        { error: `Group "${pegawai.groupKerja}" tidak termasuk group apel absensi. Gunakan jenis "Laporan".` },
        { status: 400 }
      );
    }

    const sanitizedNama = sanitizeString(nama);
    const apelStatus = isOneOf(status, VALID_STATUS) ? status : 'Hadir';
    const sanitizedKeterangan = keterangan ? sanitizeString(keterangan) : '';
    const apelFoto = foto ? String(foto) : ''; // Base64 photo for apel report

    // Determine date
    const apelTanggal = (tanggal && isValidDate(tanggal)) ? tanggal : new Date().toISOString().split('T')[0];

    // Get current time in WIB
    const now = new Date();
    const wibOffset = 7 * 60;
    const wibTime = new Date(now.getTime() + (wibOffset + now.getTimezoneOffset()) * 60000);
    const jam = wibTime.toTimeString().slice(0, 5);

    // Check if already reported for this type today
    const existing = await db.apel.findFirst({
      where: {
        pegawaiId,
        tanggal: apelTanggal,
        jenis: apelJenis,
      },
    });

    if (existing) {
      return NextResponse.json(
        { error: `Sudah melaporkan apel ${apelJenis} hari ini`, data: existing },
        { status: 409 }
      );
    }

    const apel = await db.apel.create({
      data: {
        nama: sanitizedNama,
        jenis: apelJenis,
        status: apelStatus,
        foto: apelFoto,
        keterangan: sanitizedKeterangan,
        tanggal: apelTanggal,
        jam,
        pegawaiId,
      },
      include: {
        pegawai: {
          select: {
            id: true,
            nama: true,
            jabatan: true,
            groupKerja: true,
          },
        },
      },
    });

    return NextResponse.json({ data: apel, message: 'Laporan apel berhasil ditambahkan' }, { status: 201 });
  } catch (error) {
    console.error('Error creating apel:', error);
    return NextResponse.json({ error: 'Gagal menambahkan laporan apel' }, { status: 500 });
  }
}

// PUT /api/apel - Update apel report
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, status, keterangan } = body;

    if (!id) {
      return NextResponse.json({ error: 'ID apel wajib diisi' }, { status: 400 });
    }

    if (!isValidCuid(id)) {
      return NextResponse.json({ error: 'ID apel tidak valid' }, { status: 400 });
    }

    const existing = await db.apel.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Data apel tidak ditemukan' }, { status: 404 });
    }

    const updateData: Record<string, unknown> = {};
    if (status && isOneOf(status, VALID_STATUS)) updateData.status = status;
    if (keterangan !== undefined) updateData.keterangan = sanitizeString(keterangan);
    if (foto !== undefined) updateData.foto = String(foto);

    const apel = await db.apel.update({
      where: { id },
      data: updateData,
      include: {
        pegawai: {
          select: {
            id: true,
            nama: true,
            jabatan: true,
            groupKerja: true,
          },
        },
      },
    });

    return NextResponse.json({ data: apel, message: 'Laporan apel berhasil diperbarui' });
  } catch (error) {
    console.error('Error updating apel:', error);
    return NextResponse.json({ error: 'Gagal memperbarui laporan apel' }, { status: 500 });
  }
}

// DELETE /api/apel - Delete apel report
export async function DELETE(request: NextRequest) {
  try {
    const body = await request.json();
    const { id } = body;

    if (!id) {
      return NextResponse.json({ error: 'ID apel wajib diisi' }, { status: 400 });
    }

    if (!isValidCuid(id)) {
      return NextResponse.json({ error: 'ID apel tidak valid' }, { status: 400 });
    }

    const existing = await db.apel.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Data apel tidak ditemukan' }, { status: 404 });
    }

    await db.apel.delete({ where: { id } });

    return NextResponse.json({ message: 'Laporan apel berhasil dihapus' });
  } catch (error) {
    console.error('Error deleting apel:', error);
    return NextResponse.json({ error: 'Gagal menghapus laporan apel' }, { status: 500 });
  }
}
