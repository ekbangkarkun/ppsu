'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Clock, MapPin, Calendar, FileText, Plane, Shield,
  CheckCircle2, LogOut, Loader2, Plus, Camera,
  ChevronLeft, ChevronRight, X, Upload, Eye, Bell, AlertTriangle,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { toast } from 'sonner';
import {
  getTodayString, getWibNow, fileToBase64,
  getStatusBadgeClass, getProgressColor, getProgressLabel, formatDate,
} from './shared/export-helpers';

interface Pegawai {
  id: string;
  nama: string;
  email: string;
  telepon: string;
  jabatan: string;
  groupKerja: string;
  sisaCuti: number;
  sisaSakit: number;
  profilPict: string;
  role: string;
}

interface Absensi {
  id: string;
  nama: string;
  jamMasuk: string;
  jamPulang: string;
  latitude: string;
  longitude: string;
  tanggal: string;
  pegawaiId: string;
}

interface JadwalKerja {
  id: string;
  nama: string;
  group: string;
  shift: string;
  tahun: number;
  bulan: number;
  tanggal: number;
  status: string;
}

interface LaporanKerja {
  id: string;
  nama: string;
  lokasi: string;
  pekerjaan: string;
  hari: string;
  tanggal: string;
  bulan: string;
  tahun: string;
  jam: string;
  foto0: string;
  foto50: string;
  foto100: string;
  progress: number;
  pegawaiId: string;
  tarunaId: string | null;
  taruna?: { id: string; namaTaruna: string; jenisTaruna: string };
}

interface Cuti {
  id: string;
  nama: string;
  tanggalMulai: string;
  tanggalBerakhir: string;
  alasan: string;
  sisaCuti: number;
  status: string;
  pegawaiId: string;
}

interface TarunaPimpinan {
  id: string;
  namaTaruna: string;
  jenisTaruna: string;
  pegawaiNama: string;
  tanggalBulanTahun: string;
  fotoPekerjaan0: string;
  fotoPekerjaan50: string;
  fotoPekerjaan100: string;
  progress: number;
  status: string;
  pegawaiId: string;
  laporanKerja?: { id: string; pekerjaan: string; progress: number }[];
}

type TabType = 'absensi' | 'jadwal' | 'laporan' | 'cuti' | 'taruna' | 'sakit';

interface EmployeeViewProps {
  pegawai: Pegawai;
  onProfilPictUpdate?: (updatedPegawai: Pegawai) => void;
}

const HARI_NAMES = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

const APEL_GROUPS = ['Reguler 2', 'Admin CS & Driver', 'Jalur'];

const tabItems: { key: TabType; label: string; icon: React.ReactNode }[] = [
  { key: 'absensi', label: 'Absensi', icon: <Clock className="w-5 h-5" /> },
  { key: 'jadwal', label: 'Jadwal', icon: <Calendar className="w-5 h-5" /> },
  { key: 'laporan', label: 'Laporan', icon: <FileText className="w-5 h-5" /> },
  { key: 'cuti', label: 'Cuti', icon: <Plane className="w-5 h-5" /> },
  { key: 'sakit', label: 'Sakit', icon: <AlertTriangle className="w-5 h-5" /> },
  { key: 'taruna', label: 'Taruna', icon: <Shield className="w-5 h-5" /> },
];

export function EmployeeView({ pegawai, onProfilPictUpdate }: EmployeeViewProps) {
  const [activeTab, setActiveTab] = useState<TabType>('absensi');
  const [showProfileDialog, setShowProfileDialog] = useState(false);

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((w) => w[0])
      .filter(Boolean)
      .slice(0, 2)
      .join('')
      .toUpperCase();
  };

  return (
    <div className="flex flex-col md:flex-row min-h-[calc(100vh-120px)]">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex flex-col w-56 bg-white border-r p-4 gap-1 no-print">
        {/* Profile Avatar */}
        <div className="flex flex-col items-center mb-4">
          <button
            onClick={() => setShowProfileDialog(true)}
            className="relative group"
            title="Ubah foto profil"
          >
            <Avatar className="w-16 h-16 border-2 border-orange-200 group-hover:border-orange-400 transition-colors">
              {pegawai.profilPict ? (
                <AvatarImage src={pegawai.profilPict} alt={pegawai.nama} />
              ) : (
                <AvatarFallback className="bg-orange-100 text-orange-700 text-lg font-bold">
                  {getInitials(pegawai.nama)}
                </AvatarFallback>
              )}
            </Avatar>
            <div className="absolute bottom-0 right-0 bg-orange-500 rounded-full p-1 border-2 border-white">
              <Camera className="w-3 h-3 text-white" />
            </div>
          </button>
          <p className="mt-2 text-sm font-semibold text-gray-800 text-center">{pegawai.nama}</p>
          <p className="text-xs text-gray-500 text-center">{pegawai.jabatan}</p>
        </div>
        <Separator className="mb-2" />
        {tabItems.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
              activeTab === tab.key
                ? 'bg-orange-50 text-orange-600 border border-orange-200'
                : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </aside>

      {/* Main content */}
      <main className="flex-1 p-4 pb-20 md:pb-4 overflow-auto">
        <AnimatePresence mode="wait">
          {activeTab === 'absensi' && (
            <motion.div key="absensi" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <AbsensiTab pegawai={pegawai} />
            </motion.div>
          )}
          {activeTab === 'jadwal' && (
            <motion.div key="jadwal" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <JadwalKerjaTab pegawai={pegawai} />
            </motion.div>
          )}
          {activeTab === 'laporan' && (
            <motion.div key="laporan" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <LaporanKerjaTab pegawai={pegawai} />
            </motion.div>
          )}
          {activeTab === 'cuti' && (
            <motion.div key="cuti" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <CutiTab pegawai={pegawai} />
            </motion.div>
          )}
          {activeTab === 'sakit' && (
            <motion.div key="sakit" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <IzinSakitTab pegawai={pegawai} />
            </motion.div>
          )}
          {activeTab === 'taruna' && (
            <motion.div key="taruna" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <TarunaTab pegawai={pegawai} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Mobile bottom nav */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t flex justify-around py-2 md:hidden no-print z-40">
        {tabItems.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex flex-col items-center gap-0.5 px-2 py-1 text-xs transition-colors ${
              activeTab === tab.key ? 'text-orange-600' : 'text-gray-500'
            }`}
          >
            {tab.icon}
            <span className="text-[10px]">{tab.label}</span>
          </button>
        ))}
      </nav>

      {/* Profile picture change dialog */}
      <ProfilePictDialog
        open={showProfileDialog}
        onOpenChange={setShowProfileDialog}
        pegawai={pegawai}
        onUpdated={(updated) => {
          if (onProfilPictUpdate) onProfilPictUpdate(updated);
        }}
      />
    </div>
  );
}

// ============ PROFILE PICTURE DIALOG ============
function ProfilePictDialog({
  open, onOpenChange, pegawai, onUpdated,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  pegawai: Pegawai;
  onUpdated: (updated: Pegawai) => void;
}) {
  const [profilPict, setProfilPict] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setProfilPict('');
    }
  }, [open]);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        const base64 = await fileToBase64(file);
        setProfilPict(base64);
      } catch {
        toast.error('Gagal mengunggah foto');
      }
    }
  };

  const handleSave = async () => {
    if (!profilPict) {
      toast.error('Pilih foto terlebih dahulu');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/pegawai', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: pegawai.id,
          profilPict,
        }),
      });
      const json = await res.json();
      if (json.data) {
        toast.success('Foto profil berhasil diperbarui');
        onUpdated({ ...pegawai, profilPict });
        onOpenChange(false);
      } else {
        toast.error(json.error || 'Gagal memperbarui foto profil');
      }
    } catch {
      toast.error('Gagal memperbarui foto profil');
    } finally {
      setSaving(false);
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((w) => w[0])
      .filter(Boolean)
      .slice(0, 2)
      .join('')
      .toUpperCase();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Ubah Foto Profil</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="flex flex-col items-center gap-3">
            <Avatar className="w-24 h-24 border-2 border-orange-200">
              {profilPict ? (
                <AvatarImage src={profilPict} alt="Preview" />
              ) : pegawai.profilPict ? (
                <AvatarImage src={pegawai.profilPict} alt={pegawai.nama} />
              ) : (
                <AvatarFallback className="bg-orange-100 text-orange-700 text-2xl font-bold">
                  {getInitials(pegawai.nama)}
                </AvatarFallback>
              )}
            </Avatar>
            {profilPict && (
              <button
                onClick={() => setProfilPict('')}
                className="text-xs text-red-500 hover:text-red-700 flex items-center gap-1"
              >
                <X className="w-3 h-3" /> Hapus foto baru
              </button>
            )}
          </div>
          <div>
            <Label>Pilih Foto Baru</Label>
            <div className="mt-1">
              {!profilPict ? (
                <label className="flex w-full h-32 items-center justify-center rounded-lg border-2 border-dashed border-gray-300 cursor-pointer hover:border-orange-400 transition-colors">
                  <div className="flex flex-col items-center gap-2 text-gray-400">
                    <Upload className="w-8 h-8" />
                    <span className="text-sm">Klik untuk memilih foto</span>
                  </div>
                  <input type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
                </label>
              ) : null}
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Batal</Button>
          <Button onClick={handleSave} disabled={saving || !profilPict} className="bg-gradient-to-r from-orange-500 to-orange-600">
            {saving && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
            Simpan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ============ ABSENSI TAB ============
function AbsensiTab({ pegawai }: { pegawai: Pegawai }) {
  const [todayAbsensi, setTodayAbsensi] = useState<Absensi | null>(null);
  const [loading, setLoading] = useState(false);
  const [geoLoading, setGeoLoading] = useState(false);
  const [location, setLocation] = useState<{ lat: string; lng: string } | null>(null);
  // Apel state
  const [apelMasuk, setApelMasuk] = useState<Record<string, unknown> | null>(null);
  const [apelPulang, setApelPulang] = useState<Record<string, unknown> | null>(null);
  const [apelLoading, setApelLoading] = useState(false);
  const [showApelDialog, setShowApelDialog] = useState<{ jenis: 'Masuk' | 'Pulang' } | null>(null);

  const isApelGroup = APEL_GROUPS.includes(pegawai.groupKerja);
  const today = getTodayString();

  const fetchToday = useCallback(async () => {
    try {
      const res = await fetch(`/api/absensi?pegawaiId=${pegawai.id}&tanggal=${today}`);
      const json = await res.json();
      if (json.data && json.data.length > 0) {
        setTodayAbsensi(json.data[0]);
      } else {
        setTodayAbsensi(null);
      }
    } catch {
      toast.error('Gagal memuat data absensi');
    }
  }, [pegawai.id, today]);

  const fetchApel = useCallback(async () => {
    if (!isApelGroup) return;
    try {
      const res = await fetch(`/api/apel?pegawaiId=${pegawai.id}&tanggal=${today}`);
      const json = await res.json();
      if (json.data) {
        const masuk = json.data.find((a: Record<string, unknown>) => a.jenis === 'Masuk');
        const pulang = json.data.find((a: Record<string, unknown>) => a.jenis === 'Pulang');
        setApelMasuk(masuk || null);
        setApelPulang(pulang || null);
      }
    } catch {
      // silently fail
    }
  }, [pegawai.id, today, isApelGroup]);

  useEffect(() => {
    fetchToday();
    fetchApel();
  }, [fetchToday, fetchApel]);

  const getGeoLocation = (): Promise<{ lat: string; lng: string }> => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation tidak didukung'));
        return;
      }
      setGeoLoading(true);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setGeoLoading(false);
          const lat = pos.coords.latitude.toString();
          const lng = pos.coords.longitude.toString();
          setLocation({ lat, lng });
          resolve({ lat, lng });
        },
        (err) => {
          setGeoLoading(false);
          reject(err);
        },
        { enableHighAccuracy: true, timeout: 10000 }
      );
    });
  };

  const handleCheckIn = async () => {
    setLoading(true);
    try {
      let lat = '';
      let lng = '';
      try {
        const geo = await getGeoLocation();
        lat = geo.lat;
        lng = geo.lng;
      } catch {
        toast.warning('Gagal mendapatkan lokasi, check-in tanpa geo-tag');
      }

      const res = await fetch('/api/absensi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pegawaiId: pegawai.id,
          nama: pegawai.nama,
          latitude: lat,
          longitude: lng,
          tanggal: today,
        }),
      });

      const json = await res.json();
      if (json.data) {
        setTodayAbsensi(json.data);
        toast.success('Check-in berhasil!');
        // Auto prompt apel for eligible groups
        if (isApelGroup && !apelMasuk) {
          setShowApelDialog({ jenis: 'Masuk' });
        }
      } else {
        toast.error(json.error || 'Gagal check-in');
      }
    } catch {
      toast.error('Gagal melakukan check-in');
    } finally {
      setLoading(false);
    }
  };

  const handleCheckOut = async () => {
    if (!todayAbsensi) return;
    setLoading(true);
    try {
      let lat = todayAbsensi.latitude;
      let lng = todayAbsensi.longitude;
      try {
        const geo = await getGeoLocation();
        lat = geo.lat;
        lng = geo.lng;
      } catch {
        // keep existing location
      }

      const res = await fetch('/api/absensi', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: todayAbsensi.id,
          latitude: lat,
          longitude: lng,
        }),
      });

      const json = await res.json();
      if (json.data) {
        setTodayAbsensi(json.data);
        toast.success('Check-out berhasil!');
        // Auto prompt apel for eligible groups
        if (isApelGroup && !apelPulang) {
          setShowApelDialog({ jenis: 'Pulang' });
        }
      } else {
        toast.error(json.error || 'Gagal check-out');
      }
    } catch {
      toast.error('Gagal melakukan check-out');
    } finally {
      setLoading(false);
    }
  };

  const handleApelSubmit = async (jenis: 'Masuk' | 'Pulang', status: string, keterangan: string) => {
    setApelLoading(true);
    try {
      const res = await fetch('/api/apel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pegawaiId: pegawai.id,
          nama: pegawai.nama,
          jenis,
          status,
          keterangan,
          tanggal: today,
        }),
      });
      const json = await res.json();
      if (json.data) {
        toast.success(`Laporan apel ${jenis} berhasil!`);
        setShowApelDialog(null);
        fetchApel();
      } else {
        toast.error(json.error || 'Gagal melaporkan apel');
      }
    } catch {
      toast.error('Gagal melaporkan apel');
    } finally {
      setApelLoading(false);
    }
  };

  const isCheckedIn = !!todayAbsensi;
  const isCheckedOut = isCheckedIn && !!todayAbsensi.jamPulang;

  return (
    <div className="max-w-lg mx-auto space-y-4">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <Clock className="w-5 h-5 text-orange-500" />
            Absensi Hari Ini
          </CardTitle>
          <p className="text-sm text-gray-500">{formatDate(today)}</p>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Status */}
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-600">Status:</span>
            {isCheckedOut ? (
              <Badge className="bg-green-100 text-green-800 border-green-300">Sudah Check-out</Badge>
            ) : isCheckedIn ? (
              <Badge className="bg-orange-100 text-orange-800 border-orange-300">Sudah Check-in</Badge>
            ) : (
              <Badge className="bg-gray-100 text-gray-700 border-gray-300">Belum Check-in</Badge>
            )}
          </div>

          {/* Check-in/out times */}
          {isCheckedIn && (
            <div className="space-y-2 bg-gray-50 rounded-lg p-3">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Jam Masuk:</span>
                <span className="font-medium">{todayAbsensi.jamMasuk} WIB</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Jam Pulang:</span>
                <span className="font-medium">{todayAbsensi.jamPulang || '-'}</span>
              </div>
            </div>
          )}

          {/* Geo-tag info */}
          {isCheckedIn && todayAbsensi.latitude && (
            <div className="flex items-start gap-2 text-xs text-gray-500 bg-orange-50 rounded-lg p-3">
              <MapPin className="w-4 h-4 text-orange-500 mt-0.5 shrink-0" />
              <div>
                <p className="font-medium text-orange-700">Lokasi Tercatat</p>
                <p>Lat: {todayAbsensi.latitude}</p>
                <p>Lng: {todayAbsensi.longitude}</p>
              </div>
            </div>
          )}

          {/* Geo loading animation */}
          {geoLoading && (
            <div className="flex items-center gap-2 text-sm text-orange-600 bg-orange-50 rounded-lg p-3">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-orange-500"></span>
              </span>
              Mendapatkan lokasi...
            </div>
          )}

          {/* Action buttons */}
          <div className="flex gap-3">
            {!isCheckedIn && (
              <Button
                onClick={handleCheckIn}
                disabled={loading || geoLoading}
                className="flex-1 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 mr-2" />
                )}
                Check In
              </Button>
            )}
            {isCheckedIn && !isCheckedOut && (
              <Button
                onClick={handleCheckOut}
                disabled={loading || geoLoading}
                variant="outline"
                className="flex-1 border-orange-300 text-orange-600 hover:bg-orange-50"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                ) : (
                  <LogOut className="w-4 h-4 mr-2" />
                )}
                Check Out
              </Button>
            )}
            {isCheckedOut && (
              <div className="flex-1 text-center py-2 text-green-600 text-sm font-medium">
                ✅ Absensi hari ini sudah lengkap
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Apel Section - only for eligible groups */}
      {isApelGroup && (
        <Card className="border-orange-200">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <Bell className="w-5 h-5 text-orange-500" />
              Laporan Apel
            </CardTitle>
            <p className="text-xs text-gray-500">Group: {pegawai.groupKerja}</p>
          </CardHeader>
          <CardContent className="space-y-3">
            {/* Apel Masuk */}
            <div className="flex items-center justify-between bg-gray-50 rounded-lg p-3">
              <div>
                <p className="text-sm font-medium">Apel Masuk</p>
                <p className="text-xs text-gray-500">
                  {apelMasuk ? `Hadir - ${(apelMasuk as Record<string, string>).jam} WIB` : 'Belum dilaporkan'}
                </p>
              </div>
              {apelMasuk ? (
                <Badge className="bg-green-100 text-green-800 border-green-300">✓ Sudah</Badge>
              ) : (
                <Button
                  size="sm"
                  onClick={() => setShowApelDialog({ jenis: 'Masuk' })}
                  disabled={!isCheckedIn}
                  className="bg-gradient-to-r from-orange-500 to-orange-600"
                >
                  <Bell className="w-4 h-4 mr-1" /> Laporkan
                </Button>
              )}
            </div>
            {/* Apel Pulang */}
            <div className="flex items-center justify-between bg-gray-50 rounded-lg p-3">
              <div>
                <p className="text-sm font-medium">Apel Pulang</p>
                <p className="text-xs text-gray-500">
                  {apelPulang ? `Hadir - ${(apelPulang as Record<string, string>).jam} WIB` : 'Belum dilaporkan'}
                </p>
              </div>
              {apelPulang ? (
                <Badge className="bg-green-100 text-green-800 border-green-300">✓ Sudah</Badge>
              ) : (
                <Button
                  size="sm"
                  onClick={() => setShowApelDialog({ jenis: 'Pulang' })}
                  disabled={!isCheckedOut}
                  variant="outline"
                  className="border-orange-300 text-orange-600 hover:bg-orange-50"
                >
                  <Bell className="w-4 h-4 mr-1" /> Laporkan
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Location info card */}
      {location && (
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-sm">
              <MapPin className="w-4 h-4 text-orange-500" />
              <span className="text-gray-600">Lokasi saat ini:</span>
              <span className="font-mono text-xs">{location.lat}, {location.lng}</span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Apel dialog */}
      <Dialog open={!!showApelDialog} onOpenChange={(v) => { if (!v) setShowApelDialog(null); }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Laporan Apel {showApelDialog?.jenis}</DialogTitle>
          </DialogHeader>
          {showApelDialog && (
            <ApelForm
              jenis={showApelDialog.jenis}
              loading={apelLoading}
              onSubmit={(status, keterangan) => handleApelSubmit(showApelDialog.jenis, status, keterangan)}
              onCancel={() => setShowApelDialog(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ============ APEL FORM ============
function ApelForm({ jenis, loading, onSubmit, onCancel }: {
  jenis: 'Masuk' | 'Pulang';
  loading: boolean;
  onSubmit: (status: string, keterangan: string) => void;
  onCancel: () => void;
}) {
  const [status, setStatus] = useState('Hadir');
  const [keterangan, setKeterangan] = useState('');

  return (
    <div className="space-y-4">
      <div>
        <Label>Status Kehadiran</Label>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="w-full mt-1"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="Hadir">Hadir</SelectItem>
            <SelectItem value="Tidak Hadir">Tidak Hadir</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label>Keterangan (opsional)</Label>
        <Textarea
          value={keterangan}
          onChange={(e) => setKeterangan(e.target.value)}
          placeholder="Keterangan tambahan..."
          className="mt-1"
        />
      </div>
      <div className="flex gap-2 justify-end">
        <Button variant="outline" onClick={onCancel}>Batal</Button>
        <Button
          onClick={() => onSubmit(status, keterangan)}
          disabled={loading}
          className="bg-gradient-to-r from-orange-500 to-orange-600"
        >
          {loading && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
          Laporkan Apel {jenis}
        </Button>
      </div>
    </div>
  );
}

// ============ JADWAL KERJA TAB ============
function JadwalKerjaTab({ pegawai }: { pegawai: Pegawai }) {
  const [jadwal, setJadwal] = useState<JadwalKerja[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentDate, setCurrentDate] = useState(() => {
    const wib = getWibNow();
    return { year: wib.getFullYear(), month: wib.getMonth() + 1 };
  });

  const fetchJadwal = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/jadwal-kerja?pegawaiId=${pegawai.id}&tahun=${currentDate.year}&bulan=${currentDate.month}&limit=31`
      );
      const json = await res.json();
      if (json.data) setJadwal(json.data);
    } catch {
      toast.error('Gagal memuat jadwal kerja');
    } finally {
      setLoading(false);
    }
  }, [pegawai.id, currentDate]);

  useEffect(() => {
    fetchJadwal();
  }, [fetchJadwal]);

  const monthNames = [
    '', 'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];

  const daysInMonth = new Date(currentDate.year, currentDate.month, 0).getDate();
  const firstDayOfWeek = new Date(currentDate.year, currentDate.month - 1, 1).getDay();

  const jadwalMap: Record<number, JadwalKerja> = {};
  jadwal.forEach((j) => {
    jadwalMap[j.tanggal] = j;
  });

  const dayNames = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

  const prevMonth = () => {
    setCurrentDate((prev) => {
      const m = prev.month === 1 ? 12 : prev.month - 1;
      const y = prev.month === 1 ? prev.year - 1 : prev.year;
      return { year: y, month: m };
    });
  };

  const nextMonth = () => {
    setCurrentDate((prev) => {
      const m = prev.month === 12 ? 1 : prev.month + 1;
      const y = prev.month === 12 ? prev.year + 1 : prev.year;
      return { year: y, month: m };
    });
  };

  const getStatusBg = (status: string) => {
    if (status === 'Masuk') return 'bg-green-50 border-green-200';
    if (status === 'Libur') return 'bg-red-50 border-red-200';
    if (status === 'Cuti') return 'bg-yellow-50 border-yellow-200';
    return 'bg-gray-50 border-gray-200';
  };

  const getShiftColor = (shift: string) => {
    if (shift === 'Pagi') return 'text-amber-700';
    if (shift === 'Siang') return 'text-orange-700';
    if (shift === 'Malam') return 'text-indigo-700';
    return 'text-gray-700';
  };

  const todayWib = getWibNow();
  const isToday = (day: number) =>
    currentDate.year === todayWib.getFullYear() &&
    currentDate.month === todayWib.getMonth() + 1 &&
    day === todayWib.getDate();

  return (
    <div className="max-w-2xl mx-auto">
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <Button variant="ghost" size="icon" onClick={prevMonth}>
              <ChevronLeft className="w-5 h-5" />
            </Button>
            <CardTitle className="text-lg">
              {monthNames[currentDate.month]} {currentDate.year}
            </CardTitle>
            <Button variant="ghost" size="icon" onClick={nextMonth}>
              <ChevronRight className="w-5 h-5" />
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-orange-500" />
            </div>
          ) : (
            <>
              {/* Legend */}
              <div className="flex gap-3 mb-4 flex-wrap">
                <div className="flex items-center gap-1 text-xs">
                  <div className="w-3 h-3 rounded bg-green-200 border border-green-300" />
                  Masuk
                </div>
                <div className="flex items-center gap-1 text-xs">
                  <div className="w-3 h-3 rounded bg-red-200 border border-red-300" />
                  Libur
                </div>
                <div className="flex items-center gap-1 text-xs">
                  <div className="w-3 h-3 rounded bg-yellow-200 border border-yellow-300" />
                  Cuti
                </div>
              </div>

              {/* Calendar grid */}
              <div className="grid grid-cols-7 gap-1">
                {dayNames.map((d) => (
                  <div key={d} className="text-center text-xs font-medium text-gray-500 py-1">
                    {d}
                  </div>
                ))}
                {Array.from({ length: firstDayOfWeek }).map((_, i) => (
                  <div key={`empty-${i}`} />
                ))}
                {Array.from({ length: daysInMonth }).map((_, i) => {
                  const day = i + 1;
                  const j = jadwalMap[day];
                  return (
                    <div
                      key={day}
                      className={`rounded-lg border p-1 min-h-[60px] text-xs ${
                        j ? getStatusBg(j.status) : 'bg-gray-50 border-gray-100'
                      } ${isToday(day) ? 'ring-2 ring-orange-400' : ''}`}
                    >
                      <div className={`font-medium ${isToday(day) ? 'text-orange-600' : ''}`}>
                        {day}
                      </div>
                      {j && (
                        <div className="mt-0.5">
                          <div className={`font-semibold ${getShiftColor(j.shift)}`}>
                            {j.shift}
                          </div>
                          <Badge
                            variant="outline"
                            className={`text-[9px] px-1 py-0 ${getStatusBadgeClass(j.status)}`}
                          >
                            {j.status}
                          </Badge>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// ============ LAPORAN KERJA TAB ============
function LaporanKerjaTab({ pegawai }: { pegawai: Pegawai }) {
  const [laporanList, setLaporanList] = useState<LaporanKerja[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [editLaporan, setEditLaporan] = useState<LaporanKerja | null>(null);
  const [photoView, setPhotoView] = useState<string | null>(null);

  const fetchLaporan = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/laporan-kerja?pegawaiId=${pegawai.id}&limit=50`);
      const json = await res.json();
      if (json.data) setLaporanList(json.data);
    } catch {
      toast.error('Gagal memuat laporan kerja');
    } finally {
      setLoading(false);
    }
  }, [pegawai.id]);

  useEffect(() => {
    fetchLaporan();
  }, [fetchLaporan]);

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-bold text-gray-800">Laporan Kerja</h2>
        <Button
          onClick={() => setShowCreate(true)}
          className="bg-gradient-to-r from-orange-500 to-orange-600"
          size="sm"
        >
          <Plus className="w-4 h-4 mr-1" /> Buat Baru
        </Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin text-orange-500" />
        </div>
      ) : laporanList.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-gray-500">
            Belum ada laporan kerja
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {laporanList.map((lap) => (
            <Card key={lap.id} className="hover:shadow-md transition-shadow cursor-pointer" onClick={() => setEditLaporan(lap)}>
              <CardContent className="p-4">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <p className="font-medium text-sm">{lap.pekerjaan}</p>
                    <p className="text-xs text-gray-500">{lap.lokasi}</p>
                  </div>
                  <Badge className={`${getProgressColor(lap.progress)} text-xs`}>
                    {lap.progress}%
                  </Badge>
                </div>
                <div className="flex items-center gap-2 text-xs text-gray-400">
                  <span>{lap.hari}, {lap.tanggal}/{lap.bulan}/{lap.tahun} {lap.jam}</span>
                  {lap.taruna && (
                    <Badge variant="outline" className="text-[10px] px-1">
                      {lap.taruna.namaTaruna}
                    </Badge>
                  )}
                </div>
                <Progress value={lap.progress} className="mt-2 h-1.5" />
                {/* Photo thumbnails */}
                <div className="flex gap-2 mt-2">
                  {lap.foto0 && (
                    <button onClick={(e) => { e.stopPropagation(); setPhotoView(lap.foto0); }} className="w-10 h-10 rounded border overflow-hidden">
                      <img src={lap.foto0} alt="0%" className="w-full h-full object-cover" />
                    </button>
                  )}
                  {lap.foto50 && (
                    <button onClick={(e) => { e.stopPropagation(); setPhotoView(lap.foto50); }} className="w-10 h-10 rounded border overflow-hidden">
                      <img src={lap.foto50} alt="50%" className="w-full h-full object-cover" />
                    </button>
                  )}
                  {lap.foto100 && (
                    <button onClick={(e) => { e.stopPropagation(); setPhotoView(lap.foto100); }} className="w-10 h-10 rounded border overflow-hidden">
                      <img src={lap.foto100} alt="100%" className="w-full h-full object-cover" />
                    </button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create Dialog */}
      <CreateLaporanDialog
        open={showCreate}
        onOpenChange={setShowCreate}
        pegawai={pegawai}
        onCreated={fetchLaporan}
      />

      {/* Edit Dialog */}
      <EditLaporanDialog
        open={!!editLaporan}
        onOpenChange={(v) => { if (!v) setEditLaporan(null); }}
        laporan={editLaporan}
        onUpdated={fetchLaporan}
      />

      {/* Photo view dialog */}
      <Dialog open={!!photoView} onOpenChange={(v) => { if (!v) setPhotoView(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Foto</DialogTitle>
          </DialogHeader>
          {photoView && (
            <img src={photoView} alt="Foto laporan" className="w-full rounded-lg" />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function CreateLaporanDialog({
  open, onOpenChange, pegawai, onCreated,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  pegawai: Pegawai;
  onCreated: () => void;
}) {
  const [tanggalLaporan, setTanggalLaporan] = useState(getTodayString());
  const [lokasi, setLokasi] = useState('');
  const [pekerjaan, setPekerjaan] = useState('');
  const [foto0, setFoto0] = useState('');
  const [saving, setSaving] = useState(false);

  // Apel state - available for all non-Admin pegawai
  const isNonAdmin = pegawai.jabatan !== 'Admin';
  const [includeApel, setIncludeApel] = useState(false);
  const [apelStatus, setApelStatus] = useState('Hadir');
  const [apelKeterangan, setApelKeterangan] = useState('');
  const [fotoApel, setFotoApel] = useState('');

  useEffect(() => {
    if (open) {
      setIncludeApel(false);
      setApelStatus('Hadir');
      setApelKeterangan('');
      setFotoApel('');
    }
  }, [open]);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        const base64 = await fileToBase64(file);
        setFoto0(base64);
      } catch {
        toast.error('Gagal mengunggah foto');
      }
    }
  };

  const computeDateParts = (dateStr: string) => {
    const parts = dateStr.split('-');
    if (parts.length !== 3) return { hari: '', tanggal: '', bulan: '', tahun: '' };
    const dateObj = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    return {
      hari: HARI_NAMES[dateObj.getDay()],
      tanggal: parts[2],
      bulan: parts[1],
      tahun: parts[0],
    };
  };

  const handleSubmit = async () => {
    if (!lokasi || !pekerjaan) {
      toast.error('Lokasi dan pekerjaan wajib diisi');
      return;
    }
    setSaving(true);
    try {
      const wib = getWibNow();
      const { hari, tanggal, bulan, tahun } = computeDateParts(tanggalLaporan);
      const res = await fetch('/api/laporan-kerja', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pegawaiId: pegawai.id,
          nama: pegawai.nama,
          lokasi,
          pekerjaan,
          hari: hari || HARI_NAMES[wib.getDay()],
          tanggal: tanggal || String(wib.getDate()).padStart(2, '0'),
          bulan: bulan || String(wib.getMonth() + 1).padStart(2, '0'),
          tahun: tahun || String(wib.getFullYear()),
          jam: wib.toTimeString().slice(0, 5),
          foto0,
        }),
      });
      const json = await res.json();
      if (json.data) {
        // If apel is included, also submit apel report
        if (isNonAdmin && includeApel) {
          try {
            await fetch('/api/apel', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                pegawaiId: pegawai.id,
                nama: pegawai.nama,
                jenis: 'Laporan',
                status: apelStatus,
                keterangan: apelKeterangan,
                tanggal: tanggalLaporan,
                foto: fotoApel,
              }),
            });
            toast.success('Laporan & Laporan Apel berhasil ditambahkan');
          } catch {
            toast.success('Laporan berhasil ditambahkan (Apel gagal)');
          }
        } else {
          toast.success('Laporan berhasil ditambahkan');
        }
        setTanggalLaporan(getTodayString());
        setLokasi('');
        setPekerjaan('');
        setFoto0('');
        setIncludeApel(false);
        setApelStatus('Hadir');
        setApelKeterangan('');
        setFotoApel('');
        onOpenChange(false);
        onCreated();
      } else {
        toast.error(json.error || 'Gagal menambahkan laporan');
      }
    } catch {
      toast.error('Gagal menambahkan laporan');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Buat Laporan Kerja Baru</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>Tanggal Laporan</Label>
            <Input
              type="date"
              value={tanggalLaporan}
              onChange={(e) => setTanggalLaporan(e.target.value)}
            />
            {tanggalLaporan && (
              <p className="text-xs text-gray-500 mt-1">
                {computeDateParts(tanggalLaporan).hari}, {computeDateParts(tanggalLaporan).tanggal}/{computeDateParts(tanggalLaporan).bulan}/{computeDateParts(tanggalLaporan).tahun}
              </p>
            )}
          </div>
          <div>
            <Label>Lokasi *</Label>
            <Input value={lokasi} onChange={(e) => setLokasi(e.target.value)} placeholder="Lokasi pekerjaan" />
          </div>
          <div>
            <Label>Pekerjaan *</Label>
            <Textarea value={pekerjaan} onChange={(e) => setPekerjaan(e.target.value)} placeholder="Deskripsi pekerjaan" />
          </div>
          <div>
            <Label>Kirim Foto Laporan</Label>
            <div className="mt-1">
              {foto0 ? (
                <div className="relative w-24 h-24 rounded-lg overflow-hidden border">
                  <img src={foto0} alt="Foto" className="w-full h-full object-cover" />
                  <button
                    onClick={() => setFoto0('')}
                    className="absolute top-1 right-1 bg-black/50 rounded-full p-0.5"
                  >
                    <X className="w-3 h-3 text-white" />
                  </button>
                </div>
              ) : (
                <label className="flex w-24 h-24 items-center justify-center rounded-lg border-2 border-dashed border-gray-300 cursor-pointer hover:border-orange-400 transition-colors">
                  <Camera className="w-6 h-6 text-gray-400" />
                  <input type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
                </label>
              )}
            </div>
          </div>

          {/* Kirim Foto Apel - for all non-Admin pegawai */}
          {isNonAdmin && (
            <div>
              <Label className="flex items-center gap-1.5">
                <Bell className="w-4 h-4 text-orange-500" />
                Kirim Foto Apel
              </Label>
              <div className="mt-1">
                {fotoApel ? (
                  <div className="relative w-24 h-24 rounded-lg overflow-hidden border border-orange-200">
                    <img src={fotoApel} alt="Foto Apel" className="w-full h-full object-cover" />
                    <button
                      onClick={() => setFotoApel('')}
                      className="absolute top-1 right-1 bg-black/50 rounded-full p-0.5"
                    >
                      <X className="w-3 h-3 text-white" />
                    </button>
                  </div>
                ) : (
                  <label className="flex w-24 h-24 items-center justify-center rounded-lg border-2 border-dashed border-orange-300 cursor-pointer hover:border-orange-500 transition-colors bg-orange-50/50">
                    <div className="flex flex-col items-center gap-1">
                      <Camera className="w-5 h-5 text-orange-400" />
                      <span className="text-[9px] text-orange-400">Foto Apel</span>
                    </div>
                    <input type="file" accept="image/*" className="hidden" onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        try {
                          const base64 = await fileToBase64(file);
                          setFotoApel(base64);
                          setIncludeApel(true); // auto-check apel when foto is uploaded
                        } catch {
                          toast.error('Gagal mengunggah foto apel');
                        }
                      }
                    }} />
                  </label>
                )}
              </div>
            </div>
          )}

          {/* Laporan Apel section - for all non-Admin pegawai */}
          {isNonAdmin && (
            <>
              <Separator />
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="includeApel"
                    checked={includeApel}
                    onChange={(e) => setIncludeApel(e.target.checked)}
                    className="w-4 h-4 rounded border-gray-300 text-orange-500 focus:ring-orange-500"
                  />
                  <Label htmlFor="includeApel" className="flex items-center gap-1.5 cursor-pointer">
                    <Bell className="w-4 h-4 text-orange-500" />
                    Kirim Laporan Apel
                  </Label>
                </div>

                {includeApel && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="space-y-3 pl-6 border-l-2 border-orange-200"
                  >
                    <div>
                      <Label className="text-sm">Status Kehadiran</Label>
                      <Select value={apelStatus} onValueChange={setApelStatus}>
                        <SelectTrigger className="w-full mt-1"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Hadir">Hadir</SelectItem>
                          <SelectItem value="Tidak Hadir">Tidak Hadir</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="text-sm">Keterangan Apel (opsional)</Label>
                      <Textarea
                        value={apelKeterangan}
                        onChange={(e) => setApelKeterangan(e.target.value)}
                        placeholder="Keterangan tambahan apel..."
                        className="mt-1"
                        rows={2}
                      />
                    </div>
                  </motion.div>
                )}
              </div>
            </>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Batal</Button>
          <Button onClick={handleSubmit} disabled={saving} className="bg-gradient-to-r from-orange-500 to-orange-600">
            {saving && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
            Simpan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function EditLaporanDialog({
  open, onOpenChange, laporan, onUpdated,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  laporan: LaporanKerja | null;
  onUpdated: () => void;
}) {
  const [progress, setProgress] = useState(0);
  const [foto50, setFoto50] = useState('');
  const [foto100, setFoto100] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (laporan) {
      setProgress(laporan.progress);
      setFoto50('');
      setFoto100('');
    }
  }, [laporan]);

  if (!laporan) return null;

  const handlePhotoUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (v: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        const base64 = await fileToBase64(file);
        setter(base64);
      } catch {
        toast.error('Gagal mengunggah foto');
      }
    }
  };

  const handleSubmit = async () => {
    setSaving(true);
    try {
      const body: Record<string, unknown> = { id: laporan.id };
      if (progress !== laporan.progress) body.progress = progress;
      if (progress === 50 && foto50) body.foto50 = foto50;
      if (progress === 100 && foto100) body.foto100 = foto100;

      const res = await fetch('/api/laporan-kerja', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (json.data) {
        toast.success('Laporan berhasil diperbarui');
        onOpenChange(false);
        onUpdated();
      } else {
        toast.error(json.error || 'Gagal memperbarui laporan');
      }
    } catch {
      toast.error('Gagal memperbarui laporan');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Update Laporan Kerja</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="bg-gray-50 rounded-lg p-3">
            <p className="font-medium text-sm">{laporan.pekerjaan}</p>
            <p className="text-xs text-gray-500">{laporan.lokasi}</p>
          </div>

          <div>
            <Label>Progress</Label>
            <Select value={String(progress)} onValueChange={(v) => setProgress(Number(v))}>
              <SelectTrigger className="w-full mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="0">0% - Baru</SelectItem>
                <SelectItem value="50">50% - Setengah</SelectItem>
                <SelectItem value="100">100% - Selesai</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Progress value={progress} className="h-2" />

          {/* Foto 0% */}
          {laporan.foto0 && (
            <div>
              <Label className="text-xs text-gray-500">Foto 0%</Label>
              <div className="mt-1 w-16 h-16 rounded overflow-hidden border">
                <img src={laporan.foto0} alt="0%" className="w-full h-full object-cover" />
              </div>
            </div>
          )}

          {/* Foto 50% upload */}
          {progress >= 50 && (
            <div>
              <Label>Foto 50%</Label>
              <div className="mt-1">
                {(foto50 || laporan.foto50) ? (
                  <div className="relative w-24 h-24 rounded-lg overflow-hidden border">
                    <img src={foto50 || laporan.foto50} alt="50%" className="w-full h-full object-cover" />
                    {foto50 && (
                      <button
                        onClick={() => setFoto50('')}
                        className="absolute top-1 right-1 bg-black/50 rounded-full p-0.5"
                      >
                        <X className="w-3 h-3 text-white" />
                      </button>
                    )}
                  </div>
                ) : (
                  <label className="flex w-24 h-24 items-center justify-center rounded-lg border-2 border-dashed border-gray-300 cursor-pointer hover:border-orange-400 transition-colors">
                    <Upload className="w-5 h-5 text-gray-400" />
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => handlePhotoUpload(e, setFoto50)} />
                  </label>
                )}
              </div>
            </div>
          )}

          {/* Foto 100% upload */}
          {progress >= 100 && (
            <div>
              <Label>Foto 100%</Label>
              <div className="mt-1">
                {(foto100 || laporan.foto100) ? (
                  <div className="relative w-24 h-24 rounded-lg overflow-hidden border">
                    <img src={foto100 || laporan.foto100} alt="100%" className="w-full h-full object-cover" />
                    {foto100 && (
                      <button
                        onClick={() => setFoto100('')}
                        className="absolute top-1 right-1 bg-black/50 rounded-full p-0.5"
                      >
                        <X className="w-3 h-3 text-white" />
                      </button>
                    )}
                  </div>
                ) : (
                  <label className="flex w-24 h-24 items-center justify-center rounded-lg border-2 border-dashed border-gray-300 cursor-pointer hover:border-orange-400 transition-colors">
                    <Upload className="w-5 h-5 text-gray-400" />
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => handlePhotoUpload(e, setFoto100)} />
                  </label>
                )}
              </div>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Batal</Button>
          <Button onClick={handleSubmit} disabled={saving} className="bg-gradient-to-r from-orange-500 to-orange-600">
            {saving && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
            Update
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ============ CUTI TAB ============
function CutiTab({ pegawai }: { pegawai: Pegawai }) {
  const [cutiList, setCutiList] = useState<Cuti[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  const fetchCuti = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/cuti?pegawaiId=${pegawai.id}&limit=50`);
      const json = await res.json();
      if (json.data) setCutiList(json.data);
    } catch {
      toast.error('Gagal memuat data cuti');
    } finally {
      setLoading(false);
    }
  }, [pegawai.id]);

  useEffect(() => {
    fetchCuti();
  }, [fetchCuti]);

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      {/* Sisa cuti card */}
      <Card className="bg-gradient-to-r from-orange-50 to-white border-orange-200">
        <CardContent className="p-4 flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-600">Sisa Cuti</p>
            <p className="text-3xl font-bold text-orange-600">{pegawai.sisaCuti}</p>
            <p className="text-xs text-gray-500">hari</p>
          </div>
          <Plane className="w-10 h-10 text-orange-300" />
        </CardContent>
      </Card>

      <div className="flex justify-between items-center">
        <h2 className="text-lg font-bold text-gray-800">Pengajuan Cuti</h2>
        <Button
          onClick={() => setShowCreate(true)}
          className="bg-gradient-to-r from-orange-500 to-orange-600"
          size="sm"
        >
          <Plus className="w-4 h-4 mr-1" /> Ajukan Cuti
        </Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin text-orange-500" />
        </div>
      ) : cutiList.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-gray-500">
            Belum ada pengajuan cuti
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {cutiList.map((c) => (
            <Card key={c.id}>
              <CardContent className="p-4">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <p className="text-sm font-medium">{c.alasan}</p>
                    <p className="text-xs text-gray-500">
                      {formatDate(c.tanggalMulai)} - {formatDate(c.tanggalBerakhir)}
                    </p>
                  </div>
                  <Badge className={getStatusBadgeClass(c.status)}>{c.status}</Badge>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <CreateCutiDialog
        open={showCreate}
        onOpenChange={setShowCreate}
        pegawai={pegawai}
        onCreated={fetchCuti}
      />
    </div>
  );
}

function CreateCutiDialog({
  open, onOpenChange, pegawai, onCreated,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  pegawai: Pegawai;
  onCreated: () => void;
}) {
  const [tanggalMulai, setTanggalMulai] = useState('');
  const [tanggalBerakhir, setTanggalBerakhir] = useState('');
  const [alasan, setAlasan] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async () => {
    if (!tanggalMulai || !tanggalBerakhir || !alasan) {
      toast.error('Semua field wajib diisi');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/cuti', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pegawaiId: pegawai.id,
          nama: pegawai.nama,
          tanggalMulai,
          tanggalBerakhir,
          alasan,
        }),
      });
      const json = await res.json();
      if (json.data) {
        toast.success('Pengajuan cuti berhasil dikirim');
        setTanggalMulai('');
        setTanggalBerakhir('');
        setAlasan('');
        onOpenChange(false);
        onCreated();
      } else {
        toast.error(json.error || 'Gagal mengajukan cuti');
      }
    } catch {
      toast.error('Gagal mengajukan cuti');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Ajukan Cuti</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <p className="text-sm text-gray-500">Sisa cuti: <strong className="text-orange-600">{pegawai.sisaCuti} hari</strong></p>
          <div>
            <Label>Tanggal Mulai *</Label>
            <Input type="date" value={tanggalMulai} onChange={(e) => setTanggalMulai(e.target.value)} />
          </div>
          <div>
            <Label>Tanggal Berakhir *</Label>
            <Input type="date" value={tanggalBerakhir} onChange={(e) => setTanggalBerakhir(e.target.value)} />
          </div>
          <div>
            <Label>Alasan *</Label>
            <Textarea value={alasan} onChange={(e) => setAlasan(e.target.value)} placeholder="Alasan pengajuan cuti" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Batal</Button>
          <Button onClick={handleSubmit} disabled={saving} className="bg-gradient-to-r from-orange-500 to-orange-600">
            {saving && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
            Ajukan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ============ IZIN SAKIT TAB ============
interface IzinSakit {
  id: string;
  nama: string;
  tanggalMulai: string;
  tanggalBerakhir: string;
  suratDokter: string;
  keterangan: string;
  status: string;
  jumlahHari: number;
  potongCuti: boolean;
  pegawaiId: string;
}

function IzinSakitTab({ pegawai }: { pegawai: Pegawai }) {
  const [sakitList, setSakitList] = useState<IzinSakit[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [photoView, setPhotoView] = useState<string | null>(null);

  const fetchSakit = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/izin-sakit?pegawaiId=${pegawai.id}&limit=50`);
      const json = await res.json();
      if (json.data) setSakitList(json.data);
    } catch {
      toast.error('Gagal memuat data izin sakit');
    } finally {
      setLoading(false);
    }
  }, [pegawai.id]);

  useEffect(() => {
    fetchSakit();
  }, [fetchSakit]);

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      {/* Quota cards */}
      <div className="grid grid-cols-2 gap-3">
        <Card className="bg-gradient-to-r from-orange-50 to-white border-orange-200">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Kuota Sakit</p>
              <p className="text-3xl font-bold text-orange-600">{pegawai.sisaSakit ?? 5}</p>
              <p className="text-xs text-gray-500">dari 5 per tahun</p>
            </div>
            <AlertTriangle className="w-10 h-10 text-orange-300" />
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-r from-blue-50 to-white border-blue-200">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Sisa Cuti</p>
              <p className="text-3xl font-bold text-blue-600">{pegawai.sisaCuti}</p>
              <p className="text-xs text-gray-500">hari (potong jika kuota sakit habis)</p>
            </div>
            <Plane className="w-10 h-10 text-blue-300" />
          </CardContent>
        </Card>
      </div>

      <div className="flex justify-between items-center">
        <h2 className="text-lg font-bold text-gray-800">Izin Sakit</h2>
        <Button
          onClick={() => setShowCreate(true)}
          className="bg-gradient-to-r from-orange-500 to-orange-600"
          size="sm"
        >
          <Plus className="w-4 h-4 mr-1" /> Ajukan Izin Sakit
        </Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin text-orange-500" />
        </div>
      ) : sakitList.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-gray-500">
            Belum ada pengajuan izin sakit
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {sakitList.map((s) => (
            <Card key={s.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <p className="text-sm font-medium">{s.keterangan || 'Izin Sakit'}</p>
                    <p className="text-xs text-gray-500">
                      {formatDate(s.tanggalMulai)} - {formatDate(s.tanggalBerakhir)} ({s.jumlahHari} hari)
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    {s.potongCuti && (
                      <Badge className="bg-red-100 text-red-800 border-red-300 text-[10px]">Potong Cuti</Badge>
                    )}
                    <Badge className={getStatusBadgeClass(s.status)}>{s.status}</Badge>
                  </div>
                </div>
                {s.suratDokter && (
                  <button
                    onClick={() => setPhotoView(s.suratDokter)}
                    className="mt-1 text-xs text-orange-600 hover:underline"
                  >
                    Lihat Surat Dokter
                  </button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <CreateIzinSakitDialog
        open={showCreate}
        onOpenChange={setShowCreate}
        pegawai={pegawai}
        onCreated={fetchSakit}
      />

      {/* Photo view dialog */}
      <Dialog open={!!photoView} onOpenChange={(v) => { if (!v) setPhotoView(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Surat Dokter</DialogTitle>
          </DialogHeader>
          {photoView && (
            <img src={photoView} alt="Surat Dokter" className="w-full rounded-lg" />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function CreateIzinSakitDialog({
  open, onOpenChange, pegawai, onCreated,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  pegawai: Pegawai;
  onCreated: () => void;
}) {
  const [tanggalMulai, setTanggalMulai] = useState('');
  const [tanggalBerakhir, setTanggalBerakhir] = useState('');
  const [suratDokter, setSuratDokter] = useState('');
  const [keterangan, setKeterangan] = useState('');
  const [saving, setSaving] = useState(false);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        const base64 = await fileToBase64(file);
        setSuratDokter(base64);
      } catch {
        toast.error('Gagal mengunggah foto surat dokter');
      }
    }
  };

  const handleSubmit = async () => {
    if (!tanggalMulai || !tanggalBerakhir) {
      toast.error('Tanggal mulai dan berakhir wajib diisi');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/izin-sakit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pegawaiId: pegawai.id,
          nama: pegawai.nama,
          tanggalMulai,
          tanggalBerakhir,
          suratDokter,
          keterangan,
        }),
      });
      const json = await res.json();
      if (json.data) {
        toast.success(json.message || 'Pengajuan izin sakit berhasil dikirim');
        setTanggalMulai('');
        setTanggalBerakhir('');
        setSuratDokter('');
        setKeterangan('');
        onOpenChange(false);
        onCreated();
      } else {
        toast.error(json.error || 'Gagal mengajukan izin sakit');
      }
    } catch {
      toast.error('Gagal mengajukan izin sakit');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Ajukan Izin Sakit</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="bg-orange-50 rounded-lg p-3 text-sm">
            <p className="font-medium text-orange-700">Kuota Sakit: {pegawai.sisaSakit ?? 5}/5 per tahun</p>
            <p className="text-xs text-orange-600 mt-1">
              Jika kuota sakit habis, {pegawai.sisaCuti} hari cuti akan dipotong secara otomatis.
            </p>
          </div>
          <div>
            <Label>Tanggal Mulai *</Label>
            <Input type="date" value={tanggalMulai} onChange={(e) => setTanggalMulai(e.target.value)} />
          </div>
          <div>
            <Label>Tanggal Berakhir *</Label>
            <Input type="date" value={tanggalBerakhir} onChange={(e) => setTanggalBerakhir(e.target.value)} />
          </div>
          <div>
            <Label>Surat Dokter</Label>
            <div className="mt-1">
              {suratDokter ? (
                <div className="relative w-24 h-24 rounded-lg overflow-hidden border">
                  <img src={suratDokter} alt="Surat Dokter" className="w-full h-full object-cover" />
                  <button
                    onClick={() => setSuratDokter('')}
                    className="absolute top-1 right-1 bg-black/50 rounded-full p-0.5"
                  >
                    <X className="w-3 h-3 text-white" />
                  </button>
                </div>
              ) : (
                <label className="flex w-24 h-24 items-center justify-center rounded-lg border-2 border-dashed border-gray-300 cursor-pointer hover:border-orange-400 transition-colors">
                  <Camera className="w-6 h-6 text-gray-400" />
                  <input type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
                </label>
              )}
            </div>
          </div>
          <div>
            <Label>Keterangan (opsional)</Label>
            <Textarea value={keterangan} onChange={(e) => setKeterangan(e.target.value)} placeholder="Keterangan tambahan..." />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Batal</Button>
          <Button onClick={handleSubmit} disabled={saving} className="bg-gradient-to-r from-orange-500 to-orange-600">
            {saving && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
            Ajukan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ============ TARUNA PIMPINAN TAB ============
function TarunaTab({ pegawai }: { pegawai: Pegawai }) {
  const [tarunaList, setTarunaList] = useState<TarunaPimpinan[]>([]);
  const [loading, setLoading] = useState(true);
  const [editTaruna, setEditTaruna] = useState<TarunaPimpinan | null>(null);

  const fetchTaruna = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/taruna-pimpinan?pegawaiId=${pegawai.id}&limit=50`);
      const json = await res.json();
      if (json.data) setTarunaList(json.data);
    } catch {
      toast.error('Gagal memuat data taruna');
    } finally {
      setLoading(false);
    }
  }, [pegawai.id]);

  useEffect(() => {
    fetchTaruna();
  }, [fetchTaruna]);

  const activeTaruna = tarunaList.filter((t) => t.status === 'Aktif');
  const completedTaruna = tarunaList.filter((t) => t.status === 'Selesai');

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <h2 className="text-lg font-bold text-gray-800">Taruna Pimpinan</h2>

      {loading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin text-orange-500" />
        </div>
      ) : tarunaList.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-gray-500">
            Belum ada taruna yang ditugaskan
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Active Taruna - Notification-style cards */}
          {activeTaruna.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-orange-700">
                <Bell className="w-4 h-4" />
                <span>Taruna Aktif ({activeTaruna.length})</span>
              </div>
              {activeTaruna.map((t) => (
                <Card
                  key={t.id}
                  className="border-l-4 border-l-orange-400 bg-orange-50/50 hover:shadow-md transition-shadow cursor-pointer"
                  onClick={() => setEditTaruna(t)}
                >
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex items-start gap-2">
                        <div className="mt-0.5">
                          {t.jenisTaruna === 'Mendesak' ? (
                            <AlertTriangle className="w-4 h-4 text-red-500" />
                          ) : (
                            <Clock className="w-4 h-4 text-orange-500" />
                          )}
                        </div>
                        <div>
                          <p className="font-medium text-sm">{t.namaTaruna}</p>
                          <p className="text-xs text-gray-500">{t.tanggalBulanTahun}</p>
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <Badge className={t.jenisTaruna === 'Mendesak' ? 'bg-red-100 text-red-800 border-red-300' : 'bg-orange-100 text-orange-800 border-orange-300'}>
                          {t.jenisTaruna}
                        </Badge>
                        <Badge className="bg-green-100 text-green-800 border-green-300">{t.status}</Badge>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 mt-2">
                      <Progress value={t.progress} className="flex-1 h-2" />
                      <span className="text-xs font-medium text-orange-700">{t.progress}%</span>
                    </div>
                    {t.laporanKerja && t.laporanKerja.length > 0 && (
                      <p className="text-xs text-gray-500 mt-2">
                        {t.laporanKerja.length} laporan terkait
                      </p>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* Completed Taruna */}
          {completedTaruna.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-gray-600">
                <CheckCircle2 className="w-4 h-4" />
                <span>Selesai ({completedTaruna.length})</span>
              </div>
              {completedTaruna.map((t) => (
                <Card
                  key={t.id}
                  className="hover:shadow-md transition-shadow cursor-pointer opacity-75"
                  onClick={() => setEditTaruna(t)}
                >
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <p className="font-medium text-sm">{t.namaTaruna}</p>
                        <p className="text-xs text-gray-500">{t.tanggalBulanTahun}</p>
                      </div>
                      <div className="flex gap-1">
                        <Badge className={getStatusBadgeClass(t.jenisTaruna)}>{t.jenisTaruna}</Badge>
                        <Badge className={getStatusBadgeClass(t.status)}>{t.status}</Badge>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Progress value={t.progress} className="flex-1 h-1.5" />
                      <span className="text-xs text-gray-500">{t.progress}%</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </>
      )}

      <EditTarunaDialog
        open={!!editTaruna}
        onOpenChange={(v) => { if (!v) setEditTaruna(null); }}
        taruna={editTaruna}
        onUpdated={fetchTaruna}
      />
    </div>
  );
}

function EditTarunaDialog({
  open, onOpenChange, taruna, onUpdated,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  taruna: TarunaPimpinan | null;
  onUpdated: () => void;
}) {
  const [progress, setProgress] = useState(0);
  const [foto50, setFoto50] = useState('');
  const [foto100, setFoto100] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (taruna) {
      setProgress(taruna.progress);
      setFoto50('');
      setFoto100('');
    }
  }, [taruna]);

  if (!taruna) return null;

  const handlePhotoUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (v: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        const base64 = await fileToBase64(file);
        setter(base64);
      } catch {
        toast.error('Gagal mengunggah foto');
      }
    }
  };

  const handleSubmit = async () => {
    setSaving(true);
    try {
      const body: Record<string, unknown> = { id: taruna.id, progress };
      if (progress === 50 && foto50) body.fotoPekerjaan50 = foto50;
      if (progress === 100 && foto100) body.fotoPekerjaan100 = foto100;

      const res = await fetch('/api/taruna-pimpinan', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (json.data) {
        toast.success('Taruna berhasil diperbarui');
        onOpenChange(false);
        onUpdated();
      } else {
        toast.error(json.error || 'Gagal memperbarui taruna');
      }
    } catch {
      toast.error('Gagal memperbarui taruna');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Update Taruna</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="bg-gray-50 rounded-lg p-3">
            <p className="font-medium text-sm">{taruna.namaTaruna}</p>
            <div className="flex gap-1 mt-1">
              <Badge className={getStatusBadgeClass(taruna.jenisTaruna)}>{taruna.jenisTaruna}</Badge>
              <Badge className={getStatusBadgeClass(taruna.status)}>{taruna.status}</Badge>
            </div>
          </div>

          <div>
            <Label>Progress</Label>
            <Select value={String(progress)} onValueChange={(v) => setProgress(Number(v))}>
              <SelectTrigger className="w-full mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="0">0% - Baru</SelectItem>
                <SelectItem value="50">50% - Setengah</SelectItem>
                <SelectItem value="100">100% - Selesai</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Progress value={progress} className="h-2" />

          {progress >= 50 && (
            <div>
              <Label>Foto 50%</Label>
              <div className="mt-1 flex gap-2">
                {taruna.fotoPekerjaan50 && !foto50 && (
                  <div className="w-16 h-16 rounded border overflow-hidden">
                    <img src={taruna.fotoPekerjaan50} alt="50%" className="w-full h-full object-cover" />
                  </div>
                )}
                {foto50 ? (
                  <div className="relative w-24 h-24 rounded-lg overflow-hidden border">
                    <img src={foto50} alt="50%" className="w-full h-full object-cover" />
                    <button onClick={() => setFoto50('')} className="absolute top-1 right-1 bg-black/50 rounded-full p-0.5">
                      <X className="w-3 h-3 text-white" />
                    </button>
                  </div>
                ) : !taruna.fotoPekerjaan50 && (
                  <label className="flex w-24 h-24 items-center justify-center rounded-lg border-2 border-dashed border-gray-300 cursor-pointer hover:border-orange-400 transition-colors">
                    <Upload className="w-5 h-5 text-gray-400" />
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => handlePhotoUpload(e, setFoto50)} />
                  </label>
                )}
              </div>
            </div>
          )}

          {progress >= 100 && (
            <div>
              <Label>Foto 100%</Label>
              <div className="mt-1 flex gap-2">
                {taruna.fotoPekerjaan100 && !foto100 && (
                  <div className="w-16 h-16 rounded border overflow-hidden">
                    <img src={taruna.fotoPekerjaan100} alt="100%" className="w-full h-full object-cover" />
                  </div>
                )}
                {foto100 ? (
                  <div className="relative w-24 h-24 rounded-lg overflow-hidden border">
                    <img src={foto100} alt="100%" className="w-full h-full object-cover" />
                    <button onClick={() => setFoto100('')} className="absolute top-1 right-1 bg-black/50 rounded-full p-0.5">
                      <X className="w-3 h-3 text-white" />
                    </button>
                  </div>
                ) : !taruna.fotoPekerjaan100 && (
                  <label className="flex w-24 h-24 items-center justify-center rounded-lg border-2 border-dashed border-gray-300 cursor-pointer hover:border-orange-400 transition-colors">
                    <Upload className="w-5 h-5 text-gray-400" />
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => handlePhotoUpload(e, setFoto100)} />
                  </label>
                )}
              </div>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Batal</Button>
          <Button onClick={handleSubmit} disabled={saving} className="bg-gradient-to-r from-orange-500 to-orange-600">
            {saving && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
            Update
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
