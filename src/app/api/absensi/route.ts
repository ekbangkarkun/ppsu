/**
 * API Route: /api/absensi
 *
 * PRODUCTION NOTE: Rate limiting middleware should be added to this route
 * to prevent abuse (e.g., check-in spam). Consider using a rate limiter
 * like `upstash/ratelimit` or a custom middleware (e.g., 30 req/min).
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { isValidCuid, isValidDate, sanitizeString } from '@/lib/validation';

// GET /api/absensi - List all absensi, filterable by pegawaiId, tanggal
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const pegawaiId = searchParams.get('pegawaiId') || '';
    const tanggal = searchParams.get('tanggal') || ''; // YYYY-MM-DD
    const page = Math.max(1, parseInt(searchParams.get('page') || '1') || 1);
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '20') || 20));

    // Validate filter params
    if (pegawaiId && !isValidCuid(pegawaiId)) {
      return NextResponse.json(
        { error: 'pegawaiId tidak valid' },
        { status: 400 }
      );
    }
    if (tanggal && !isValidDate(tanggal)) {
      return NextResponse.json(
        { error: 'Format tanggal tidak valid (YYYY-MM-DD)' },
        { status: 400 }
      );
    }

    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};
    if (pegawaiId) where.pegawaiId = pegawaiId;
    if (tanggal) where.tanggal = tanggal;

    const [absensi, total] = await Promise.all([
      db.absensi.findMany({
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
      db.absensi.count({ where }),
    ]);

    return NextResponse.json({
      data: absensi,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Error fetching absensi:', error);
    return NextResponse.json(
      { error: 'Gagal mengambil data absensi' },
      { status: 500 }
    );
  }
}

// POST /api/absensi - Create/check-in absensi
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { pegawaiId, nama, latitude, longitude, tanggal } = body;

    if (!pegawaiId || !nama) {
      return NextResponse.json(
        { error: 'pegawaiId dan nama wajib diisi' },
        { status: 400 }
      );
    }

    // Validate pegawaiId format
    if (!isValidCuid(pegawaiId)) {
      return NextResponse.json(
        { error: 'pegawaiId tidak valid' },
        { status: 400 }
      );
    }

    // Validate and sanitize nama
    if (typeof nama !== 'string') {
      return NextResponse.json(
        { error: 'Nama harus berupa teks' },
        { status: 400 }
      );
    }
    const sanitizedNama = sanitizeString(nama);

    // Validate tanggal if provided
    if (tanggal && !isValidDate(tanggal)) {
      return NextResponse.json(
        { error: 'Format tanggal tidak valid (YYYY-MM-DD)' },
        { status: 400 }
      );
    }

    // Validate lat/lng if provided
    if (latitude !== undefined && typeof latitude !== 'string') {
      return NextResponse.json({ error: 'Latitude harus berupa teks' }, { status: 400 });
    }
    if (longitude !== undefined && typeof longitude !== 'string') {
      return NextResponse.json({ error: 'Longitude harus berupa teks' }, { status: 400 });
    }

    // Verify pegawai exists
    const pegawai = await db.pegawai.findUnique({ where: { id: pegawaiId } });
    if (!pegawai) {
      return NextResponse.json(
        { error: 'Pegawai tidak ditemukan' },
        { status: 404 }
      );
    }

    // Determine today's date
    const today = tanggal || new Date().toISOString().split('T')[0]; // YYYY-MM-DD

    // Check if already checked in today
    const existingAbsensi = await db.absensi.findFirst({
      where: {
        pegawaiId,
        tanggal: today,
      },
    });

    if (existingAbsensi) {
      return NextResponse.json(
        { error: 'Sudah melakukan check-in hari ini', data: existingAbsensi },
        { status: 409 }
      );
    }

    // Get current time in WIB (UTC+7)
    const now = new Date();
    const wibOffset = 7 * 60; // 7 hours in minutes
    const wibTime = new Date(now.getTime() + (wibOffset + now.getTimezoneOffset()) * 60000);
    const jamMasuk = wibTime.toTimeString().slice(0, 5); // HH:MM

    const absensi = await db.absensi.create({
      data: {
        nama: sanitizedNama,
        jamMasuk,
        jamPulang: '',
        latitude: latitude || '',
        longitude: longitude || '',
        tanggal: today,
        pegawaiId,
      },
    });

    return NextResponse.json({ data: absensi, message: 'Check-in berhasil' }, { status: 201 });
  } catch (error) {
    console.error('Error creating absensi:', error);
    return NextResponse.json(
      { error: 'Gagal melakukan check-in' },
      { status: 500 }
    );
  }
}

// PUT /api/absensi - Update/check-out absensi
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, jamPulang, latitude, longitude } = body;

    if (!id) {
      return NextResponse.json(
        { error: 'ID absensi wajib diisi' },
        { status: 400 }
      );
    }

    if (!isValidCuid(id)) {
      return NextResponse.json(
        { error: 'ID absensi tidak valid' },
        { status: 400 }
      );
    }

    // Validate lat/lng if provided
    if (latitude !== undefined && typeof latitude !== 'string') {
      return NextResponse.json({ error: 'Latitude harus berupa teks' }, { status: 400 });
    }
    if (longitude !== undefined && typeof longitude !== 'string') {
      return NextResponse.json({ error: 'Longitude harus berupa teks' }, { status: 400 });
    }

    const existing = await db.absensi.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: 'Data absensi tidak ditemukan' },
        { status: 404 }
      );
    }

    if (existing.jamPulang) {
      return NextResponse.json(
        { error: 'Sudah melakukan check-out' },
        { status: 409 }
      );
    }

    // Get current time in WIB (UTC+7)
    const now = new Date();
    const wibOffset = 7 * 60;
    const wibTime = new Date(now.getTime() + (wibOffset + now.getTimezoneOffset()) * 60000);
    const checkoutTime = jamPulang || wibTime.toTimeString().slice(0, 5);

    const updateData: Record<string, unknown> = {
      jamPulang: checkoutTime,
    };
    if (latitude !== undefined) updateData.latitude = latitude;
    if (longitude !== undefined) updateData.longitude = longitude;

    const absensi = await db.absensi.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({ data: absensi, message: 'Check-out berhasil' });
  } catch (error) {
    console.error('Error updating absensi:', error);
    return NextResponse.json(
      { error: 'Gagal melakukan check-out' },
      { status: 500 }
    );
  }
}
