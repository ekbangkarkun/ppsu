'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, Users, ClipboardCheck, FileText, Plane,
  CalendarDays, Shield, Menu, X, Download, Printer,
  Plus, Pencil, Trash2, Search, Loader2, Eye, RefreshCw,
  UsersRound, Clock, AlertCircle, CheckCircle, BarChart3, Bell,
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
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from '@/components/ui/alert-dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea } from '@/components/ui/scroll-area';
import { toast } from 'sonner';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import {
  exportToCSV, printView, formatDate, getTodayString, getWibNow,
  fileToBase64, getStatusBadgeClass, getProgressColor, getProgressLabel,
} from './shared/export-helpers';

type AdminTab = 'overview' | 'pegawai' | 'absensi' | 'apel' | 'laporan' | 'cuti' | 'jadwal' | 'taruna';

const sidebarItems: { key: AdminTab; label: string; icon: React.ReactNode }[] = [
  { key: 'overview', label: 'Dashboard', icon: <LayoutDashboard className="w-5 h-5" /> },
  { key: 'pegawai', label: 'Pegawai', icon: <Users className="w-5 h-5" /> },
  { key: 'absensi', label: 'Rekap Absensi', icon: <ClipboardCheck className="w-5 h-5" /> },
  { key: 'apel', label: 'Rekap Apel', icon: <Bell className="w-5 h-5" /> },
  { key: 'laporan', label: 'Rekap Laporan', icon: <FileText className="w-5 h-5" /> },
  { key: 'cuti', label: 'Rekap Cuti', icon: <Plane className="w-5 h-5" /> },
  { key: 'jadwal', label: 'Generate Jadwal', icon: <CalendarDays className="w-5 h-5" /> },
  { key: 'taruna', label: 'Manajemen Taruna', icon: <Shield className="w-5 h-5" /> },
];

function AdminSidebarContent({ activeTab, onTabChange }: { activeTab: AdminTab; onTabChange: (tab: AdminTab) => void }) {
  return (
    <div className="flex flex-col gap-1 p-3">
      {sidebarItems.map((item) => (
        <button
          key={item.key}
          onClick={() => onTabChange(item.key)}
          className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
            activeTab === item.key
              ? 'bg-orange-50 text-orange-600 border border-orange-200'
              : 'text-gray-600 hover:bg-gray-50'
          }`}
        >
          {item.icon}
          {item.label}
        </button>
      ))}
    </div>
  );
}

export function AdminView() {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleTabChange = (tab: AdminTab) => {
    setActiveTab(tab);
    setSidebarOpen(false);
  };

  return (
    <div className="flex min-h-[calc(100vh-120px)]">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex flex-col w-60 bg-white border-r no-print">
        <div className="p-4 border-b">
          <h2 className="font-bold text-gray-800 flex items-center gap-2">
            <Shield className="w-5 h-5 text-orange-500" />
            Admin Panel
          </h2>
        </div>
        <ScrollArea className="flex-1">
          <AdminSidebarContent activeTab={activeTab} onTabChange={handleTabChange} />
        </ScrollArea>
      </aside>

      {/* Mobile sidebar */}
      <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
        <SheetTrigger asChild className="md:hidden fixed top-16 left-2 z-30 no-print">
          <Button variant="outline" size="icon" className="bg-white shadow-md">
            <Menu className="w-5 h-5" />
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-60 p-0">
          <div className="p-4 border-b flex justify-between items-center">
            <h2 className="font-bold text-gray-800 flex items-center gap-2">
              <Shield className="w-5 h-5 text-orange-500" />
              Admin Panel
            </h2>
          </div>
          <AdminSidebarContent activeTab={activeTab} onTabChange={handleTabChange} />
        </SheetContent>
      </Sheet>

      {/* Main content */}
      <main className="flex-1 p-4 md:p-6 overflow-auto print-area">
        <AnimatePresence mode="wait">
          {activeTab === 'overview' && (
            <motion.div key="overview" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <OverviewTab />
            </motion.div>
          )}
          {activeTab === 'pegawai' && (
            <motion.div key="pegawai" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <PegawaiTab />
            </motion.div>
          )}
          {activeTab === 'absensi' && (
            <motion.div key="absensi" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <AbsensiRecapTab />
            </motion.div>
          )}
          {activeTab === 'apel' && (
            <motion.div key="apel" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <ApelRecapTab />
            </motion.div>
          )}
          {activeTab === 'laporan' && (
            <motion.div key="laporan" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <LaporanRecapTab />
            </motion.div>
          )}
          {activeTab === 'cuti' && (
            <motion.div key="cuti" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <CutiRecapTab />
            </motion.div>
          )}
          {activeTab === 'jadwal' && (
            <motion.div key="jadwal" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <JadwalGenerateTab />
            </motion.div>
          )}
          {activeTab === 'taruna' && (
            <motion.div key="taruna" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <TarunaManageTab />
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

// ============ OVERVIEW TAB ============
function OverviewTab() {
  const [stats, setStats] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/dashboard');
      const json = await res.json();
      if (json.data) setStats(json.data);
    } catch {
      toast.error('Gagal memuat data dashboard');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-orange-500" />
      </div>
    );
  }

  if (!stats) return null;

  const s = stats as {
    totalPegawai: number;
    hadirHariIni: number;
    belumCheckOut: number;
    attendancePercentage: number;
    jadwalHariIni: number;
    cuti: { pending: number; disetujui: number; ditolak: number };
    laporan: { hariIni: number; progress: { baru: number; setengah: number; selesai: number } };
    taruna: { aktif: number; selesai: number };
    pegawaiByGroup: { group: string; count: number }[];
    pegawaiByJabatan: { jabatan: string; count: number }[];
    recentAbsensi: Array<{ id: string; nama: string; jamMasuk: string; jamPulang: string; tanggal: string; pegawai: { nama: string; jabatan: string } }>;
    recentCuti: Array<{ id: string; nama: string; status: string; tanggalMulai: string; tanggalBerakhir: string; pegawai: { nama: string } }>;
    recentLaporan: Array<{ id: string; nama: string; pekerjaan: string; progress: number; pegawai: { nama: string } }>;
    today: string;
  };

  const chartData = s.pegawaiByGroup.map((g) => ({
    name: g.group,
    pegawai: g.count,
  }));

  const statCards = [
    { label: 'Total Pegawai', value: s.totalPegawai, icon: <Users className="w-6 h-6" />, color: 'text-blue-600' },
    { label: 'Hadir Hari Ini', value: s.hadirHariIni, icon: <CheckCircle className="w-6 h-6" />, color: 'text-green-600' },
    { label: 'Belum Check-out', value: s.belumCheckOut, icon: <Clock className="w-6 h-6" />, color: 'text-orange-600' },
    { label: 'Kehadiran %', value: `${s.attendancePercentage}%`, icon: <BarChart3 className="w-6 h-6" />, color: 'text-purple-600' },
    { label: 'Cuti Pending', value: s.cuti.pending, icon: <AlertCircle className="w-6 h-6" />, color: 'text-yellow-600' },
    { label: 'Laporan Hari Ini', value: s.laporan.hariIni, icon: <FileText className="w-6 h-6" />, color: 'text-indigo-600' },
    { label: 'Taruna Aktif', value: s.taruna.aktif, icon: <Shield className="w-6 h-6" />, color: 'text-red-600' },
    { label: 'Jadwal Hari Ini', value: s.jadwalHariIni, icon: <CalendarDays className="w-6 h-6" />, color: 'text-teal-600' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold text-gray-800">Dashboard Overview</h2>
        <Button variant="outline" size="sm" onClick={fetchStats}>
          <RefreshCw className="w-4 h-4 mr-1" /> Refresh
        </Button>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {statCards.map((card, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
          >
            <Card className="hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className={card.color}>{card.icon}</div>
                  <div>
                    <p className="text-2xl font-bold">{card.value}</p>
                    <p className="text-xs text-gray-500">{card.label}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Chart & Recent activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Pegawai per Group</CardTitle>
          </CardHeader>
          <CardContent>
            {chartData.length === 0 ? (
              <div className="h-64 flex items-center justify-center text-gray-400 text-sm">
                Belum ada data pegawai
              </div>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" fontSize={11} angle={-20} textAnchor="end" height={60} interval={0} />
                    <YAxis fontSize={12} />
                    <Tooltip />
                    <Bar dataKey="pegawai" fill="#f97316" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent activity */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Aktivitas Terbaru</CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-64">
              {s.recentAbsensi.length === 0 && s.recentCuti.length === 0 && s.recentLaporan.length === 0 ? (
                <div className="flex items-center justify-center h-full text-gray-400 text-sm">
                  Belum ada aktivitas
                </div>
              ) : (
                <div className="space-y-3">
                  {s.recentAbsensi.slice(0, 5).map((a) => (
                    <div key={a.id} className="flex items-center gap-2 text-sm">
                      <div className="w-2 h-2 rounded-full bg-green-500" />
                      <span className="text-gray-700 flex-1">{a.pegawai?.nama || a.nama} - Check in {a.jamMasuk}</span>
                      <span className="text-xs text-gray-400">{a.tanggal}</span>
                    </div>
                  ))}
                  {s.recentCuti.slice(0, 3).map((c) => (
                    <div key={c.id} className="flex items-center gap-2 text-sm">
                      <div className="w-2 h-2 rounded-full bg-yellow-500" />
                      <span className="text-gray-700 flex-1">{c.pegawai?.nama || c.nama} - Cuti {c.status}</span>
                    </div>
                  ))}
                  {s.recentLaporan.slice(0, 3).map((l) => (
                    <div key={l.id} className="flex items-center gap-2 text-sm">
                      <div className="w-2 h-2 rounded-full bg-blue-500" />
                      <span className="text-gray-700 flex-1">{l.pegawai?.nama || l.nama} - {l.pekerjaan?.slice(0, 30)}...</span>
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>
      </div>

      {/* Laporan progress summary */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Progress Laporan Kerja</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center">
              <p className="text-2xl font-bold text-gray-600">{s.laporan.progress.baru}</p>
              <p className="text-sm text-gray-500">Baru (0%)</p>
              <Progress value={0} className="mt-1 h-1.5" />
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-orange-600">{s.laporan.progress.setengah}</p>
              <p className="text-sm text-gray-500">Setengah (50%)</p>
              <Progress value={50} className="mt-1 h-1.5" />
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-green-600">{s.laporan.progress.selesai}</p>
              <p className="text-sm text-gray-500">Selesai (100%)</p>
              <Progress value={100} className="mt-1 h-1.5" />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ============ PEGAWAI TAB ============
function PegawaiTab() {
  const [pegawaiList, setPegawaiList] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showDialog, setShowDialog] = useState(false);
  const [editItem, setEditItem] = useState<Record<string, unknown> | null>(null);
  const [deleteItem, setDeleteItem] = useState<Record<string, unknown> | null>(null);

  const fetchPegawai = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/pegawai?page=${page}&limit=20&search=${search}`);
      const json = await res.json();
      if (json.data) {
        setPegawaiList(json.data);
        setTotalPages(json.pagination?.totalPages || 1);
      }
    } catch {
      toast.error('Gagal memuat data pegawai');
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    fetchPegawai();
  }, [fetchPegawai]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 no-print">
        <h2 className="text-xl font-bold text-gray-800">Manajemen Pegawai</h2>
        <div className="flex gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:flex-none">
            <Search className="absolute left-2.5 top-2.5 w-4 h-4 text-gray-400" />
            <Input
              placeholder="Cari pegawai..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="pl-8 w-full sm:w-60"
            />
          </div>
          <Button onClick={() => { setEditItem(null); setShowDialog(true); }} className="bg-gradient-to-r from-orange-500 to-orange-600">
            <Plus className="w-4 h-4 mr-1" /> Tambah
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-orange-500" /></div>
      ) : (
        <>
          <div className="rounded-lg border overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nama</TableHead>
                  <TableHead className="hidden sm:table-cell">Email</TableHead>
                  <TableHead>Jabatan</TableHead>
                  <TableHead className="hidden md:table-cell">Group</TableHead>
                  <TableHead className="hidden md:table-cell">Sisa Cuti</TableHead>
                  <TableHead className="text-right no-print">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pegawaiList.map((p) => (
                  <TableRow key={p.id as string}>
                    <TableCell className="font-medium">{p.nama as string}</TableCell>
                    <TableCell className="hidden sm:table-cell text-sm text-gray-500">{p.email as string}</TableCell>
                    <TableCell><Badge variant="outline" className={getStatusBadgeClass(p.jabatan as string)}>{p.jabatan as string}</Badge></TableCell>
                    <TableCell className="hidden md:table-cell">{p.groupKerja as string}</TableCell>
                    <TableCell className="hidden md:table-cell">{p.sisaCuti as number} hari</TableCell>
                    <TableCell className="text-right no-print">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" onClick={() => { setEditItem(p); setShowDialog(true); }}>
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="text-red-500" onClick={() => setDeleteItem(p)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {pegawaiList.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                      Tidak ada data pegawai
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex justify-center gap-2 no-print">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <span className="flex items-center text-sm text-gray-600">Hal {page} dari {totalPages}</span>
              <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          )}
        </>
      )}

      <PegawaiFormDialog
        open={showDialog}
        onOpenChange={setShowDialog}
        editItem={editItem}
        onSaved={fetchPegawai}
      />

      <DeleteConfirmDialog
        open={!!deleteItem}
        onOpenChange={(v) => { if (!v) setDeleteItem(null); }}
        title="Hapus Pegawai"
        description={`Yakin ingin menghapus pegawai "${deleteItem?.nama}"?`}
        onConfirm={async () => {
          if (!deleteItem) return;
          try {
            const res = await fetch('/api/pegawai', {
              method: 'DELETE',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ id: deleteItem.id }),
            });
            const json = await res.json();
            if (json.message) {
              toast.success('Pegawai berhasil dihapus');
              setDeleteItem(null);
              fetchPegawai();
            } else {
              toast.error(json.error || 'Gagal menghapus pegawai');
            }
          } catch {
            toast.error('Gagal menghapus pegawai');
          }
        }}
      />
    </div>
  );
}

function PegawaiFormDialog({
  open, onOpenChange, editItem, onSaved,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  editItem: Record<string, unknown> | null;
  onSaved: () => void;
}) {
  const [nama, setNama] = useState('');
  const [email, setEmail] = useState('');
  const [telepon, setTelepon] = useState('');
  const [jabatan, setJabatan] = useState('PPSU/PJLP');
  const [groupKerja, setGroupKerja] = useState('Reguler 1');
  const [sisaCuti, setSisaCuti] = useState('12');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (editItem) {
      setNama(editItem.nama as string || '');
      setEmail(editItem.email as string || '');
      setTelepon(editItem.telepon as string || '');
      setJabatan(editItem.jabatan as string || 'PPSU/PJLP');
      setGroupKerja(editItem.groupKerja as string || 'Reguler 1');
      setSisaCuti(String(editItem.sisaCuti ?? 12));
    } else {
      setNama(''); setEmail(''); setTelepon(''); setJabatan('PPSU/PJLP'); setGroupKerja('Reguler 1'); setSisaCuti('12');
    }
  }, [editItem, open]);

  const handleSubmit = async () => {
    if (!nama || !email || !telepon) {
      toast.error('Nama, email, dan telepon wajib diisi');
      return;
    }
    setSaving(true);
    try {
      const url = '/api/pegawai';
      const method = editItem ? 'PUT' : 'POST';
      const body: Record<string, unknown> = {
        nama, email, telepon, jabatan, groupKerja, sisaCuti: parseInt(sisaCuti),
      };
      if (editItem) body.id = editItem.id;

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (json.data || json.message) {
        toast.success(editItem ? 'Pegawai berhasil diperbarui' : 'Pegawai berhasil ditambahkan');
        onOpenChange(false);
        onSaved();
      } else {
        toast.error(json.error || 'Gagal menyimpan data');
      }
    } catch {
      toast.error('Gagal menyimpan data');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{editItem ? 'Edit Pegawai' : 'Tambah Pegawai'}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div><Label>Nama *</Label><Input value={nama} onChange={(e) => setNama(e.target.value)} /></div>
          <div><Label>Email *</Label><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          <div><Label>Telepon *</Label><Input value={telepon} onChange={(e) => setTelepon(e.target.value)} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Jabatan</Label>
              <Select value={jabatan} onValueChange={setJabatan}>
                <SelectTrigger className="w-full mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Kasi Ekbang">Kasi Ekbang</SelectItem>
                  <SelectItem value="Admin">Admin</SelectItem>
                  <SelectItem value="PPSU/PJLP">PPSU/PJLP</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Group Kerja</Label>
              <Select value={groupKerja} onValueChange={setGroupKerja}>
                <SelectTrigger className="w-full mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Reguler 1">Reguler 1 (Pagi-Siang)</SelectItem>
                  <SelectItem value="Reguler 2">Reguler 2 (Pagi-Siang)</SelectItem>
                  <SelectItem value="Reguler 3">Reguler 3 (Sore-Malam)</SelectItem>
                  <SelectItem value="Admin CS & Driver">Admin CS & Driver</SelectItem>
                  <SelectItem value="Jalur">Jalur</SelectItem>
                  <SelectItem value="PK">PK</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div><Label>Sisa Cuti</Label><Input type="number" value={sisaCuti} onChange={(e) => setSisaCuti(e.target.value)} /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Batal</Button>
          <Button onClick={handleSubmit} disabled={saving} className="bg-gradient-to-r from-orange-500 to-orange-600">
            {saving && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
            {editItem ? 'Simpan' : 'Tambah'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ============ ABSENSI RECAP TAB ============
function AbsensiRecapTab() {
  const [absensiList, setAbsensiList] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterTanggal, setFilterTanggal] = useState(getTodayString());
  const [filterPegawaiId, setFilterPegawaiId] = useState('');
  const [pegawaiList, setPegawaiList] = useState<Record<string, unknown>[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    fetch('/api/pegawai?limit=50').then(r => r.json()).then(j => { if (j.data) setPegawaiList(j.data); });
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (filterTanggal) params.set('tanggal', filterTanggal);
      if (filterPegawaiId) params.set('pegawaiId', filterPegawaiId);
      const res = await fetch(`/api/absensi?${params}`);
      const json = await res.json();
      if (json.data) {
        setAbsensiList(json.data);
        setTotalPages(json.pagination?.totalPages || 1);
      }
    } catch {
      toast.error('Gagal memuat data absensi');
    } finally {
      setLoading(false);
    }
  }, [page, filterTanggal, filterPegawaiId]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleExport = () => {
    const data = absensiList.map((a) => ({
      Nama: (a.pegawai as Record<string, string>)?.nama || a.nama,
      Jabatan: (a.pegawai as Record<string, string>)?.jabatan || '-',
      Tanggal: a.tanggal,
      JamMasuk: a.jamMasuk,
      JamPulang: a.jamPulang || '-',
      Latitude: a.latitude,
      Longitude: a.longitude,
    }));
    exportToCSV(data, `rekap-absensi-${filterTanggal || 'all'}`);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 no-print">
        <h2 className="text-xl font-bold text-gray-800">Rekap Absensi</h2>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handleExport}><Download className="w-4 h-4 mr-1" /> Export</Button>
          <Button variant="outline" size="sm" onClick={() => printView('Rekap Absensi')}><Printer className="w-4 h-4 mr-1" /> Cetak</Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 no-print">
        <div>
          <Label className="text-xs">Tanggal</Label>
          <Input type="date" value={filterTanggal} onChange={(e) => { setFilterTanggal(e.target.value); setPage(1); }} className="w-full sm:w-44" />
        </div>
        <div>
          <Label className="text-xs">Pegawai</Label>
          <Select value={filterPegawaiId} onValueChange={(v) => { setFilterPegawaiId(v === '_all' ? '' : v); setPage(1); }}>
            <SelectTrigger className="w-full sm:w-52"><SelectValue placeholder="Semua" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="_all">Semua Pegawai</SelectItem>
              {pegawaiList.map((p) => (
                <SelectItem key={p.id as string} value={p.id as string}>{p.nama as string}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-orange-500" /></div>
      ) : (
        <>
          <div className="rounded-lg border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nama</TableHead>
                  <TableHead>Tanggal</TableHead>
                  <TableHead>Jam Masuk</TableHead>
                  <TableHead>Jam Pulang</TableHead>
                  <TableHead className="hidden md:table-cell">Lokasi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {absensiList.map((a) => (
                  <TableRow key={a.id as string}>
                    <TableCell className="font-medium">{(a.pegawai as Record<string, string>)?.nama || a.nama as string}</TableCell>
                    <TableCell>{formatDate(a.tanggal as string)}</TableCell>
                    <TableCell>{a.jamMasuk as string || '-'}</TableCell>
                    <TableCell>{(a.jamPulang as string) || '-'}</TableCell>
                    <TableCell className="hidden md:table-cell text-xs text-gray-500">
                      {a.latitude ? `${a.latitude}, ${a.longitude}` : '-'}
                    </TableCell>
                  </TableRow>
                ))}
                {absensiList.length === 0 && (
                  <TableRow><TableCell colSpan={5} className="text-center py-8 text-gray-500">Tidak ada data</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </div>
          {totalPages > 1 && (
            <div className="flex justify-center gap-2 no-print">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}><ChevronLeft className="w-4 h-4" /></Button>
              <span className="flex items-center text-sm text-gray-600">Hal {page} dari {totalPages}</span>
              <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}><ChevronRight className="w-4 h-4" /></Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ============ APEL RECAP TAB ============
function ApelRecapTab() {
  const [apelList, setApelList] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterTanggal, setFilterTanggal] = useState(getTodayString());
  const [filterGroupKerja, setFilterGroupKerja] = useState('');
  const [filterJenis, setFilterJenis] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [photoView, setPhotoView] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (filterTanggal) params.set('tanggal', filterTanggal);
      if (filterGroupKerja) params.set('groupKerja', filterGroupKerja);
      if (filterJenis) params.set('jenis', filterJenis);
      const res = await fetch(`/api/apel?${params}`);
      const json = await res.json();
      if (json.data) {
        setApelList(json.data);
        setTotalPages(json.pagination?.totalPages || 1);
      }
    } catch {
      toast.error('Gagal memuat data apel');
    } finally {
      setLoading(false);
    }
  }, [page, filterTanggal, filterGroupKerja, filterJenis]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleExport = () => {
    const data = apelList.map((a) => ({
      Nama: (a.pegawai as Record<string, string>)?.nama || a.nama,
      Group: (a.pegawai as Record<string, string>)?.groupKerja || '-',
      Jenis: a.jenis,
      Status: a.status,
      Keterangan: a.keterangan,
      Tanggal: a.tanggal,
      Jam: a.jam,
    }));
    exportToCSV(data, `rekap-apel-${filterTanggal || 'all'}`);
  };

  const hadirCount = apelList.filter((a) => a.status === 'Hadir').length;
  const tidakHadirCount = apelList.filter((a) => a.status === 'Tidak Hadir').length;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 no-print">
        <h2 className="text-xl font-bold text-gray-800">Rekap Apel</h2>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handleExport}><Download className="w-4 h-4 mr-1" /> Export</Button>
          <Button variant="outline" size="sm" onClick={() => printView('Rekap Apel')}><Printer className="w-4 h-4 mr-1" /> Cetak</Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-gray-700">{apelList.length}</p>
            <p className="text-xs text-gray-500">Total Laporan</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-green-600">{hadirCount}</p>
            <p className="text-xs text-gray-500">Hadir</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-red-600">{tidakHadirCount}</p>
            <p className="text-xs text-gray-500">Tidak Hadir</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 no-print">
        <div>
          <Label className="text-xs">Tanggal</Label>
          <Input type="date" value={filterTanggal} onChange={(e) => { setFilterTanggal(e.target.value); setPage(1); }} className="w-full sm:w-44" />
        </div>
        <div>
          <Label className="text-xs">Group</Label>
          <Select value={filterGroupKerja} onValueChange={(v) => { setFilterGroupKerja(v === '_all' ? '' : v); setPage(1); }}>
            <SelectTrigger className="w-full sm:w-52"><SelectValue placeholder="Semua Group" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="_all">Semua Group</SelectItem>
              <SelectItem value="Reguler 1">Reguler 1</SelectItem>
              <SelectItem value="Reguler 2">Reguler 2</SelectItem>
              <SelectItem value="Reguler 3">Reguler 3</SelectItem>
              <SelectItem value="Admin CS & Driver">Admin CS & Driver</SelectItem>
              <SelectItem value="Jalur">Jalur</SelectItem>
              <SelectItem value="PK">PK</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label className="text-xs">Jenis</Label>
          <Select value={filterJenis} onValueChange={(v) => { setFilterJenis(v === '_all' ? '' : v); setPage(1); }}>
            <SelectTrigger className="w-full sm:w-36"><SelectValue placeholder="Semua" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="_all">Semua</SelectItem>
              <SelectItem value="Masuk">Apel Masuk</SelectItem>
              <SelectItem value="Pulang">Apel Pulang</SelectItem>
              <SelectItem value="Laporan">Apel Laporan</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-orange-500" /></div>
      ) : (
        <>
          <div className="rounded-lg border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nama</TableHead>
                  <TableHead>Group</TableHead>
                  <TableHead>Tanggal</TableHead>
                  <TableHead>Jenis</TableHead>
                  <TableHead>Jam</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Foto</TableHead>
                  <TableHead className="hidden md:table-cell">Keterangan</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {apelList.map((a) => (
                  <TableRow key={a.id as string}>
                    <TableCell className="font-medium">{(a.pegawai as Record<string, string>)?.nama || a.nama as string}</TableCell>
                    <TableCell>{(a.pegawai as Record<string, string>)?.groupKerja || '-'}</TableCell>
                    <TableCell>{formatDate(a.tanggal as string)}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={
                        a.jenis === 'Masuk' ? 'bg-amber-50 text-amber-800 border-amber-300' :
                        a.jenis === 'Pulang' ? 'bg-orange-50 text-orange-800 border-orange-300' :
                        'bg-blue-50 text-blue-800 border-blue-300'
                      }>
                        {a.jenis as string}
                      </Badge>
                    </TableCell>
                    <TableCell>{a.jam as string || '-'}</TableCell>
                    <TableCell>
                      <Badge className={a.status === 'Hadir' ? 'bg-green-100 text-green-800 border-green-300' : 'bg-red-100 text-red-800 border-red-300'}>
                        {a.status as string}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {a.foto ? (
                        <button onClick={() => setPhotoView(a.foto as string)} className="w-8 h-8 rounded border overflow-hidden hover:ring-2 ring-orange-400 transition-all">
                          <img src={a.foto as string} alt="Foto Apel" className="w-full h-full object-cover" />
                        </button>
                      ) : (
                        <span className="text-xs text-gray-400">-</span>
                      )}
                    </TableCell>
                    <TableCell className="hidden md:table-cell text-sm text-gray-500">{a.keterangan as string || '-'}</TableCell>
                  </TableRow>
                ))}
                {apelList.length === 0 && (
                  <TableRow><TableCell colSpan={8} className="text-center py-8 text-gray-500">Tidak ada data apel</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </div>
          {totalPages > 1 && (
            <div className="flex justify-center gap-2 no-print">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}><ChevronLeft className="w-4 h-4" /></Button>
              <span className="flex items-center text-sm text-gray-600">Hal {page} dari {totalPages}</span>
              <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}><ChevronRight className="w-4 h-4" /></Button>
            </div>
          )}
        </>
      )}

      {/* Photo view dialog */}
      <Dialog open={!!photoView} onOpenChange={(v) => { if (!v) setPhotoView(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Foto Apel</DialogTitle>
          </DialogHeader>
          {photoView && (
            <img src={photoView} alt="Foto Apel" className="w-full rounded-lg" />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ============ LAPORAN RECAP TAB ============
function LaporanRecapTab() {
  const [laporanList, setLaporanList] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterPegawaiId, setFilterPegawaiId] = useState('');
  const [filterProgress, setFilterProgress] = useState('');
  const [pegawaiList, setPegawaiList] = useState<Record<string, unknown>[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [photoView, setPhotoView] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/pegawai?limit=50').then(r => r.json()).then(j => { if (j.data) setPegawaiList(j.data); });
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (filterPegawaiId) params.set('pegawaiId', filterPegawaiId);
      if (filterProgress) params.set('progress', filterProgress);
      const res = await fetch(`/api/laporan-kerja?${params}`);
      const json = await res.json();
      if (json.data) {
        setLaporanList(json.data);
        setTotalPages(json.pagination?.totalPages || 1);
      }
    } catch {
      toast.error('Gagal memuat data laporan');
    } finally {
      setLoading(false);
    }
  }, [page, filterPegawaiId, filterProgress]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleExport = () => {
    const data = laporanList.map((l) => ({
      Nama: (l.pegawai as Record<string, string>)?.nama || l.nama,
      Pekerjaan: l.pekerjaan,
      Lokasi: l.lokasi,
      Tanggal: `${l.tanggal}/${l.bulan}/${l.tahun}`,
      Jam: l.jam,
      Progress: `${l.progress}%`,
      Status: getProgressLabel(l.progress as number),
    }));
    exportToCSV(data, 'rekap-laporan-kerja');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 no-print">
        <h2 className="text-xl font-bold text-gray-800">Rekap Laporan Kerja</h2>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handleExport}><Download className="w-4 h-4 mr-1" /> Export</Button>
          <Button variant="outline" size="sm" onClick={() => printView('Rekap Laporan Kerja')}><Printer className="w-4 h-4 mr-1" /> Cetak</Button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 no-print">
        <div>
          <Label className="text-xs">Pegawai</Label>
          <Select value={filterPegawaiId} onValueChange={(v) => { setFilterPegawaiId(v === '_all' ? '' : v); setPage(1); }}>
            <SelectTrigger className="w-full sm:w-52"><SelectValue placeholder="Semua" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="_all">Semua Pegawai</SelectItem>
              {pegawaiList.map((p) => (
                <SelectItem key={p.id as string} value={p.id as string}>{p.nama as string}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label className="text-xs">Progress</Label>
          <Select value={filterProgress} onValueChange={(v) => { setFilterProgress(v === '_all' ? '' : v); setPage(1); }}>
            <SelectTrigger className="w-full sm:w-40"><SelectValue placeholder="Semua" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="_all">Semua</SelectItem>
              <SelectItem value="0">0% - Baru</SelectItem>
              <SelectItem value="50">50% - Setengah</SelectItem>
              <SelectItem value="100">100% - Selesai</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-orange-500" /></div>
      ) : (
        <>
          <div className="rounded-lg border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Pegawai</TableHead>
                  <TableHead>Pekerjaan</TableHead>
                  <TableHead>Lokasi</TableHead>
                  <TableHead className="hidden md:table-cell">Tanggal</TableHead>
                  <TableHead>Progress</TableHead>
                  <TableHead className="hidden md:table-cell">Foto</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {laporanList.map((l) => (
                  <TableRow key={l.id as string}>
                    <TableCell className="font-medium">{(l.pegawai as Record<string, string>)?.nama || l.nama as string}</TableCell>
                    <TableCell className="max-w-48 truncate">{l.pekerjaan as string}</TableCell>
                    <TableCell className="hidden sm:table-cell">{l.lokasi as string}</TableCell>
                    <TableCell className="hidden md:table-cell text-sm">{l.tanggal as string}/{l.bulan as string}/{l.tahun as string}</TableCell>
                    <TableCell>
                      <Badge className={`${getProgressColor(l.progress as number)} text-xs`}>{l.progress as number}%</Badge>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <div className="flex gap-1">
                        {l.foto0 && <button onClick={() => setPhotoView(l.foto0 as string)} className="w-8 h-8 rounded border overflow-hidden"><img src={l.foto0 as string} alt="" className="w-full h-full object-cover" /></button>}
                        {l.foto50 && <button onClick={() => setPhotoView(l.foto50 as string)} className="w-8 h-8 rounded border overflow-hidden"><img src={l.foto50 as string} alt="" className="w-full h-full object-cover" /></button>}
                        {l.foto100 && <button onClick={() => setPhotoView(l.foto100 as string)} className="w-8 h-8 rounded border overflow-hidden"><img src={l.foto100 as string} alt="" className="w-full h-full object-cover" /></button>}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {laporanList.length === 0 && (
                  <TableRow><TableCell colSpan={6} className="text-center py-8 text-gray-500">Tidak ada data</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </div>
          {totalPages > 1 && (
            <div className="flex justify-center gap-2 no-print">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}><ChevronLeft className="w-4 h-4" /></Button>
              <span className="flex items-center text-sm text-gray-600">Hal {page} dari {totalPages}</span>
              <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}><ChevronRight className="w-4 h-4" /></Button>
            </div>
          )}
        </>
      )}

      <Dialog open={!!photoView} onOpenChange={(v) => { if (!v) setPhotoView(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Foto Laporan</DialogTitle></DialogHeader>
          {photoView && <img src={photoView} alt="Foto" className="w-full rounded-lg" />}
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ============ CUTI RECAP TAB ============
function CutiRecapTab() {
  const [cutiList, setCutiList] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (filterStatus) params.set('status', filterStatus);
      const res = await fetch(`/api/cuti?${params}`);
      const json = await res.json();
      if (json.data) {
        setCutiList(json.data);
        setTotalPages(json.pagination?.totalPages || 1);
      }
    } catch {
      toast.error('Gagal memuat data cuti');
    } finally {
      setLoading(false);
    }
  }, [page, filterStatus]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleExport = () => {
    const data = cutiList.map((c) => ({
      Nama: (c.pegawai as Record<string, string>)?.nama || c.nama,
      Jabatan: (c.pegawai as Record<string, string>)?.jabatan || '-',
      TanggalMulai: c.tanggalMulai,
      TanggalBerakhir: c.tanggalBerakhir,
      Alasan: c.alasan,
      SisaCuti: c.sisaCuti,
      Status: c.status,
    }));
    exportToCSV(data, 'rekap-cuti');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 no-print">
        <h2 className="text-xl font-bold text-gray-800">Rekap Cuti</h2>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handleExport}><Download className="w-4 h-4 mr-1" /> Export</Button>
          <Button variant="outline" size="sm" onClick={() => printView('Rekap Cuti')}><Printer className="w-4 h-4 mr-1" /> Cetak</Button>
        </div>
      </div>

      <div className="no-print">
        <Label className="text-xs">Status</Label>
        <Select value={filterStatus} onValueChange={(v) => { setFilterStatus(v === '_all' ? '' : v); setPage(1); }}>
          <SelectTrigger className="w-full sm:w-44"><SelectValue placeholder="Semua" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="_all">Semua</SelectItem>
            <SelectItem value="Pending">Pending</SelectItem>
            <SelectItem value="Disetujui">Disetujui</SelectItem>
            <SelectItem value="Ditolak">Ditolak</SelectItem>
            <SelectItem value="Dibatalkan">Dibatalkan</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-orange-500" /></div>
      ) : (
        <>
          <div className="rounded-lg border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Pegawai</TableHead>
                  <TableHead>Mulai</TableHead>
                  <TableHead>Berakhir</TableHead>
                  <TableHead className="hidden md:table-cell">Alasan</TableHead>
                  <TableHead>Sisa Cuti</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {cutiList.map((c) => (
                  <TableRow key={c.id as string}>
                    <TableCell className="font-medium">{(c.pegawai as Record<string, string>)?.nama || c.nama as string}</TableCell>
                    <TableCell>{formatDate(c.tanggalMulai as string)}</TableCell>
                    <TableCell>{formatDate(c.tanggalBerakhir as string)}</TableCell>
                    <TableCell className="hidden md:table-cell max-w-48 truncate">{c.alasan as string}</TableCell>
                    <TableCell>{c.sisaCuti as number}</TableCell>
                    <TableCell><Badge className={getStatusBadgeClass(c.status as string)}>{c.status as string}</Badge></TableCell>
                  </TableRow>
                ))}
                {cutiList.length === 0 && (
                  <TableRow><TableCell colSpan={6} className="text-center py-8 text-gray-500">Tidak ada data</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </div>
          {totalPages > 1 && (
            <div className="flex justify-center gap-2 no-print">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}><ChevronLeft className="w-4 h-4" /></Button>
              <span className="flex items-center text-sm text-gray-600">Hal {page} dari {totalPages}</span>
              <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}><ChevronRight className="w-4 h-4" /></Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ============ JADWAL GENERATE TAB ============
function JadwalGenerateTab() {
  const [tahun, setTahun] = useState(String(new Date().getFullYear()));
  const [bulan, setBulan] = useState(String(new Date().getMonth() + 1));
  const [group, setGroup] = useState('');
  const [generating, setGenerating] = useState(false);
  const [jadwalList, setJadwalList] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState(false);

  const fetchPreview = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ tahun, bulan, limit: '310' });
      if (group) params.set('group', group);
      const res = await fetch(`/api/jadwal-kerja?${params}`);
      const json = await res.json();
      if (json.data) setJadwalList(json.data);
    } catch {
      toast.error('Gagal memuat jadwal');
    } finally {
      setLoading(false);
    }
  }, [tahun, bulan, group]);

  useEffect(() => { if (preview) fetchPreview(); }, [preview, fetchPreview]);

  const handleGenerate = async () => {
    if (!tahun || !bulan) {
      toast.error('Tahun dan bulan wajib diisi');
      return;
    }
    setGenerating(true);
    try {
      const body: Record<string, unknown> = { action: 'generate', tahun: parseInt(tahun), bulan: parseInt(bulan) };
      if (group) body.group = group;

      const res = await fetch('/api/jadwal-kerja', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (json.data) {
        toast.success(`Berhasil generate ${json.data.generated} jadwal kerja`);
        setPreview(true);
        fetchPreview();
      } else {
        toast.error(json.error || 'Gagal generate jadwal');
      }
    } catch {
      toast.error('Gagal generate jadwal');
    } finally {
      setGenerating(false);
    }
  };

  const handleExport = () => {
    const data = jadwalList.map((j) => ({
      Nama: j.nama,
      Group: j.group,
      Tanggal: `${j.tanggal}/${j.bulan}/${j.tahun}`,
      Shift: j.shift,
      Status: j.status,
    }));
    exportToCSV(data, `jadwal-kerja-${tahun}-${bulan}`);
  };

  const monthNames = ['', 'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-gray-800">Generate Jadwal Kerja</h2>

      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div>
              <Label>Tahun</Label>
              <Input type="number" value={tahun} onChange={(e) => setTahun(e.target.value)} />
            </div>
            <div>
              <Label>Bulan</Label>
              <Select value={bulan} onValueChange={setBulan}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {monthNames.slice(1).map((m, i) => (
                    <SelectItem key={i} value={String(i + 1)}>{m}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Group</Label>
              <Select value={group} onValueChange={(v) => setGroup(v === '_all' ? '' : v)}>
                <SelectTrigger className="w-full"><SelectValue placeholder="Semua" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="_all">Semua Group</SelectItem>
                  <SelectItem value="Reguler 1">Reguler 1 (Pagi-Siang)</SelectItem>
                  <SelectItem value="Reguler 2">Reguler 2 (Pagi-Siang)</SelectItem>
                  <SelectItem value="Reguler 3">Reguler 3 (Sore-Malam)</SelectItem>
                  <SelectItem value="Admin CS & Driver">Admin CS & Driver</SelectItem>
                  <SelectItem value="Jalur">Jalur</SelectItem>
                  <SelectItem value="PK">PK</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end">
              <Button onClick={handleGenerate} disabled={generating} className="w-full bg-gradient-to-r from-orange-500 to-orange-600">
                {generating ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <RefreshCw className="w-4 h-4 mr-2" />}
                Generate
              </Button>
            </div>
          </div>
          <div className="mt-3 flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setPreview(true)}>
              <Eye className="w-4 h-4 mr-1" /> Lihat Preview
            </Button>
          </div>
        </CardContent>
      </Card>

      {preview && (
        <div className="space-y-3">
          <div className="flex justify-between items-center no-print">
            <h3 className="font-bold text-gray-700">Preview Jadwal - {monthNames[parseInt(bulan)]} {tahun}</h3>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={handleExport}><Download className="w-4 h-4 mr-1" /> Export</Button>
              <Button variant="outline" size="sm" onClick={() => printView('Jadwal Kerja')}><Printer className="w-4 h-4 mr-1" /> Cetak</Button>
            </div>
          </div>
          {loading ? (
            <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-orange-500" /></div>
          ) : (
            <div className="rounded-lg border overflow-x-auto max-h-96 overflow-y-auto custom-scrollbar">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nama</TableHead>
                    <TableHead>Group</TableHead>
                    <TableHead>Tanggal</TableHead>
                    <TableHead>Shift</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {jadwalList.map((j, i) => (
                    <TableRow key={i}>
                      <TableCell className="font-medium">{j.nama as string}</TableCell>
                      <TableCell>Group {j.group as string}</TableCell>
                      <TableCell>{j.tanggal as number}/{j.bulan as number}/{j.tahun as number}</TableCell>
                      <TableCell><Badge className={getStatusBadgeClass(j.shift as string)}>{j.shift as string}</Badge></TableCell>
                      <TableCell><Badge className={getStatusBadgeClass(j.status as string)}>{j.status as string}</Badge></TableCell>
                    </TableRow>
                  ))}
                  {jadwalList.length === 0 && (
                    <TableRow><TableCell colSpan={5} className="text-center py-8 text-gray-500">Tidak ada jadwal</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ============ TARUNA MANAGE TAB ============
interface TarunaPimpinan {
  id: string;
  namaTaruna: string;
  jenisTaruna: string;
  pegawaiId: string;
  pegawaiNama: string;
  tanggalBulanTahun: string;
  lokasi: string;
  tanggalMulai: string;
  tanggalBerakhir: string;
  progress: number;
  status: string;
  fotoPekerjaan0?: string;
  fotoPekerjaan50?: string;
  fotoPekerjaan100?: string;
  laporanKerja?: Record<string, unknown>[];
}

function TarunaManageTab() {
  const [tarunaList, setTarunaList] = useState<TarunaPimpinan[]>([]);
  const [availablePegawai, setAvailablePegawai] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [viewTaruna, setViewTaruna] = useState<TarunaPimpinan | null>(null);
  const [deleteItem, setDeleteItem] = useState<TarunaPimpinan | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchAvailablePegawai = useCallback(async () => {
    try {
      const res = await fetch('/api/taruna-pimpinan?availablePegawai=true');
      const json = await res.json();
      if (json.data) setAvailablePegawai(json.data);
    } catch {/* ignore */}
  }, []);

  useEffect(() => { fetchAvailablePegawai(); }, [fetchAvailablePegawai]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/taruna-pimpinan?page=${page}&limit=20`);
      const json = await res.json();
      if (json.data) {
        setTarunaList(json.data);
        setTotalPages(json.pagination?.totalPages || 1);
      }
    } catch {
      toast.error('Gagal memuat data taruna');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleExportDaftarHadir = () => {
    const data = tarunaList.map((t) => ({
      NamaTaruna: t.namaTaruna,
      Jenis: t.jenisTaruna,
      Pegawai: t.pegawaiNama,
      Tanggal: t.tanggalBulanTahun,
      Lokasi: t.lokasi,
      TanggalMulai: t.tanggalMulai,
      TanggalBerakhir: t.tanggalBerakhir,
      Progress: `${t.progress}%`,
      Status: t.status,
    }));
    exportToCSV(data, 'daftar-hadir-taruna');
  };

  const handleExportRekap = () => {
    const data = tarunaList.map((t) => ({
      NamaTaruna: t.namaTaruna,
      Jenis: t.jenisTaruna,
      Pegawai: t.pegawaiNama,
      Tanggal: t.tanggalBulanTahun,
      Lokasi: t.lokasi,
      TanggalMulai: t.tanggalMulai,
      TanggalBerakhir: t.tanggalBerakhir,
      Progress: `${t.progress}%`,
      Status: t.status,
      JumlahLaporan: Array.isArray(t.laporanKerja) ? t.laporanKerja.length : 0,
    }));
    exportToCSV(data, 'rekap-taruna');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 no-print">
        <h2 className="text-xl font-bold text-gray-800">Manajemen Taruna Pimpinan</h2>
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" size="sm" onClick={handleExportDaftarHadir}><Download className="w-4 h-4 mr-1" /> Daftar Hadir</Button>
          <Button variant="outline" size="sm" onClick={handleExportRekap}><Download className="w-4 h-4 mr-1" /> Rekap</Button>
          <Button onClick={() => setShowCreate(true)} className="bg-gradient-to-r from-orange-500 to-orange-600" size="sm">
            <Plus className="w-4 h-4 mr-1" /> Tambah
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-orange-500" /></div>
      ) : (
        <>
          <div className="rounded-lg border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nama Taruna</TableHead>
                  <TableHead>Pegawai</TableHead>
                  <TableHead>Jenis</TableHead>
                  <TableHead className="hidden md:table-cell">Tanggal</TableHead>
                  <TableHead className="hidden lg:table-cell">Lokasi</TableHead>
                  <TableHead className="hidden lg:table-cell">Tgl Mulai</TableHead>
                  <TableHead className="hidden lg:table-cell">Tgl Berakhir</TableHead>
                  <TableHead>Progress</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right no-print">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tarunaList.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell className="font-medium">{t.namaTaruna}</TableCell>
                    <TableCell>{t.pegawaiNama}</TableCell>
                    <TableCell><Badge className={getStatusBadgeClass(t.jenisTaruna)}>{t.jenisTaruna}</Badge></TableCell>
                    <TableCell className="hidden md:table-cell">{t.tanggalBulanTahun}</TableCell>
                    <TableCell className="hidden lg:table-cell">{t.lokasi || '-'}</TableCell>
                    <TableCell className="hidden lg:table-cell">{t.tanggalMulai || '-'}</TableCell>
                    <TableCell className="hidden lg:table-cell">{t.tanggalBerakhir || '-'}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Progress value={t.progress} className="w-16 h-1.5" />
                        <span className="text-xs">{t.progress}%</span>
                      </div>
                    </TableCell>
                    <TableCell><Badge className={getStatusBadgeClass(t.status)}>{t.status}</Badge></TableCell>
                    <TableCell className="text-right no-print">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" onClick={() => setViewTaruna(t)}>
                          <Eye className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="text-red-500" onClick={() => setDeleteItem(t)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {tarunaList.length === 0 && (
                  <TableRow><TableCell colSpan={10} className="text-center py-8 text-gray-500">Tidak ada data</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </div>
          {totalPages > 1 && (
            <div className="flex justify-center gap-2 no-print">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}><ChevronLeft className="w-4 h-4" /></Button>
              <span className="flex items-center text-sm text-gray-600">Hal {page} dari {totalPages}</span>
              <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}><ChevronRight className="w-4 h-4" /></Button>
            </div>
          )}
        </>
      )}

      <CreateTarunaDialog open={showCreate} onOpenChange={setShowCreate} availablePegawai={availablePegawai} onCreated={() => { fetchData(); fetchAvailablePegawai(); }} />
      <ViewTarunaDialog open={!!viewTaruna} onOpenChange={(v) => { if (!v) setViewTaruna(null); }} taruna={viewTaruna} />
      <DeleteConfirmDialog
        open={!!deleteItem}
        onOpenChange={(v) => { if (!v) setDeleteItem(null); }}
        title="Hapus Taruna"
        description={`Yakin ingin menghapus taruna "${deleteItem?.namaTaruna}"?`}
        onConfirm={async () => {
          if (!deleteItem) return;
          try {
            const res = await fetch('/api/taruna-pimpinan', {
              method: 'DELETE', headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ id: deleteItem.id }),
            });
            const json = await res.json();
            if (json.message) {
              toast.success('Taruna berhasil dihapus');
              setDeleteItem(null);
              fetchData();
              fetchAvailablePegawai();
            } else { toast.error(json.error || 'Gagal menghapus'); }
          } catch { toast.error('Gagal menghapus'); }
        }}
      />
    </div>
  );
}

function CreateTarunaDialog({ open, onOpenChange, availablePegawai, onCreated }: {
  open: boolean; onOpenChange: (v: boolean) => void;
  availablePegawai: Record<string, unknown>[];
  onCreated: () => void;
}) {
  const [pegawaiId, setPegawaiId] = useState('');
  const [namaTaruna, setNamaTaruna] = useState('');
  const [jenisTaruna, setJenisTaruna] = useState('Terjadwal');
  const [lokasi, setLokasi] = useState('');
  const [tanggalMulai, setTanggalMulai] = useState('');
  const [tanggalBerakhir, setTanggalBerakhir] = useState('');
  const [saving, setSaving] = useState(false);

  const selectedP = availablePegawai.find((p) => p.id === pegawaiId);

  const handleSubmit = async () => {
    if (!pegawaiId || !namaTaruna) {
      toast.error('Pegawai dan nama taruna wajib diisi');
      return;
    }
    setSaving(true);
    try {
      const wib = getWibNow();
      const dateStr = `${String(wib.getDate()).padStart(2, '0')}/${String(wib.getMonth() + 1).padStart(2, '0')}/${wib.getFullYear()}`;
      const res = await fetch('/api/taruna-pimpinan', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pegawaiId, namaTaruna, jenisTaruna,
          pegawaiNama: selectedP?.nama || '',
          tanggalBulanTahun: dateStr,
          lokasi,
          tanggalMulai,
          tanggalBerakhir,
        }),
      });
      const json = await res.json();
      if (json.data) {
        toast.success('Taruna berhasil ditambahkan');
        setPegawaiId(''); setNamaTaruna(''); setJenisTaruna('Terjadwal');
        setLokasi(''); setTanggalMulai(''); setTanggalBerakhir('');
        onOpenChange(false);
        onCreated();
      } else { toast.error(json.error || 'Gagal menambahkan taruna'); }
    } catch { toast.error('Gagal menambahkan taruna'); }
    finally { setSaving(false); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>Tambah Taruna Pimpinan</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>Pegawai *</Label>
            {availablePegawai.length === 0 ? (
              <p className="text-sm text-gray-500 mt-1">Pegawai tidak tersedia</p>
            ) : (
              <Select value={pegawaiId} onValueChange={setPegawaiId}>
                <SelectTrigger className="w-full mt-1"><SelectValue placeholder="Pilih pegawai" /></SelectTrigger>
                <SelectContent>
                  {availablePegawai.map((p) => (
                    <SelectItem key={p.id as string} value={p.id as string}>{p.nama as string}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
          <div><Label>Nama Taruna *</Label><Input value={namaTaruna} onChange={(e) => setNamaTaruna(e.target.value)} placeholder="Nama tugas taruna" /></div>
          <div>
            <Label>Jenis Taruna</Label>
            <Select value={jenisTaruna} onValueChange={setJenisTaruna}>
              <SelectTrigger className="w-full mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="Terjadwal">Terjadwal</SelectItem>
                <SelectItem value="Mendesak">Mendesak</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div><Label>Lokasi</Label><Input value={lokasi} onChange={(e) => setLokasi(e.target.value)} placeholder="Lokasi penugasan" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Tanggal Mulai</Label><Input type="date" value={tanggalMulai} onChange={(e) => setTanggalMulai(e.target.value)} className="mt-1" /></div>
            <div><Label>Tanggal Berakhir</Label><Input type="date" value={tanggalBerakhir} onChange={(e) => setTanggalBerakhir(e.target.value)} className="mt-1" /></div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Batal</Button>
          <Button onClick={handleSubmit} disabled={saving || availablePegawai.length === 0} className="bg-gradient-to-r from-orange-500 to-orange-600">
            {saving && <Loader2 className="w-4 h-4 animate-spin mr-2" />} Tambah
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ViewTarunaDialog({ open, onOpenChange, taruna }: {
  open: boolean; onOpenChange: (v: boolean) => void;
  taruna: TarunaPimpinan | null;
}) {
  if (!taruna) return null;
  const laporanList = (taruna.laporanKerja || []) as Record<string, unknown>[];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle>{taruna.namaTaruna}</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div><span className="text-gray-500">Pegawai:</span> <strong>{taruna.pegawaiNama}</strong></div>
            <div><span className="text-gray-500">Jenis:</span> <Badge className={getStatusBadgeClass(taruna.jenisTaruna)}>{taruna.jenisTaruna}</Badge></div>
            <div><span className="text-gray-500">Tanggal:</span> {taruna.tanggalBulanTahun}</div>
            <div><span className="text-gray-500">Status:</span> <Badge className={getStatusBadgeClass(taruna.status)}>{taruna.status}</Badge></div>
            <div><span className="text-gray-500">Lokasi:</span> {taruna.lokasi || '-'}</div>
            <div><span className="text-gray-500">Tgl Mulai:</span> {taruna.tanggalMulai || '-'}</div>
            <div><span className="text-gray-500">Tgl Berakhir:</span> {taruna.tanggalBerakhir || '-'}</div>
          </div>
          <div>
            <span className="text-sm text-gray-500">Progress: {taruna.progress}%</span>
            <Progress value={taruna.progress} className="mt-1 h-2" />
          </div>
          {/* Photos */}
          <div className="grid grid-cols-3 gap-2">
            {taruna.fotoPekerjaan0 && <div><p className="text-xs text-gray-500 mb-1">0%</p><img src={taruna.fotoPekerjaan0} alt="0%" className="w-full rounded border" /></div>}
            {taruna.fotoPekerjaan50 && <div><p className="text-xs text-gray-500 mb-1">50%</p><img src={taruna.fotoPekerjaan50} alt="50%" className="w-full rounded border" /></div>}
            {taruna.fotoPekerjaan100 && <div><p className="text-xs text-gray-500 mb-1">100%</p><img src={taruna.fotoPekerjaan100} alt="100%" className="w-full rounded border" /></div>}
          </div>
          {/* Laporan kerja */}
          {laporanList.length > 0 && (
            <div>
              <p className="text-sm font-medium mb-2">Laporan Terkait</p>
              {laporanList.map((l, i) => (
                <div key={i} className="text-sm bg-gray-50 rounded p-2 mb-1">
                  <span className="font-medium">{l.pekerjaan as string}</span>
                  <span className="text-gray-500 ml-2">({l.progress as number}%)</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ============ SHARED COMPONENTS ============
function DeleteConfirmDialog({ open, onOpenChange, title, description, onConfirm }: {
  open: boolean; onOpenChange: (v: boolean) => void;
  title: string; description: string; onConfirm: () => void;
}) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
        </AlertDialogHeader>
        <p className="text-sm text-gray-600">{description}</p>
        <AlertDialogFooter>
          <AlertDialogCancel>Batal</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm} className="bg-red-600 hover:bg-red-700">Hapus</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function ChevronLeft({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="m15 18-6-6 6-6" />
    </svg>
  );
}

function ChevronRight({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}
