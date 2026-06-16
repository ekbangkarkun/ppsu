import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/dashboard - Return dashboard stats
export async function GET() {
  try {
    // Get today's date in WIB
    const now = new Date();
    const wibOffset = 7 * 60;
    const wibTime = new Date(now.getTime() + (wibOffset + now.getTimezoneOffset()) * 60000);
    const today = `${wibTime.getFullYear()}-${String(wibTime.getMonth() + 1).padStart(2, '0')}-${String(wibTime.getDate()).padStart(2, '0')}`;
    const currentMonth = wibTime.getMonth() + 1;
    const currentYear = wibTime.getFullYear();

    // Run all queries in parallel for performance
    const [
      totalPegawai,
      pegawaiByJabatan,
      pegawaiByGroup,
      hadirHariIni,
      belumCheckOut,
      totalCutiPending,
      totalCutiDisetujui,
      totalCutiDitolak,
      laporanHariIni,
      laporanByProgress,
      totalTarunaAktif,
      totalTarunaSelesai,
      jadwalHariIni,
      recentAbsensi,
      recentCuti,
      recentLaporan,
    ] = await Promise.all([
      // Total pegawai
      db.pegawai.count(),

      // Pegawai by jabatan
      db.pegawai.groupBy({
        by: ['jabatan'],
        _count: { jabatan: true },
      }),

      // Pegawai by group kerja
      db.pegawai.groupBy({
        by: ['groupKerja'],
        _count: { groupKerja: true },
      }),

      // Hadir hari ini (those who checked in today)
      db.absensi.count({
        where: { tanggal: today },
      }),

      // Belum check out hari ini
      db.absensi.count({
        where: {
          tanggal: today,
          jamPulang: '',
        },
      }),

      // Total cuti pending
      db.cuti.count({
        where: { status: 'Pending' },
      }),

      // Total cuti disetujui
      db.cuti.count({
        where: { status: 'Disetujui' },
      }),

      // Total cuti ditolak
      db.cuti.count({
        where: { status: 'Ditolak' },
      }),

      // Laporan kerja hari ini
      db.laporanKerja.count({
        where: {
          tanggal: String(wibTime.getDate()).padStart(2, '0'),
          bulan: String(currentMonth).padStart(2, '0'),
          tahun: String(currentYear),
        },
      }),

      // Laporan by progress
      db.laporanKerja.groupBy({
        by: ['progress'],
        _count: { progress: true },
      }),

      // Total taruna aktif
      db.tarunaPimpinan.count({
        where: { status: 'Aktif' },
      }),

      // Total taruna selesai
      db.tarunaPimpinan.count({
        where: { status: 'Selesai' },
      }),

      // Jadwal kerja hari ini
      db.jadwalKerja.count({
        where: {
          tahun: currentYear,
          bulan: currentMonth,
          tanggal: wibTime.getDate(),
          status: 'Masuk',
        },
      }),

      // Recent absensi (last 10)
      db.absensi.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: {
          pegawai: {
            select: {
              nama: true,
              jabatan: true,
              groupKerja: true,
            },
          },
        },
      }),

      // Recent cuti (last 5)
      db.cuti.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: {
          pegawai: {
            select: {
              nama: true,
              jabatan: true,
            },
          },
        },
      }),

      // Recent laporan (last 5)
      db.laporanKerja.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: {
          pegawai: {
            select: {
              nama: true,
              jabatan: true,
            },
          },
        },
      }),
    ]);

    // Calculate attendance percentage
    const attendancePercentage = totalPegawai > 0
      ? Math.round((hadirHariIni / totalPegawai) * 100)
      : 0;

    // Format laporan by progress
    const laporanProgress = {
      baru: laporanByProgress.find((l) => l.progress === 0)?._count.progress || 0,
      setengah: laporanByProgress.find((l) => l.progress === 50)?._count.progress || 0,
      selesai: laporanByProgress.find((l) => l.progress === 100)?._count.progress || 0,
    };

    // Format pegawai by group
    const groupStats = pegawaiByGroup.map((g) => ({
      group: g.groupKerja,
      count: g._count.groupKerja,
    }));

    // Format pegawai by jabatan
    const jabatanStats = pegawaiByJabatan.map((j) => ({
      jabatan: j.jabatan,
      count: j._count.jabatan,
    }));

    return NextResponse.json({
      data: {
        // Summary stats
        totalPegawai,
        hadirHariIni,
        belumCheckOut,
        attendancePercentage,
        jadwalHariIni,

        // Cuti stats
        cuti: {
          pending: totalCutiPending,
          disetujui: totalCutiDisetujui,
          ditolak: totalCutiDitolak,
        },

        // Laporan stats
        laporan: {
          hariIni: laporanHariIni,
          progress: laporanProgress,
        },

        // Taruna stats
        taruna: {
          aktif: totalTarunaAktif,
          selesai: totalTarunaSelesai,
        },

        // Distribution stats
        pegawaiByGroup: groupStats,
        pegawaiByJabatan: jabatanStats,

        // Recent activity
        recentAbsensi,
        recentCuti,
        recentLaporan,

        // Meta
        today,
      },
    });
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    return NextResponse.json(
      { error: 'Gagal mengambil data dashboard' },
      { status: 500 }
    );
  }
}
