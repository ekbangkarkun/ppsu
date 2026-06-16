/**
 * API Route: /api/laporan-kerja
 *
 * PRODUCTION NOTE: Rate limiting middleware should be added to this route
 * to prevent abuse (e.g., mass report creation). Consider using a rate
 * limiter like `upstash/ratelimit` or a custom middleware (e.g., 30 req/min).
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import {
  isValidCuid,
  sanitizeString,
  isValidLength,
  isInRange,
} from '@/lib/validation';

const MAX_PEKERJAAN_LENGTH = 1000;
const MAX_LOKASI_LENGTH = 200;

// GET /api/laporan-kerja - List laporan kerja, filterable by pegawaiId
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const pegawaiId = searchParams.get('pegawaiId') || '';
    const tarunaId = searchParams.get('tarunaId') || '';
    const tahun = searchParams.get('tahun') || '';
    const bulan = searchParams.get('bulan') || '';
    const progress = searchParams.get('progress') || '';
    const page = Math.max(1, parseInt(searchParams.get('page') || '1') || 1);
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '20') || 20));

    // Validate filter params
    if (pegawaiId && !isValidCuid(pegawaiId)) {
      return NextResponse.json({ error: 'pegawaiId tidak valid' }, { status: 400 });
    }
    if (tarunaId && !isValidCuid(tarunaId)) {
      return NextResponse.json({ error: 'tarunaId tidak valid' }, { status: 400 });
    }
    if (tahun && !/^\d{4}$/.test(tahun)) {
      return NextResponse.json({ error: 'Tahun tidak valid' }, { status: 400 });
    }
    if (bulan && !isInRange(parseInt(bulan), 1, 12)) {
      return NextResponse.json({ error: 'Bulan tidak valid (1-12)' }, { status: 400 });
    }
    if (progress !== '' && !isInRange(parseInt(progress), 0, 100)) {
      return NextResponse.json({ error: 'Progress tidak valid (0-100)' }, { status: 400 });
    }

    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};
    if (pegawaiId) where.pegawaiId = pegawaiId;
    if (tarunaId) where.tarunaId = tarunaId;
    if (tahun) where.tahun = tahun;
    if (bulan) where.bulan = bulan;
    if (progress !== '') where.progress = parseInt(progress);

    const [laporan, total] = await Promise.all([
      db.laporanKerja.findMany({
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
          taruna: {
            select: {
              id: true,
              namaTaruna: true,
              jenisTaruna: true,
              status: true,
            },
          },
        },
      }),
      db.laporanKerja.count({ where }),
    ]);

    return NextResponse.json({
      data: laporan,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Error fetching laporan kerja:', error);
    return NextResponse.json(
      { error: 'Gagal mengambil data laporan kerja' },
      { status: 500 }
    );
  }
}

// POST /api/laporan-kerja - Create new laporan
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      pegawaiId,
      nama,
      lokasi,
      pekerjaan,
      hari,
      tanggal,
      bulan,
      tahun,
      jam,
      foto0,
      tarunaId,
    } = body;

    if (!pegawaiId || !nama || !lokasi || !pekerjaan) {
      return NextResponse.json(
        { error: 'pegawaiId, nama, lokasi, dan pekerjaan wajib diisi' },
        { status: 400 }
      );
    }

    // Validate pegawaiId
    if (!isValidCuid(pegawaiId)) {
      return NextResponse.json({ error: 'pegawaiId tidak valid' }, { status: 400 });
    }

    // Sanitize string fields
    const sanitizedNama = typeof nama === 'string' ? sanitizeString(nama) : '';
    const sanitizedLokasi = typeof lokasi === 'string' ? sanitizeString(lokasi) : '';
    const sanitizedPekerjaan = typeof pekerjaan === 'string' ? sanitizeString(pekerjaan) : '';

    if (!isValidLength(sanitizedLokasi, 1, MAX_LOKASI_LENGTH)) {
      return NextResponse.json({ error: `Lokasi harus antara 1-${MAX_LOKASI_LENGTH} karakter` }, { status: 400 });
    }
    if (!isValidLength(sanitizedPekerjaan, 1, MAX_PEKERJAAN_LENGTH)) {
      return NextResponse.json({ error: `Pekerjaan harus antara 1-${MAX_PEKERJAAN_LENGTH} karakter` }, { status: 400 });
    }

    // Verify pegawai exists
    const pegawai = await db.pegawai.findUnique({ where: { id: pegawaiId } });
    if (!pegawai) {
      return NextResponse.json(
        { error: 'Pegawai tidak ditemukan' },
        { status: 404 }
      );
    }

    // If tarunaId provided, verify it exists
    if (tarunaId) {
      if (!isValidCuid(tarunaId)) {
        return NextResponse.json({ error: 'tarunaId tidak valid' }, { status: 400 });
      }
      const taruna = await db.tarunaPimpinan.findUnique({ where: { id: tarunaId } });
      if (!taruna) {
        return NextResponse.json(
          { error: 'Taruna pimpinan tidak ditemukan' },
          { status: 404 }
        );
      }
    }

    // Get current date info if not provided
    const now = new Date();
    const wibOffset = 7 * 60;
    const wibTime = new Date(now.getTime() + (wibOffset + now.getTimezoneOffset()) * 60000);
    const dayNames = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

    const laporan = await db.laporanKerja.create({
      data: {
        nama: sanitizedNama,
        lokasi: sanitizedLokasi,
        pekerjaan: sanitizedPekerjaan,
        hari: hari || dayNames[wibTime.getDay()],
        tanggal: tanggal || String(wibTime.getDate()).padStart(2, '0'),
        bulan: bulan || String(wibTime.getMonth() + 1).padStart(2, '0'),
        tahun: tahun || String(wibTime.getFullYear()),
        jam: jam || wibTime.toTimeString().slice(0, 5),
        foto0: typeof foto0 === 'string' ? foto0 : '',
        foto50: '',
        foto100: '',
        progress: 0,
        pegawaiId,
        tarunaId: tarunaId || null,
      },
      include: {
        pegawai: {
          select: {
            id: true,
            nama: true,
            jabatan: true,
          },
        },
        taruna: true,
      },
    });

    // If linked to taruna, update taruna's foto0
    if (tarunaId && foto0) {
      await db.tarunaPimpinan.update({
        where: { id: tarunaId },
        data: {
          fotoPekerjaan0: foto0,
          progress: 0,
        },
      });
    }

    return NextResponse.json({ data: laporan, message: 'Laporan kerja berhasil ditambahkan' }, { status: 201 });
  } catch (error) {
    console.error('Error creating laporan kerja:', error);
    return NextResponse.json(
      { error: 'Gagal menambahkan laporan kerja' },
      { status: 500 }
    );
  }
}

// PUT /api/laporan-kerja - Update laporan (add progress photos)
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, lokasi, pekerjaan, foto50, foto100, progress } = body;

    if (!id) {
      return NextResponse.json(
        { error: 'ID laporan wajib diisi' },
        { status: 400 }
      );
    }

    if (!isValidCuid(id)) {
      return NextResponse.json({ error: 'ID laporan tidak valid' }, { status: 400 });
    }

    // Validate progress if provided
    if (progress !== undefined && !isInRange(progress, 0, 100)) {
      return NextResponse.json({ error: 'Progress harus antara 0-100' }, { status: 400 });
    }

    // Validate lokasi if provided
    if (lokasi !== undefined) {
      if (typeof lokasi !== 'string') {
        return NextResponse.json({ error: 'Lokasi harus berupa teks' }, { status: 400 });
      }
      const sanitizedLokasi = sanitizeString(lokasi);
      if (!isValidLength(sanitizedLokasi, 1, MAX_LOKASI_LENGTH)) {
        return NextResponse.json({ error: `Lokasi harus antara 1-${MAX_LOKASI_LENGTH} karakter` }, { status: 400 });
      }
    }

    // Validate pekerjaan if provided
    if (pekerjaan !== undefined) {
      if (typeof pekerjaan !== 'string') {
        return NextResponse.json({ error: 'Pekerjaan harus berupa teks' }, { status: 400 });
      }
      const sanitizedPekerjaan = sanitizeString(pekerjaan);
      if (!isValidLength(sanitizedPekerjaan, 1, MAX_PEKERJAAN_LENGTH)) {
        return NextResponse.json({ error: `Pekerjaan harus antara 1-${MAX_PEKERJAAN_LENGTH} karakter` }, { status: 400 });
      }
    }

    const existing = await db.laporanKerja.findUnique({
      where: { id },
      include: { taruna: true },
    });

    if (!existing) {
      return NextResponse.json(
        { error: 'Laporan kerja tidak ditemukan' },
        { status: 404 }
      );
    }

    const updateData: Record<string, unknown> = {};
    if (lokasi !== undefined) updateData.lokasi = sanitizeString(lokasi);
    if (pekerjaan !== undefined) updateData.pekerjaan = sanitizeString(pekerjaan);
    if (foto50 !== undefined) updateData.foto50 = foto50;
    if (foto100 !== undefined) updateData.foto100 = foto100;
    if (progress !== undefined) updateData.progress = progress;

    const laporan = await db.laporanKerja.update({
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
        taruna: true,
      },
    });

    // If this laporan is linked to a taruna, auto-update taruna's photos and progress
    if (existing.tarunaId) {
      const tarunaUpdateData: Record<string, unknown> = {};

      if (progress === 50 && foto50) {
        tarunaUpdateData.fotoPekerjaan50 = foto50;
        tarunaUpdateData.progress = 50;
      } else if (progress === 100 && foto100) {
        tarunaUpdateData.fotoPekerjaan100 = foto100;
        tarunaUpdateData.progress = 100;
        tarunaUpdateData.status = 'Selesai';
      } else if (progress !== undefined) {
        tarunaUpdateData.progress = progress;
      }

      if (Object.keys(tarunaUpdateData).length > 0) {
        await db.tarunaPimpinan.update({
          where: { id: existing.tarunaId },
          data: tarunaUpdateData,
        });
      }
    }

    return NextResponse.json({ data: laporan, message: 'Laporan kerja berhasil diperbarui' });
  } catch (error) {
    console.error('Error updating laporan kerja:', error);
    return NextResponse.json(
      { error: 'Gagal memperbarui laporan kerja' },
      { status: 500 }
    );
  }
}

// DELETE /api/laporan-kerja - Delete laporan
export async function DELETE(request: NextRequest) {
  try {
    const body = await request.json();
    const { id } = body;

    if (!id) {
      return NextResponse.json(
        { error: 'ID laporan wajib diisi' },
        { status: 400 }
      );
    }

    if (!isValidCuid(id)) {
      return NextResponse.json({ error: 'ID laporan tidak valid' }, { status: 400 });
    }

    const existing = await db.laporanKerja.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: 'Laporan kerja tidak ditemukan' },
        { status: 404 }
      );
    }

    await db.laporanKerja.delete({ where: { id } });

    return NextResponse.json({ message: 'Laporan kerja berhasil dihapus' });
  } catch (error) {
    console.error('Error deleting laporan kerja:', error);
    return NextResponse.json(
      { error: 'Gagal menghapus laporan kerja' },
      { status: 500 }
    );
  }
}
