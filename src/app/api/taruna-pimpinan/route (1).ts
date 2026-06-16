/**
 * API Route: /api/taruna-pimpinan
 *
 * PRODUCTION NOTE: Rate limiting middleware should be added to this route
 * to prevent abuse (e.g., mass taruna creation). Consider using a rate
 * limiter like `upstash/ratelimit` or a custom middleware (e.g., 20 req/min).
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import {
  isValidCuid,
  isValidDate,
  sanitizeString,
  isValidLength,
  isInRange,
  isOneOf,
} from '@/lib/validation';

const VALID_JENIS = ['Mendesak', 'Terjadwal'] as const;
const VALID_TARUNA_STATUSES = ['Aktif', 'Selesai'] as const;
const MAX_NAMA_TARUNA_LENGTH = 200;
const MAX_LOKASI_LENGTH = 200;

// GET /api/taruna-pimpinan - List all taruna, filterable by pegawaiId, status
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const pegawaiId = searchParams.get('pegawaiId') || '';
    const status = searchParams.get('status') || '';
    const jenisTaruna = searchParams.get('jenisTaruna') || '';
    const availablePegawai = searchParams.get('availablePegawai') || '';
    const page = Math.max(1, parseInt(searchParams.get('page') || '1') || 1);
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '20') || 20));

    // Validate filter params
    if (pegawaiId && !isValidCuid(pegawaiId)) {
      return NextResponse.json({ error: 'pegawaiId tidak valid' }, { status: 400 });
    }
    if (status && !isOneOf(status, VALID_TARUNA_STATUSES)) {
      return NextResponse.json({ error: 'Status tidak valid (Aktif/Selesai)' }, { status: 400 });
    }
    if (jenisTaruna && !isOneOf(jenisTaruna, VALID_JENIS)) {
      return NextResponse.json({ error: 'jenisTaruna tidak valid (Mendesak/Terjadwal)' }, { status: 400 });
    }

    // Return available pegawai (those without active taruna assignment)
    if (availablePegawai === 'true') {
      // Find pegawai who have an active taruna assignment
      const activeTarunaPegawai = await db.tarunaPimpinan.findMany({
        where: { status: 'Aktif' },
        select: { pegawaiId: true },
      });
      const activePegawaiIds = activeTarunaPegawai.map((t) => t.pegawaiId);

      // Find all pegawai NOT in the active list
      const available = await db.pegawai.findMany({
        where: {
          id: { notIn: activePegawaiIds },
        },
        select: {
          id: true,
          nama: true,
          jabatan: true,
          groupKerja: true,
        },
        orderBy: { nama: 'asc' },
      });

      return NextResponse.json({ data: available });
    }

    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};
    if (pegawaiId) where.pegawaiId = pegawaiId;
    if (status) where.status = status;
    if (jenisTaruna) where.jenisTaruna = jenisTaruna;

    const [taruna, total] = await Promise.all([
      db.tarunaPimpinan.findMany({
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
          laporanKerja: {
            select: {
              id: true,
              pekerjaan: true,
              progress: true,
              hari: true,
              jam: true,
              lokasi: true,
            },
          },
        },
      }),
      db.tarunaPimpinan.count({ where }),
    ]);

    return NextResponse.json({
      data: taruna,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Error fetching taruna pimpinan:', error);
    return NextResponse.json(
      { error: 'Gagal mengambil data taruna pimpinan' },
      { status: 500 }
    );
  }
}

// POST /api/taruna-pimpinan - Create new taruna assignment
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      pegawaiId,
      namaTaruna,
      jenisTaruna,
      pegawaiNama,
      tanggalBulanTahun,
      fotoPekerjaan0,
      lokasi,
      tanggalMulai,
      tanggalBerakhir,
    } = body;

    if (!pegawaiId || !namaTaruna || !pegawaiNama || !tanggalBulanTahun) {
      return NextResponse.json(
        { error: 'pegawaiId, namaTaruna, pegawaiNama, dan tanggalBulanTahun wajib diisi' },
        { status: 400 }
      );
    }

    // Validate pegawaiId
    if (!isValidCuid(pegawaiId)) {
      return NextResponse.json({ error: 'pegawaiId tidak valid' }, { status: 400 });
    }

    // Sanitize and validate namaTaruna
    if (typeof namaTaruna !== 'string') {
      return NextResponse.json({ error: 'namaTaruna harus berupa teks' }, { status: 400 });
    }
    const sanitizedNamaTaruna = sanitizeString(namaTaruna);
    if (!isValidLength(sanitizedNamaTaruna, 2, MAX_NAMA_TARUNA_LENGTH)) {
      return NextResponse.json(
        { error: `namaTaruna harus antara 2-${MAX_NAMA_TARUNA_LENGTH} karakter` },
        { status: 400 }
      );
    }

    // Validate jenisTaruna
    const finalJenis = jenisTaruna || 'Terjadwal';
    if (!isOneOf(finalJenis, VALID_JENIS)) {
      return NextResponse.json(
        { error: 'jenisTaruna harus Mendesak atau Terjadwal' },
        { status: 400 }
      );
    }

    // Sanitize pegawaiNama
    if (typeof pegawaiNama !== 'string') {
      return NextResponse.json({ error: 'pegawaiNama harus berupa teks' }, { status: 400 });
    }
    const sanitizedPegawaiNama = sanitizeString(pegawaiNama);

    // Validate tanggalBulanTahun (should be a valid date string)
    if (typeof tanggalBulanTahun !== 'string' || !isValidDate(tanggalBulanTahun)) {
      return NextResponse.json(
        { error: 'tanggalBulanTahun harus dalam format YYYY-MM-DD yang valid' },
        { status: 400 }
      );
    }

    // Validate lokasi if provided
    let sanitizedLokasi = '';
    if (lokasi !== undefined) {
      if (typeof lokasi !== 'string') {
        return NextResponse.json({ error: 'lokasi harus berupa teks' }, { status: 400 });
      }
      sanitizedLokasi = sanitizeString(lokasi);
      if (!isValidLength(sanitizedLokasi, 1, MAX_LOKASI_LENGTH)) {
        return NextResponse.json(
          { error: `lokasi harus antara 1-${MAX_LOKASI_LENGTH} karakter` },
          { status: 400 }
        );
      }
    }

    // Validate tanggalMulai if provided
    if (tanggalMulai !== undefined && !isValidDate(tanggalMulai)) {
      return NextResponse.json(
        { error: 'Format tanggalMulai tidak valid (YYYY-MM-DD)' },
        { status: 400 }
      );
    }

    // Validate tanggalBerakhir if provided
    if (tanggalBerakhir !== undefined && !isValidDate(tanggalBerakhir)) {
      return NextResponse.json(
        { error: 'Format tanggalBerakhir tidak valid (YYYY-MM-DD)' },
        { status: 400 }
      );
    }

    // Validate date range if both provided
    if (tanggalMulai && tanggalBerakhir && new Date(tanggalMulai) > new Date(tanggalBerakhir)) {
      return NextResponse.json(
        { error: 'tanggalMulai tidak boleh lebih besar dari tanggalBerakhir' },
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

    const taruna = await db.tarunaPimpinan.create({
      data: {
        namaTaruna: sanitizedNamaTaruna,
        jenisTaruna: finalJenis,
        pegawaiNama: sanitizedPegawaiNama,
        tanggalBulanTahun,
        fotoPekerjaan0: typeof fotoPekerjaan0 === 'string' ? fotoPekerjaan0 : '',
        fotoPekerjaan50: '',
        fotoPekerjaan100: '',
        lokasi: sanitizedLokasi,
        tanggalMulai: tanggalMulai || '',
        tanggalBerakhir: tanggalBerakhir || '',
        progress: 0,
        status: 'Aktif',
        pegawaiId,
      },
      include: {
        pegawai: {
          select: {
            id: true,
            nama: true,
            jabatan: true,
          },
        },
        laporanKerja: true,
      },
    });

    return NextResponse.json({ data: taruna, message: 'Taruna pimpinan berhasil ditambahkan' }, { status: 201 });
  } catch (error) {
    console.error('Error creating taruna pimpinan:', error);
    return NextResponse.json(
      { error: 'Gagal menambahkan taruna pimpinan' },
      { status: 500 }
    );
  }
}

// PUT /api/taruna-pimpinan - Update taruna (progress, photos, status)
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      id,
      namaTaruna,
      jenisTaruna,
      fotoPekerjaan0,
      fotoPekerjaan50,
      fotoPekerjaan100,
      progress,
      status,
      lokasi,
      tanggalMulai,
      tanggalBerakhir,
    } = body;

    if (!id) {
      return NextResponse.json(
        { error: 'ID taruna wajib diisi' },
        { status: 400 }
      );
    }

    if (!isValidCuid(id)) {
      return NextResponse.json({ error: 'ID taruna tidak valid' }, { status: 400 });
    }

    // Validate progress if provided
    if (progress !== undefined && !isInRange(progress, 0, 100)) {
      return NextResponse.json({ error: 'Progress harus antara 0-100' }, { status: 400 });
    }

    // Validate namaTaruna if provided
    if (namaTaruna !== undefined) {
      if (typeof namaTaruna !== 'string') {
        return NextResponse.json({ error: 'namaTaruna harus berupa teks' }, { status: 400 });
      }
      const sanitized = sanitizeString(namaTaruna);
      if (!isValidLength(sanitized, 2, MAX_NAMA_TARUNA_LENGTH)) {
        return NextResponse.json({ error: `namaTaruna harus antara 2-${MAX_NAMA_TARUNA_LENGTH} karakter` }, { status: 400 });
      }
    }

    // Validate jenisTaruna if provided
    if (jenisTaruna !== undefined && !isOneOf(jenisTaruna, VALID_JENIS)) {
      return NextResponse.json({ error: 'jenisTaruna harus Mendesak atau Terjadwal' }, { status: 400 });
    }

    // Validate status if provided
    if (status !== undefined && !isOneOf(status, VALID_TARUNA_STATUSES)) {
      return NextResponse.json({ error: 'Status harus Aktif atau Selesai' }, { status: 400 });
    }

    // Validate lokasi if provided
    if (lokasi !== undefined) {
      if (typeof lokasi !== 'string') {
        return NextResponse.json({ error: 'lokasi harus berupa teks' }, { status: 400 });
      }
      const sanitizedLokasi = sanitizeString(lokasi);
      if (!isValidLength(sanitizedLokasi, 1, MAX_LOKASI_LENGTH)) {
        return NextResponse.json(
          { error: `lokasi harus antara 1-${MAX_LOKASI_LENGTH} karakter` },
          { status: 400 }
        );
      }
    }

    // Validate tanggalMulai if provided
    if (tanggalMulai !== undefined && !isValidDate(tanggalMulai)) {
      return NextResponse.json(
        { error: 'Format tanggalMulai tidak valid (YYYY-MM-DD)' },
        { status: 400 }
      );
    }

    // Validate tanggalBerakhir if provided
    if (tanggalBerakhir !== undefined && !isValidDate(tanggalBerakhir)) {
      return NextResponse.json(
        { error: 'Format tanggalBerakhir tidak valid (YYYY-MM-DD)' },
        { status: 400 }
      );
    }

    // Validate date range if both provided
    if (tanggalMulai && tanggalBerakhir && new Date(tanggalMulai) > new Date(tanggalBerakhir)) {
      return NextResponse.json(
        { error: 'tanggalMulai tidak boleh lebih besar dari tanggalBerakhir' },
        { status: 400 }
      );
    }

    const existing = await db.tarunaPimpinan.findUnique({
      where: { id },
      include: { laporanKerja: true },
    });

    if (!existing) {
      return NextResponse.json(
        { error: 'Taruna pimpinan tidak ditemukan' },
        { status: 404 }
      );
    }

    const updateData: Record<string, unknown> = {};
    if (namaTaruna !== undefined) updateData.namaTaruna = sanitizeString(namaTaruna);
    if (jenisTaruna !== undefined) updateData.jenisTaruna = jenisTaruna;
    if (fotoPekerjaan0 !== undefined) updateData.fotoPekerjaan0 = fotoPekerjaan0;
    if (fotoPekerjaan50 !== undefined) updateData.fotoPekerjaan50 = fotoPekerjaan50;
    if (fotoPekerjaan100 !== undefined) updateData.fotoPekerjaan100 = fotoPekerjaan100;
    if (progress !== undefined) updateData.progress = progress;
    if (lokasi !== undefined) updateData.lokasi = sanitizeString(lokasi);
    if (tanggalMulai !== undefined) updateData.tanggalMulai = tanggalMulai;
    if (tanggalBerakhir !== undefined) updateData.tanggalBerakhir = tanggalBerakhir;

    // Auto-set status to Selesai when progress reaches 100
    if (progress === 100) {
      updateData.status = 'Selesai';
    } else if (status !== undefined) {
      updateData.status = status;
    }

    const taruna = await db.tarunaPimpinan.update({
      where: { id },
      data: updateData,
      include: {
        pegawai: {
          select: {
            id: true,
            nama: true,
            jabatan: true,
          },
        },
        laporanKerja: {
          select: {
            id: true,
            pekerjaan: true,
            progress: true,
            lokasi: true,
          },
        },
      },
    });

    return NextResponse.json({ data: taruna, message: 'Taruna pimpinan berhasil diperbarui' });
  } catch (error) {
    console.error('Error updating taruna pimpinan:', error);
    return NextResponse.json(
      { error: 'Gagal memperbarui taruna pimpinan' },
      { status: 500 }
    );
  }
}

// DELETE /api/taruna-pimpinan - Delete taruna
export async function DELETE(request: NextRequest) {
  try {
    const body = await request.json();
    const { id } = body;

    if (!id) {
      return NextResponse.json(
        { error: 'ID taruna wajib diisi' },
        { status: 400 }
      );
    }

    if (!isValidCuid(id)) {
      return NextResponse.json({ error: 'ID taruna tidak valid' }, { status: 400 });
    }

    const existing = await db.tarunaPimpinan.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: 'Taruna pimpinan tidak ditemukan' },
        { status: 404 }
      );
    }

    // This will also set tarunaId to null on linked laporanKerja due to onDelete: SetNull
    await db.tarunaPimpinan.delete({ where: { id } });

    return NextResponse.json({ message: 'Taruna pimpinan berhasil dihapus' });
  } catch (error) {
    console.error('Error deleting taruna pimpinan:', error);
    return NextResponse.json(
      { error: 'Gagal menghapus taruna pimpinan' },
      { status: 500 }
    );
  }
}
