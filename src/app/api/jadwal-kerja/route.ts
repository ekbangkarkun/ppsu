/**
 * API Route: /api/jadwal-kerja
 *
 * PRODUCTION NOTE: Rate limiting middleware should be added to this route
 * to prevent abuse (e.g., mass schedule generation). Consider using a rate
 * limiter like `upstash/ratelimit` or a custom middleware (e.g., 20 req/min).
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import {
  isValidCuid,
  sanitizeString,
  isInRange,
  isOneOf,
} from '@/lib/validation';

const VALID_SHIFTS = ['Pagi', 'Siang', 'Sore', 'Malam'] as const;
const VALID_STATUSES = ['Masuk', 'Libur', 'Cuti'] as const;
const VALID_GROUPS = ['Reguler 1', 'Reguler 2', 'Reguler 3', 'Admin CS & Driver', 'Jalur', 'PK'] as const;

// Helper: Get day name in Indonesian
function getHariIndonesia(date: Date): string {
  const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  return days[date.getDay()];
}

// Helper: Get number of days in a month
function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

// Helper: Determine shift based on group rotation
// Reguler 1 & 2: Pagi-Siang (morning-to-afternoon)
// Reguler 3: Sore-Malam (evening-to-night)
// Admin CS & Driver, Jalur, PK: Pagi (fixed morning shift)
function getShiftForGroup(group: string, weekOfMonth: number): string {
  const isOddWeek = weekOfMonth % 2 === 1;
  switch (group) {
    case 'Reguler 1':
      return isOddWeek ? 'Pagi' : 'Siang';
    case 'Reguler 2':
      return isOddWeek ? 'Siang' : 'Pagi';
    case 'Reguler 3':
      return isOddWeek ? 'Sore' : 'Malam';
    case 'Admin CS & Driver':
    case 'Jalur':
    case 'PK':
      return 'Pagi';
    default:
      return 'Pagi';
  }
}

// GET /api/jadwal-kerja - List jadwal kerja, filterable
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const pegawaiId = searchParams.get('pegawaiId') || '';
    const tahun = searchParams.get('tahun') || '';
    const bulan = searchParams.get('bulan') || '';
    const group = searchParams.get('group') || '';
    const shift = searchParams.get('shift') || '';
    const status = searchParams.get('status') || '';
    const page = Math.max(1, parseInt(searchParams.get('page') || '1') || 1);
    const limit = Math.min(500, Math.max(1, parseInt(searchParams.get('limit') || '31') || 31));

    // Validate filter params
    if (pegawaiId && !isValidCuid(pegawaiId)) {
      return NextResponse.json({ error: 'pegawaiId tidak valid' }, { status: 400 });
    }
    if (tahun && !isInRange(parseInt(tahun), 2020, 2100)) {
      return NextResponse.json({ error: 'Tahun tidak valid (2020-2100)' }, { status: 400 });
    }
    if (bulan && !isInRange(parseInt(bulan), 1, 12)) {
      return NextResponse.json({ error: 'Bulan tidak valid (1-12)' }, { status: 400 });
    }
    if (group && !isOneOf(group, VALID_GROUPS)) {
      return NextResponse.json({ error: `Group tidak valid (${VALID_GROUPS.join('/')})` }, { status: 400 });
    }
    if (shift && !isOneOf(shift, VALID_SHIFTS)) {
      return NextResponse.json({ error: 'Shift tidak valid (Pagi/Siang/Sore/Malam)' }, { status: 400 });
    }
    if (status && !isOneOf(status, VALID_STATUSES)) {
      return NextResponse.json({ error: 'Status tidak valid (Masuk/Libur/Cuti)' }, { status: 400 });
    }

    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};
    if (pegawaiId) where.pegawaiId = pegawaiId;
    if (tahun) where.tahun = parseInt(tahun);
    if (bulan) where.bulan = parseInt(bulan);
    if (group) where.group = group;
    if (shift) where.shift = shift;
    if (status) where.status = status;

    const [jadwal, total] = await Promise.all([
      db.jadwalKerja.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ tahun: 'asc' }, { bulan: 'asc' }, { tanggal: 'asc' }],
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
      db.jadwalKerja.count({ where }),
    ]);

    return NextResponse.json({
      data: jadwal,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Error fetching jadwal kerja:', error);
    return NextResponse.json(
      { error: 'Gagal mengambil data jadwal kerja' },
      { status: 500 }
    );
  }
}

// POST /api/jadwal-kerja - Create single jadwal or generate schedule
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action } = body;

    // If action is 'generate', auto-generate schedule for a month
    if (action === 'generate') {
      return await generateSchedule(body);
    }

    // Otherwise, create a single jadwal entry
    return await createSingleJadwal(body);
  } catch (error) {
    console.error('Error creating jadwal kerja:', error);
    return NextResponse.json(
      { error: 'Gagal membuat jadwal kerja' },
      { status: 500 }
    );
  }
}

// Create a single jadwal entry
async function createSingleJadwal(body: Record<string, unknown>) {
  const { pegawaiId, nama, group, shift, tahun, bulan, tanggal, status } = body;

  if (!pegawaiId || !nama || !tahun || !bulan || !tanggal) {
    return NextResponse.json(
      { error: 'pegawaiId, nama, tahun, bulan, dan tanggal wajib diisi' },
      { status: 400 }
    );
  }

  // Validate pegawaiId
  if (!isValidCuid(pegawaiId as string)) {
    return NextResponse.json({ error: 'pegawaiId tidak valid' }, { status: 400 });
  }

  // Validate tahun/bulan/tanggal ranges
  if (!isInRange(tahun as number, 2020, 2100)) {
    return NextResponse.json({ error: 'Tahun tidak valid (2020-2100)' }, { status: 400 });
  }
  if (!isInRange(bulan as number, 1, 12)) {
    return NextResponse.json({ error: 'Bulan tidak valid (1-12)' }, { status: 400 });
  }
  if (!isInRange(tanggal as number, 1, 31)) {
    return NextResponse.json({ error: 'Tanggal tidak valid (1-31)' }, { status: 400 });
  }

  // Validate shift/status if provided
  if (shift && !isOneOf(shift as string, VALID_SHIFTS)) {
    return NextResponse.json({ error: 'Shift tidak valid (Pagi/Siang/Sore/Malam)' }, { status: 400 });
  }
  if (status && !isOneOf(status as string, VALID_STATUSES)) {
    return NextResponse.json({ error: 'Status tidak valid (Masuk/Libur/Cuti)' }, { status: 400 });
  }

  // Verify pegawai exists
  const pegawai = await db.pegawai.findUnique({ where: { id: pegawaiId as string } });
  if (!pegawai) {
    return NextResponse.json(
      { error: 'Pegawai tidak ditemukan' },
      { status: 404 }
    );
  }

  // Check for duplicate
  const existing = await db.jadwalKerja.findFirst({
    where: {
      pegawaiId: pegawaiId as string,
      tahun: tahun as number,
      bulan: bulan as number,
      tanggal: tanggal as number,
    },
  });

  if (existing) {
    return NextResponse.json(
      { error: 'Jadwal untuk tanggal ini sudah ada', data: existing },
      { status: 409 }
    );
  }

  const jadwal = await db.jadwalKerja.create({
    data: {
      nama: sanitizeString(nama as string),
      group: (group as string) || pegawai.groupKerja,
      shift: (shift as string) || 'Pagi',
      tahun: tahun as number,
      bulan: bulan as number,
      tanggal: tanggal as number,
      status: (status as string) || 'Masuk',
      pegawaiId: pegawaiId as string,
    },
  });

  return NextResponse.json({ data: jadwal, message: 'Jadwal berhasil ditambahkan' }, { status: 201 });
}

// Auto-generate schedule for a month
async function generateSchedule(body: Record<string, unknown>) {
  const { tahun, bulan, group } = body;

  if (!tahun || !bulan) {
    return NextResponse.json(
      { error: 'Tahun dan bulan wajib diisi untuk generate jadwal' },
      { status: 400 }
    );
  }

  // Validate tahun/bulan ranges
  if (!isInRange(tahun as number, 2020, 2100)) {
    return NextResponse.json({ error: 'Tahun tidak valid (2020-2100)' }, { status: 400 });
  }
  if (!isInRange(bulan as number, 1, 12)) {
    return NextResponse.json({ error: 'Bulan tidak valid (1-12)' }, { status: 400 });
  }

  const year = tahun as number;
  const month = bulan as number;
  const targetGroup = (group as string) || '';

  if (targetGroup && !isOneOf(targetGroup, VALID_GROUPS)) {
    return NextResponse.json({ error: `Group tidak valid (${VALID_GROUPS.join('/')})` }, { status: 400 });
  }

  // Get all pegawai (optionally filtered by group)
  const where: Record<string, unknown> = {};
  if (targetGroup) where.groupKerja = targetGroup;

  const pegawaiList = await db.pegawai.findMany({ where });

  if (pegawaiList.length === 0) {
    return NextResponse.json(
      { error: 'Tidak ada pegawai untuk di-generate jadwal' },
      { status: 404 }
    );
  }

  // Delete existing schedules for the specified month/year/group
  const existingSchedules = await db.jadwalKerja.findMany({
    where: {
      tahun: year,
      bulan: month,
      ...(targetGroup ? { group: targetGroup } : {}),
    },
    select: { id: true },
  });

  if (existingSchedules.length > 0) {
    await db.jadwalKerja.deleteMany({
      where: {
        id: { in: existingSchedules.map((s) => s.id) },
      },
    });
  }

  const daysInMonth = getDaysInMonth(year, month);
  const jadwalData: Array<{
    nama: string;
    group: string;
    shift: string;
    tahun: number;
    bulan: number;
    tanggal: number;
    status: string;
    pegawaiId: string;
  }> = [];

  for (const pegawai of pegawaiList) {
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month - 1, day);
      const dayOfWeek = date.getDay();
      const isSunday = dayOfWeek === 0;

      // Calculate week of month (1-based)
      const weekOfMonth = Math.ceil(day / 7);
      const shift = getShiftForGroup(pegawai.groupKerja, weekOfMonth);

      jadwalData.push({
        nama: pegawai.nama,
        group: pegawai.groupKerja,
        shift,
        tahun: year,
        bulan: month,
        tanggal: day,
        status: isSunday ? 'Libur' : 'Masuk',
        pegawaiId: pegawai.id,
      });
    }
  }

  // Batch create all schedules
  const result = await db.jadwalKerja.createMany({
    data: jadwalData,
  });

  return NextResponse.json({
    data: {
      generated: result.count,
      pegawaiCount: pegawaiList.length,
      daysInMonth,
    },
    message: `Berhasil generate ${result.count} jadwal kerja untuk ${pegawaiList.length} pegawai`,
  }, { status: 201 });
}

// DELETE /api/jadwal-kerja - Delete jadwal
export async function DELETE(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, tahun, bulan, group } = body;

    if (id) {
      // Validate id
      if (!isValidCuid(id)) {
        return NextResponse.json({ error: 'ID jadwal tidak valid' }, { status: 400 });
      }

      const existing = await db.jadwalKerja.findUnique({ where: { id } });
      if (!existing) {
        return NextResponse.json(
          { error: 'Jadwal tidak ditemukan' },
          { status: 404 }
        );
      }
      await db.jadwalKerja.delete({ where: { id } });
      return NextResponse.json({ message: 'Jadwal berhasil dihapus' });
    }

    // Delete by filters (bulk delete)
    if (tahun && bulan) {
      // Validate tahun/bulan
      if (!isInRange(tahun as number, 2020, 2100)) {
        return NextResponse.json({ error: 'Tahun tidak valid (2020-2100)' }, { status: 400 });
      }
      if (!isInRange(bulan as number, 1, 12)) {
        return NextResponse.json({ error: 'Bulan tidak valid (1-12)' }, { status: 400 });
      }
      if (group && !isOneOf(group as string, VALID_GROUPS)) {
        return NextResponse.json({ error: `Group tidak valid (${VALID_GROUPS.join('/')})` }, { status: 400 });
      }

      const where: Record<string, unknown> = {
        tahun,
        bulan,
      };
      if (group) where.group = group;

      const result = await db.jadwalKerja.deleteMany({ where });
      return NextResponse.json({
        message: `${result.count} jadwal berhasil dihapus`,
      });
    }

    return NextResponse.json(
      { error: 'ID atau filter (tahun, bulan) wajib diisi' },
      { status: 400 }
    );
  } catch (error) {
    console.error('Error deleting jadwal kerja:', error);
    return NextResponse.json(
      { error: 'Gagal menghapus jadwal kerja' },
      { status: 500 }
    );
  }
}
