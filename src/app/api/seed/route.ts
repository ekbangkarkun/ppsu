import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

// Helper: Get WIB date info
function getWibDateInfo() {
  const now = new Date();
  const wibOffset = 7 * 60;
  const wibTime = new Date(now.getTime() + (wibOffset + now.getTimezoneOffset()) * 60000);
  const dayNames = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  return {
    year: wibTime.getFullYear(),
    month: wibTime.getMonth() + 1,
    day: wibTime.getDate(),
    dayName: dayNames[wibTime.getDay()],
    timeStr: wibTime.toTimeString().slice(0, 5),
    dateStr: `${wibTime.getFullYear()}-${String(wibTime.getMonth() + 1).padStart(2, '0')}-${String(wibTime.getDate()).padStart(2, '0')}`,
    dateDMY: `${String(wibTime.getDate()).padStart(2, '0')}/${String(wibTime.getMonth() + 1).padStart(2, '0')}/${wibTime.getFullYear()}`,
  };
}

// Helper: Get days in month
function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

// Helper: Get shift for group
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

// POST /api/seed - Seed the database with sample data
export async function POST() {
  try {
    const wib = getWibDateInfo();

    // Clear existing data in correct order (respecting foreign keys)
    await db.laporanKerja.deleteMany();
    await db.tarunaPimpinan.deleteMany();
    await db.cuti.deleteMany();
    await db.absensi.deleteMany();
    await db.jadwalKerja.deleteMany();
    await db.pegawai.deleteMany();

    // 1. Create 12 Pegawai with realistic Indonesian names
    const pegawaiData = [
      { nama: 'Budi Santoso', email: 'budi.santoso@ekbang.go.id', password: 'password123', telepon: '081234567801', jabatan: 'Kasi Ekbang', groupKerja: 'Reguler 1', role: 'admin', sisaCuti: 10 },
      { nama: 'Siti Rahayu', email: 'siti.rahayu@ekbang.go.id', password: 'password123', telepon: '081234567802', jabatan: 'Kasi Ekbang', groupKerja: 'Reguler 1', role: 'pimpinan', sisaCuti: 12 },
      { nama: 'Ahmad Hidayat', email: 'ahmad.hidayat@ekbang.go.id', password: 'password123', telepon: '081234567803', jabatan: 'PPSU/PJLP', groupKerja: 'Reguler 1', role: 'pegawai', sisaCuti: 11 },
      { nama: 'Dewi Lestari', email: 'dewi.lestari@ekbang.go.id', password: 'password123', telepon: '081234567804', jabatan: 'PPSU/PJLP', groupKerja: 'Reguler 2', role: 'pegawai', sisaCuti: 12 },
      { nama: 'Rizky Pratama', email: 'rizky.pratama@ekbang.go.id', password: 'password123', telepon: '081234567805', jabatan: 'PPSU/PJLP', groupKerja: 'Reguler 2', role: 'pegawai', sisaCuti: 9 },
      { nama: 'Nurul Fadilah', email: 'nurul.fadilah@ekbang.go.id', password: 'password123', telepon: '081234567806', jabatan: 'PPSU/PJLP', groupKerja: 'Reguler 3', role: 'pegawai', sisaCuti: 12 },
      { nama: 'Eko Prasetyo', email: 'eko.prasetyo@ekbang.go.id', password: 'password123', telepon: '081234567807', jabatan: 'PPSU/PJLP', groupKerja: 'Reguler 3', role: 'pegawai', sisaCuti: 8 },
      { nama: 'Rina Wulandari', email: 'rina.wulandari@ekbang.go.id', password: 'password123', telepon: '081234567808', jabatan: 'Admin', groupKerja: 'Admin CS & Driver', role: 'pegawai', sisaCuti: 12 },
      { nama: 'Hendra Gunawan', email: 'hendra.gunawan@ekbang.go.id', password: 'password123', telepon: '081234567809', jabatan: 'PPSU/PJLP', groupKerja: 'Admin CS & Driver', role: 'pegawai', sisaCuti: 10 },
      { nama: 'Yuni Astuti', email: 'yuni.astuti@ekbang.go.id', password: 'password123', telepon: '081234567810', jabatan: 'PPSU/PJLP', groupKerja: 'Jalur', role: 'pegawai', sisaCuti: 12 },
      { nama: 'Agus Setiawan', email: 'agus.setiawan@ekbang.go.id', password: 'password123', telepon: '081234567811', jabatan: 'PPSU/PJLP', groupKerja: 'Jalur', role: 'pegawai', sisaCuti: 10 },
      { nama: 'Fitri Handayani', email: 'fitri.handayani@ekbang.go.id', password: 'password123', telepon: '081234567812', jabatan: 'PPSU/PJLP', groupKerja: 'PK', role: 'pegawai', sisaCuti: 12 },
    ];

    const pegawaiList = await Promise.all(
      pegawaiData.map((data) =>
        db.pegawai.create({ data })
      )
    );

    // 2. Generate current month schedules for each pegawai
    const daysInMonth = getDaysInMonth(wib.year, wib.month);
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
        const date = new Date(wib.year, wib.month - 1, day);
        const isSunday = date.getDay() === 0;
        const weekOfMonth = Math.ceil(day / 7);
        const shift = getShiftForGroup(pegawai.groupKerja, weekOfMonth);

        jadwalData.push({
          nama: pegawai.nama,
          group: pegawai.groupKerja,
          shift,
          tahun: wib.year,
          bulan: wib.month,
          tanggal: day,
          status: isSunday ? 'Libur' : 'Masuk',
          pegawaiId: pegawai.id,
        });
      }
    }

    await db.jadwalKerja.createMany({ data: jadwalData });

    // 3. Create attendance records for today (for some pegawai)
    const absensiData = [
      { pegawaiIdx: 0, jamMasuk: '07:45', latitude: '-6.2088', longitude: '106.8456' },
      { pegawaiIdx: 1, jamMasuk: '07:50', latitude: '-6.2090', longitude: '106.8458' },
      { pegawaiIdx: 2, jamMasuk: '08:00', latitude: '-6.2085', longitude: '106.8460' },
      { pegawaiIdx: 3, jamMasuk: '14:05', latitude: '-6.2092', longitude: '106.8455' }, // Siang shift
      { pegawaiIdx: 4, jamMasuk: '14:10', latitude: '-6.2089', longitude: '106.8462' }, // Siang shift
      { pegawaiIdx: 6, jamMasuk: '22:00', latitude: '-6.2091', longitude: '106.8459' }, // Malam shift
      { pegawaiIdx: 7, jamMasuk: '22:05', latitude: '-6.2087', longitude: '106.8461' }, // Malam shift
    ];

    const absensiList = await Promise.all(
      absensiData.map((data) =>
        db.absensi.create({
          data: {
            nama: pegawaiList[data.pegawaiIdx].nama,
            jamMasuk: data.jamMasuk,
            jamPulang: '', // Still working
            latitude: data.latitude,
            longitude: data.longitude,
            tanggal: wib.dateStr,
            pegawaiId: pegawaiList[data.pegawaiIdx].id,
          },
        })
      )
    );

    // 4. Create some work reports
    const laporanData = [
      {
        pegawaiIdx: 0,
        lokasi: 'Kantor Pusat Ekbang',
        pekerjaan: 'Monitoring proyek pembangunan jalan Desa Sukamaju',
        progress: 0,
      },
      {
        pegawaiIdx: 1,
        lokasi: 'Kecamatan Cilandak',
        pekerjaan: 'Verifikasi data pembangunan irigasi',
        progress: 50,
      },
      {
        pegawaiIdx: 2,
        lokasi: 'Kelurahan Lebak Bulus',
        pekerjaan: 'Inspeksi lapangan proyek drainase',
        progress: 100,
      },
      {
        pegawaiIdx: 4,
        lokasi: 'Kecamatan Pesanggrahan',
        pekerjaan: 'Koordination meeting pembangunan pasar',
        progress: 0,
      },
      {
        pegawaiIdx: 6,
        lokasi: 'Kantor Pusat Ekbang',
        pekerjaan: 'Pengawasan proyek malam - jembatan Kali Deres',
        progress: 50,
      },
    ];

    const laporanList = await Promise.all(
      laporanData.map((data) =>
        db.laporanKerja.create({
          data: {
            nama: pegawaiList[data.pegawaiIdx].nama,
            lokasi: data.lokasi,
            pekerjaan: data.pekerjaan,
            hari: wib.dayName,
            tanggal: String(wib.day).padStart(2, '0'),
            bulan: String(wib.month).padStart(2, '0'),
            tahun: String(wib.year),
            jam: data.progress === 100 ? '14:30' : data.progress === 50 ? '11:00' : wib.timeStr,
            foto0: data.progress >= 0 ? 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk' : '',
            foto50: data.progress >= 50 ? 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNl' : '',
            foto100: data.progress >= 100 ? 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNm' : '',
            progress: data.progress,
            pegawaiId: pegawaiList[data.pegawaiIdx].id,
          },
        })
      )
    );

    // 5. Create leave requests (some pending, some approved)
    const cutiData = [
      {
        pegawaiIdx: 2,
        tanggalMulai: `${wib.year}-${String(wib.month + 1 > 12 ? 1 : wib.month + 1).padStart(2, '0')}-10`,
        tanggalBerakhir: `${wib.year}-${String(wib.month + 1 > 12 ? 1 : wib.month + 1).padStart(2, '0')}-12`,
        alasan: 'Acara keluarga di kampung halaman',
        status: 'Pending' as const,
      },
      {
        pegawaiIdx: 4,
        tanggalMulai: `${wib.year}-${String(wib.month + 1 > 12 ? 1 : wib.month + 1).padStart(2, '0')}-15`,
        tanggalBerakhir: `${wib.year}-${String(wib.month + 1 > 12 ? 1 : wib.month + 1).padStart(2, '0')}-16`,
        alasan: 'Sakit - perlu istirahat',
        status: 'Pending' as const,
      },
      {
        pegawaiIdx: 8,
        tanggalMulai: (() => {
          // A past date for approved leave
          const pastDay = Math.max(1, wib.day - 5);
          return `${wib.year}-${String(wib.month).padStart(2, '0')}-${String(pastDay).padStart(2, '0')}`;
        })(),
        tanggalBerakhir: (() => {
          const pastDay = Math.max(1, wib.day - 3);
          return `${wib.year}-${String(wib.month).padStart(2, '0')}-${String(pastDay).padStart(2, '0')}`;
        })(),
        alasan: 'Liburan keluarga',
        status: 'Disetujui' as const,
        sisaCutiOverride: 8,
      },
      {
        pegawaiIdx: 5,
        tanggalMulai: (() => {
          const pastDay = Math.max(1, wib.day - 10);
          return `${wib.year}-${String(wib.month).padStart(2, '0')}-${String(pastDay).padStart(2, '0')}`;
        })(),
        tanggalBerakhir: (() => {
          const pastDay = Math.max(1, wib.day - 9);
          return `${wib.year}-${String(wib.month).padStart(2, '0')}-${String(pastDay).padStart(2, '0')}`;
        })(),
        alasan: 'Urusan pribadi',
        status: 'Disetujui' as const,
        sisaCutiOverride: 11,
      },
    ];

    const cutiList = await Promise.all(
      cutiData.map((data) =>
        db.cuti.create({
          data: {
            nama: pegawaiList[data.pegawaiIdx].nama,
            tanggalMulai: data.tanggalMulai,
            tanggalBerakhir: data.tanggalBerakhir,
            alasan: data.alasan,
            sisaCuti: data.sisaCutiOverride ?? pegawaiList[data.pegawaiIdx].sisaCuti,
            status: data.status,
            pegawaiId: pegawaiList[data.pegawaiIdx].id,
          },
        })
      )
    );

    // 6. Create Taruna Pimpinan assignments
    const monthStart = `${wib.year}-${String(wib.month).padStart(2, '0')}-01`;
    const monthEnd = `${wib.year}-${String(wib.month).padStart(2, '0')}-${String(getDaysInMonth(wib.year, wib.month)).padStart(2, '0')}`;
    const twoWeeksLater = (() => {
      const startDate = new Date(wib.year, wib.month - 1, 1);
      const endDate = new Date(startDate.getTime() + 14 * 24 * 60 * 60 * 1000);
      return `${endDate.getFullYear()}-${String(endDate.getMonth() + 1).padStart(2, '0')}-${String(endDate.getDate()).padStart(2, '0')}`;
    })();

    const tarunaData = [
      {
        pegawaiIdx: 0,
        namaTaruna: 'Taruna Jalan Raya Cilandak',
        jenisTaruna: 'Terjadwal',
        lokasi: 'Jl. Raya Cilandak No. 45',
        tanggalMulai: monthStart,
        tanggalBerakhir: monthEnd,
        progress: 0,
      },
      {
        pegawaiIdx: 3,
        namaTaruna: 'Taruna Darurat Saluran Irigasi',
        jenisTaruna: 'Mendesak',
        lokasi: 'Saluran Irigasi Kec. Pesanggrahan',
        tanggalMulai: monthStart,
        tanggalBerakhir: twoWeeksLater,
        progress: 50,
      },
      {
        pegawaiIdx: 6,
        namaTaruna: 'Taruna Jembatan Kali Deres',
        jenisTaruna: 'Terjadwal',
        lokasi: 'Jembatan Kali Deres Km 12',
        tanggalMulai: monthStart,
        tanggalBerakhir: monthEnd,
        progress: 0,
      },
    ];

    const tarunaList = await Promise.all(
      tarunaData.map((data) =>
        db.tarunaPimpinan.create({
          data: {
            namaTaruna: data.namaTaruna,
            jenisTaruna: data.jenisTaruna,
            pegawaiNama: pegawaiList[data.pegawaiIdx].nama,
            lokasi: data.lokasi,
            tanggalMulai: data.tanggalMulai,
            tanggalBerakhir: data.tanggalBerakhir,
            tanggalBulanTahun: wib.dateDMY,
            fotoPekerjaan0: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk',
            fotoPekerjaan50: data.progress >= 50 ? 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNl' : '',
            fotoPekerjaan100: '',
            progress: data.progress,
            status: data.progress === 100 ? 'Selesai' : 'Aktif',
            pegawaiId: pegawaiList[data.pegawaiIdx].id,
          },
        })
      )
    );

    // Link some laporan to taruna
    if (laporanList[0] && tarunaList[0]) {
      await db.laporanKerja.update({
        where: { id: laporanList[0].id },
        data: { tarunaId: tarunaList[0].id },
      });
    }
    if (laporanList[4] && tarunaList[2]) {
      await db.laporanKerja.update({
        where: { id: laporanList[4].id },
        data: { tarunaId: tarunaList[2].id },
      });
    }

    return NextResponse.json({
      data: {
        pegawai: pegawaiList.length,
        jadwalKerja: jadwalData.length,
        absensi: absensiList.length,
        laporanKerja: laporanList.length,
        cuti: cutiList.length,
        tarunaPimpinan: tarunaList.length,
      },
      message: 'Database berhasil di-seed dengan data sample',
    }, { status: 201 });
  } catch (error) {
    console.error('Error seeding database:', error);
    return NextResponse.json(
      { error: 'Gagal melakukan seed database', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
