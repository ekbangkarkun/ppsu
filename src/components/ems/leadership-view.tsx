'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Eye, CheckCircle2, XCircle, Ban, Loader2,
  FileText, Plane, Shield, Search, Download,
  AlertTriangle, Bell,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from '@/components/ui/alert-dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea } from '@/components/ui/scroll-area';
import { toast } from 'sonner';
import {
  exportToCSV, printView, formatDate, getTodayString,
  getStatusBadgeClass, getProgressColor, getProgressLabel,
} from './shared/export-helpers';

export function LeadershipView() {
  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto">
      <Tabs defaultValue="monitor" className="space-y-4">
        <TabsList className="grid w-full max-w-lg grid-cols-4">
          <TabsTrigger value="monitor" className="text-xs sm:text-sm">
            <FileText className="w-4 h-4 mr-1 sm:mr-2" />
            Monitor Kerja
          </TabsTrigger>
          <TabsTrigger value="cuti" className="text-xs sm:text-sm">
            <Plane className="w-4 h-4 mr-1 sm:mr-2" />
            Approval Cuti
          </TabsTrigger>
          <TabsTrigger value="sakit" className="text-xs sm:text-sm">
            <AlertTriangle className="w-4 h-4 mr-1 sm:mr-2" />
            Izin Sakit
          </TabsTrigger>
          <TabsTrigger value="taruna" className="text-xs sm:text-sm">
            <Shield className="w-4 h-4 mr-1 sm:mr-2" />
            Taruna
          </TabsTrigger>
        </TabsList>

        <TabsContent value="monitor">
          <MonitorKerjaTab />
        </TabsContent>
        <TabsContent value="cuti">
          <ApprovalCutiTab />
        </TabsContent>
        <TabsContent value="sakit">
          <IzinSakitApprovalTab />
        </TabsContent>
        <TabsContent value="taruna">
          <TarunaOverviewTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}

// ============ MONITOR KERJA TAB ============
function MonitorKerjaTab() {
  const [laporanList, setLaporanList] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterPegawaiId, setFilterPegawaiId] = useState('');
  const [pegawaiList, setPegawaiList] = useState<Record<string, unknown>[]>([]);
  const [photoView, setPhotoView] = useState<string | null>(null);
  const [detailView, setDetailView] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    fetch('/api/pegawai?limit=50').then(r => r.json()).then(j => { if (j.data) setPegawaiList(j.data); });
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: '50' });
      if (filterPegawaiId) params.set('pegawaiId', filterPegawaiId);
      const res = await fetch(`/api/laporan-kerja?${params}`);
      const json = await res.json();
      if (json.data) setLaporanList(json.data);
    } catch {
      toast.error('Gagal memuat data laporan');
    } finally {
      setLoading(false);
    }
  }, [filterPegawaiId]);

  useEffect(() => { fetchData(); }, [fetchData]);

  // Stats
  const total = laporanList.length;
  const baru = laporanList.filter((l) => l.progress === 0).length;
  const setengah = laporanList.filter((l) => l.progress === 50).length;
  const selesai = laporanList.filter((l) => l.progress === 100).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <h2 className="text-xl font-bold text-gray-800">Monitor Kerja Pegawai</h2>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => {
            const data = laporanList.map((l) => ({
              Pegawai: (l.pegawai as Record<string, string>)?.nama || l.nama,
              Pekerjaan: l.pekerjaan,
              Lokasi: l.lokasi,
              Tanggal: `${l.tanggal}/${l.bulan}/${l.tahun}`,
              Progress: `${l.progress}%`,
            }));
            exportToCSV(data, 'monitor-kerja');
          }}>
            <Download className="w-4 h-4 mr-1" /> Export
          </Button>
        </div>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-gray-700">{total}</p>
            <p className="text-xs text-gray-500">Total Laporan</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-gray-500">{baru}</p>
            <p className="text-xs text-gray-500">Baru (0%)</p>
            <Progress value={0} className="mt-1 h-1" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-orange-600">{setengah}</p>
            <p className="text-xs text-gray-500">Setengah (50%)</p>
            <Progress value={50} className="mt-1 h-1" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-green-600">{selesai}</p>
            <p className="text-xs text-gray-500">Selesai (100%)</p>
            <Progress value={100} className="mt-1 h-1" />
          </CardContent>
        </Card>
      </div>

      {/* Filter */}
      <div className="no-print">
        <Label className="text-xs">Filter Pegawai</Label>
        <Select value={filterPegawaiId} onValueChange={(v) => setFilterPegawaiId(v === '_all' ? '' : v)}>
          <SelectTrigger className="w-full sm:w-60"><SelectValue placeholder="Semua Pegawai" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="_all">Semua Pegawai</SelectItem>
            {pegawaiList.map((p) => (
              <SelectItem key={p.id as string} value={p.id as string}>{p.nama as string}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Laporan list */}
      {loading ? (
        <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-orange-500" /></div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {laporanList.map((l) => (
            <motion.div
              key={l.id as string}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Card className="hover:shadow-md transition-shadow cursor-pointer" onClick={() => setDetailView(l)}>
                <CardContent className="p-4">
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{(l.pegawai as Record<string, string>)?.nama || l.nama as string}</p>
                      <p className="text-xs text-gray-500 truncate">{l.pekerjaan as string}</p>
                    </div>
                    <Badge className={`${getProgressColor(l.progress as number)} text-xs ml-2`}>
                      {l.progress as number}%
                    </Badge>
                  </div>
                  <p className="text-xs text-gray-400 mb-2">{l.lokasi as string} • {l.tanggal as string}/{l.bulan as string}/{l.tahun as string}</p>
                  <Progress value={l.progress as number} className="h-1.5 mb-2" />
                  {/* Photo thumbnails */}
                  <div className="flex gap-2">
                    {l.foto0 && (
                      <button onClick={(e) => { e.stopPropagation(); setPhotoView(l.foto0 as string); }} className="w-12 h-12 rounded border overflow-hidden">
                        <img src={l.foto0 as string} alt="0%" className="w-full h-full object-cover" />
                      </button>
                    )}
                    {l.foto50 && (
                      <button onClick={(e) => { e.stopPropagation(); setPhotoView(l.foto50 as string); }} className="w-12 h-12 rounded border overflow-hidden">
                        <img src={l.foto50 as string} alt="50%" className="w-full h-full object-cover" />
                      </button>
                    )}
                    {l.foto100 && (
                      <button onClick={(e) => { e.stopPropagation(); setPhotoView(l.foto100 as string); }} className="w-12 h-12 rounded border overflow-hidden">
                        <img src={l.foto100 as string} alt="100%" className="w-full h-full object-cover" />
                      </button>
                    )}
                  </div>
                  {l.taruna && (
                    <Badge variant="outline" className="mt-2 text-[10px]">
                      Taruna: {(l.taruna as Record<string, string>).namaTaruna}
                    </Badge>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          ))}
          {laporanList.length === 0 && (
            <div className="col-span-full text-center py-8 text-gray-500">
              Tidak ada data laporan kerja
            </div>
          )}
        </div>
      )}

      {/* Detail dialog */}
      <Dialog open={!!detailView} onOpenChange={(v) => { if (!v) setDetailView(null); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Detail Laporan Kerja</DialogTitle>
          </DialogHeader>
          {detailView && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="text-gray-500">Pegawai:</span>
                  <p className="font-medium">{(detailView.pegawai as Record<string, string>)?.nama || detailView.nama as string}</p>
                </div>
                <div>
                  <span className="text-gray-500">Jabatan:</span>
                  <p className="font-medium">{(detailView.pegawai as Record<string, string>)?.jabatan || '-'}</p>
                </div>
                <div>
                  <span className="text-gray-500">Lokasi:</span>
                  <p className="font-medium">{detailView.lokasi as string}</p>
                </div>
                <div>
                  <span className="text-gray-500">Tanggal:</span>
                  <p className="font-medium">{detailView.tanggal as string}/{detailView.bulan as string}/{detailView.tahun as string} {detailView.jam as string}</p>
                </div>
              </div>
              <div>
                <span className="text-sm text-gray-500">Pekerjaan:</span>
                <p className="text-sm font-medium">{detailView.pekerjaan as string}</p>
              </div>
              <div>
                <span className="text-sm text-gray-500">Progress: {detailView.progress as number}%</span>
                <Progress value={detailView.progress as number} className="mt-1 h-2" />
              </div>
              <div>
                <span className="text-sm text-gray-500">Foto Laporan</span>
                <div className="grid grid-cols-3 gap-3 mt-2">
                  {detailView.foto0 && (
                    <div>
                      <p className="text-xs text-center mb-1">0%</p>
                      <img src={detailView.foto0 as string} alt="0%" className="w-full rounded-lg border cursor-pointer" onClick={() => setPhotoView(detailView.foto0 as string)} />
                    </div>
                  )}
                  {detailView.foto50 && (
                    <div>
                      <p className="text-xs text-center mb-1">50%</p>
                      <img src={detailView.foto50 as string} alt="50%" className="w-full rounded-lg border cursor-pointer" onClick={() => setPhotoView(detailView.foto50 as string)} />
                    </div>
                  )}
                  {detailView.foto100 && (
                    <div>
                      <p className="text-xs text-center mb-1">100%</p>
                      <img src={detailView.foto100 as string} alt="100%" className="w-full rounded-lg border cursor-pointer" onClick={() => setPhotoView(detailView.foto100 as string)} />
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Photo view dialog */}
      <Dialog open={!!photoView} onOpenChange={(v) => { if (!v) setPhotoView(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Foto Laporan</DialogTitle></DialogHeader>
          {photoView && <img src={photoView} alt="Foto" className="w-full rounded-lg" />}
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ============ APPROVAL CUTI TAB ============
function ApprovalCutiTab() {
  const [cutiList, setCutiList] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('Pending');
  const [actionItem, setActionItem] = useState<{ item: Record<string, unknown>; action: string } | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: '50' });
      if (filterStatus) params.set('status', filterStatus);
      const res = await fetch(`/api/cuti?${params}`);
      const json = await res.json();
      if (json.data) setCutiList(json.data);
    } catch {
      toast.error('Gagal memuat data cuti');
    } finally {
      setLoading(false);
    }
  }, [filterStatus]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleAction = async () => {
    if (!actionItem) return;
    setActionLoading(true);
    try {
      const res = await fetch('/api/cuti', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: actionItem.item.id,
          status: actionItem.action,
        }),
      });
      const json = await res.json();
      if (json.data) {
        const messages: Record<string, string> = {
          Disetujui: 'Cuti berhasil disetujui',
          Ditolak: 'Cuti berhasil ditolak',
          Dibatalkan: 'Cuti berhasil dibatalkan',
        };
        toast.success(messages[actionItem.action] || 'Status cuti diperbarui');
        setActionItem(null);
        fetchData();
      } else {
        toast.error(json.error || 'Gagal memperbarui status cuti');
      }
    } catch {
      toast.error('Gagal memperbarui status cuti');
    } finally {
      setActionLoading(false);
    }
  };

  const pendingCount = cutiList.filter((c) => c.status === 'Pending').length;

  const actionLabels: Record<string, string> = {
    Disetujui: 'Setujui',
    Ditolak: 'Tolak',
    Dibatalkan: 'Batalkan',
  };

  const actionColors: Record<string, string> = {
    Disetujui: 'bg-green-600 hover:bg-green-700',
    Ditolak: 'bg-red-600 hover:bg-red-700',
    Dibatalkan: 'bg-gray-600 hover:bg-gray-700',
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <h2 className="text-xl font-bold text-gray-800">Approval Cuti</h2>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => {
            const data = cutiList.map((c) => ({
              Pegawai: (c.pegawai as Record<string, string>)?.nama || c.nama,
              Mulai: c.tanggalMulai,
              Berakhir: c.tanggalBerakhir,
              Alasan: c.alasan,
              SisaCuti: c.sisaCuti,
              Status: c.status,
            }));
            exportToCSV(data, 'rekap-cuti-pimpinan');
          }}>
            <Download className="w-4 h-4 mr-1" /> Export
          </Button>
        </div>
      </div>

      {/* Filter */}
      <div className="flex gap-3 no-print">
        <div>
          <Label className="text-xs">Status</Label>
          <Select value={filterStatus} onValueChange={(v) => setFilterStatus(v === '_all' ? '' : v)}>
            <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="_all">Semua</SelectItem>
              <SelectItem value="Pending">Pending</SelectItem>
              <SelectItem value="Disetujui">Disetujui</SelectItem>
              <SelectItem value="Ditolak">Ditolak</SelectItem>
              <SelectItem value="Dibatalkan">Dibatalkan</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-orange-500" /></div>
      ) : cutiList.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-gray-500">
            Tidak ada pengajuan cuti
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {cutiList.map((c) => (
            <Card key={c.id as string} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="flex flex-col sm:flex-row justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-medium">{(c.pegawai as Record<string, string>)?.nama || c.nama as string}</p>
                      <Badge className={getStatusBadgeClass(c.status as string)}>{c.status as string}</Badge>
                    </div>
                    <p className="text-sm text-gray-500 mb-1">
                      {formatDate(c.tanggalMulai as string)} - {formatDate(c.tanggalBerakhir as string)}
                    </p>
                    <p className="text-sm text-gray-700">{c.alasan as string}</p>
                    <p className="text-xs text-gray-400 mt-1">
                      Jabatan: {(c.pegawai as Record<string, string>)?.jabatan || '-'} •
                      Sisa Cuti: {(c.pegawai as Record<string, string>)?.sisaCuti ?? c.sisaCuti} hari
                    </p>
                  </div>
                  {c.status === 'Pending' && (
                    <div className="flex gap-2 sm:flex-col no-print">
                      <Button
                        size="sm"
                        className="bg-green-600 hover:bg-green-700"
                        onClick={() => setActionItem({ item: c, action: 'Disetujui' })}
                      >
                        <CheckCircle2 className="w-4 h-4 mr-1" /> Setujui
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => setActionItem({ item: c, action: 'Ditolak' })}
                      >
                        <XCircle className="w-4 h-4 mr-1" /> Tolak
                      </Button>
                    </div>
                  )}
                  {c.status === 'Disetujui' && (
                    <div className="flex gap-2 no-print">
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-orange-300 text-orange-600 hover:bg-orange-50"
                        onClick={() => setActionItem({ item: c, action: 'Dibatalkan' })}
                      >
                        <Ban className="w-4 h-4 mr-1" /> Batal
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Confirm dialog */}
      <AlertDialog open={!!actionItem} onOpenChange={(v) => { if (!v) setActionItem(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Konfirmasi {actionItem ? actionLabels[actionItem.action] : ''} Cuti</AlertDialogTitle>
          </AlertDialogHeader>
          <p className="text-sm text-gray-600">
            Yakin ingin <strong>{actionItem ? actionLabels[actionItem.action]?.toLowerCase() : ''}</strong> pengajuan cuti dari{' '}
            <strong>{actionItem ? (actionItem.item.pegawai as Record<string, string>)?.nama || actionItem.item.nama : ''}</strong>?
          </p>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleAction}
              className={actionItem ? actionColors[actionItem.action] : ''}
              disabled={actionLoading}
            >
              {actionLoading && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
              {actionItem ? actionLabels[actionItem.action] : 'Konfirmasi'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

// ============ IZIN SAKIT APPROVAL TAB ============
function IzinSakitApprovalTab() {
  const [sakitList, setSakitList] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('Pending');
  const [actionItem, setActionItem] = useState<{ item: Record<string, unknown>; action: string } | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [photoView, setPhotoView] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: '50' });
      if (filterStatus) params.set('status', filterStatus);
      const res = await fetch(`/api/izin-sakit?${params}`);
      const json = await res.json();
      if (json.data) setSakitList(json.data);
    } catch {
      toast.error('Gagal memuat data izin sakit');
    } finally {
      setLoading(false);
    }
  }, [filterStatus]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleAction = async () => {
    if (!actionItem) return;
    setActionLoading(true);
    try {
      const res = await fetch('/api/izin-sakit', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: actionItem.item.id,
          status: actionItem.action,
        }),
      });
      const json = await res.json();
      if (json.data) {
        const messages: Record<string, string> = {
          Disetujui: 'Izin sakit berhasil disetujui',
          Ditolak: 'Izin sakit berhasil ditolak',
          Dibatalkan: 'Izin sakit berhasil dibatalkan',
        };
        toast.success(messages[actionItem.action] || 'Status izin sakit diperbarui');
        if (json.message) toast.info(json.message);
        setActionItem(null);
        fetchData();
      } else {
        toast.error(json.error || 'Gagal memperbarui status izin sakit');
      }
    } catch {
      toast.error('Gagal memperbarui status izin sakit');
    } finally {
      setActionLoading(false);
    }
  };

  const pendingCount = sakitList.filter((s) => s.status === 'Pending').length;
  const approvedCount = sakitList.filter((s) => s.status === 'Disetujui').length;
  const potongCutiCount = sakitList.filter((s) => s.potongCuti).length;

  const actionLabels: Record<string, string> = {
    Disetujui: 'Setujui',
    Ditolak: 'Tolak',
    Dibatalkan: 'Batalkan',
  };

  const actionColors: Record<string, string> = {
    Disetujui: 'bg-green-600 hover:bg-green-700',
    Ditolak: 'bg-red-600 hover:bg-red-700',
    Dibatalkan: 'bg-gray-600 hover:bg-gray-700',
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <h2 className="text-xl font-bold text-gray-800">Approval Izin Sakit</h2>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => {
            const data = sakitList.map((s) => ({
              Pegawai: (s.pegawai as Record<string, string>)?.nama || s.nama,
              Mulai: s.tanggalMulai,
              Berakhir: s.tanggalBerakhir,
              Hari: s.jumlahHari,
              PotongCuti: s.potongCuti ? 'Ya' : 'Tidak',
              Keterangan: s.keterangan,
              Status: s.status,
            }));
            exportToCSV(data, 'rekap-izin-sakit');
          }}>
            <Download className="w-4 h-4 mr-1" /> Export
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-yellow-600">{pendingCount}</p>
            <p className="text-xs text-gray-500">Pending</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-green-600">{approvedCount}</p>
            <p className="text-xs text-gray-500">Disetujui</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-red-600">{potongCutiCount}</p>
            <p className="text-xs text-gray-500">Potong Cuti</p>
          </CardContent>
        </Card>
      </div>

      {/* Filter */}
      <div className="flex gap-3 no-print">
        <div>
          <Label className="text-xs">Status</Label>
          <Select value={filterStatus} onValueChange={(v) => setFilterStatus(v === '_all' ? '' : v)}>
            <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="_all">Semua</SelectItem>
              <SelectItem value="Pending">Pending</SelectItem>
              <SelectItem value="Disetujui">Disetujui</SelectItem>
              <SelectItem value="Ditolak">Ditolak</SelectItem>
              <SelectItem value="Dibatalkan">Dibatalkan</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-orange-500" /></div>
      ) : sakitList.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-gray-500">
            Tidak ada pengajuan izin sakit
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {sakitList.map((s) => (
            <Card key={s.id as string} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="flex flex-col sm:flex-row justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-medium">{(s.pegawai as Record<string, string>)?.nama || s.nama as string}</p>
                      <Badge className={getStatusBadgeClass(s.status as string)}>{s.status as string}</Badge>
                      {s.potongCuti && (
                        <Badge className="bg-red-100 text-red-800 border-red-300 text-[10px]">Potong Cuti</Badge>
                      )}
                    </div>
                    <p className="text-sm text-gray-500 mb-1">
                      {formatDate(s.tanggalMulai as string)} - {formatDate(s.tanggalBerakhir as string)} ({s.jumlahHari as number} hari)
                    </p>
                    {s.keterangan && (
                      <p className="text-sm text-gray-700 mb-1">{s.keterangan as string}</p>
                    )}
                    <div className="flex items-center gap-3 text-xs text-gray-400 mt-1">
                      <span>Jabatan: {(s.pegawai as Record<string, string>)?.jabatan || '-'}</span>
                      <span>Group: {(s.pegawai as Record<string, string>)?.groupKerja || '-'}</span>
                      <span>Sisa Sakit: {(s.pegawai as Record<string, number>)?.sisaSakit ?? '-'}/5</span>
                      <span>Sisa Cuti: {(s.pegawai as Record<string, number>)?.sisaCuti ?? '-'} hari</span>
                    </div>
                    {/* Surat dokter preview */}
                    {s.suratDokter && (
                      <button
                        onClick={() => setPhotoView(s.suratDokter as string)}
                        className="mt-2 flex items-center gap-1 text-xs text-orange-600 hover:underline"
                      >
                        <Eye className="w-3 h-3" /> Lihat Surat Dokter
                      </button>
                    )}
                  </div>
                  {s.status === 'Pending' && (
                    <div className="flex gap-2 sm:flex-col no-print">
                      <Button
                        size="sm"
                        className="bg-green-600 hover:bg-green-700"
                        onClick={() => setActionItem({ item: s, action: 'Disetujui' })}
                      >
                        <CheckCircle2 className="w-4 h-4 mr-1" /> Setujui
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => setActionItem({ item: s, action: 'Ditolak' })}
                      >
                        <XCircle className="w-4 h-4 mr-1" /> Tolak
                      </Button>
                    </div>
                  )}
                  {s.status === 'Disetujui' && (
                    <div className="flex gap-2 no-print">
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-orange-300 text-orange-600 hover:bg-orange-50"
                        onClick={() => setActionItem({ item: s, action: 'Dibatalkan' })}
                      >
                        <Ban className="w-4 h-4 mr-1" /> Batal
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Confirm dialog */}
      <AlertDialog open={!!actionItem} onOpenChange={(v) => { if (!v) setActionItem(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Konfirmasi {actionItem ? actionLabels[actionItem.action] : ''} Izin Sakit</AlertDialogTitle>
          </AlertDialogHeader>
          <p className="text-sm text-gray-600">
            Yakin ingin <strong>{actionItem ? actionLabels[actionItem.action]?.toLowerCase() : ''}</strong> izin sakit dari{' '}
            <strong>{actionItem ? (actionItem.item.pegawai as Record<string, string>)?.nama || actionItem.item.nama : ''}</strong>?
            {actionItem?.action === 'Disetujui' && actionItem.item.potongCuti && (
              <span className="block mt-2 text-red-600 font-medium">
                ⚠️ Kuota sakit sudah penuh. Menyetujui akan memotong {actionItem.item.jumlahHari as number} hari dari jatah cuti pegawai.
              </span>
            )}
            {actionItem?.action === 'Dibatalkan' && actionItem.item.potongCuti && (
              <span className="block mt-2 text-orange-600 font-medium">
                ℹ️ Jatah cuti yang dipotong akan dikembalikan ke pegawai.
              </span>
            )}
          </p>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleAction}
              className={actionItem ? actionColors[actionItem.action] : ''}
              disabled={actionLoading}
            >
              {actionLoading && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
              {actionItem ? actionLabels[actionItem.action] : 'Konfirmasi'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Photo view dialog */}
      <Dialog open={!!photoView} onOpenChange={(v) => { if (!v) setPhotoView(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Surat Dokter</DialogTitle></DialogHeader>
          {photoView && <img src={photoView} alt="Surat Dokter" className="w-full rounded-lg" />}
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ============ TARUNA OVERVIEW TAB ============
function TarunaOverviewTab() {
  const [tarunaList, setTarunaList] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('');
  const [viewTaruna, setViewTaruna] = useState<Record<string, unknown> | null>(null);
  const [photoView, setPhotoView] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: '50' });
      if (filterStatus) params.set('status', filterStatus);
      const res = await fetch(`/api/taruna-pimpinan?${params}`);
      const json = await res.json();
      if (json.data) setTarunaList(json.data);
    } catch {
      toast.error('Gagal memuat data taruna');
    } finally {
      setLoading(false);
    }
  }, [filterStatus]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const aktif = tarunaList.filter((t) => t.status === 'Aktif').length;
  const selesai = tarunaList.filter((t) => t.status === 'Selesai').length;
  const mendesak = tarunaList.filter((t) => t.jenisTaruna === 'Mendesak').length;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <h2 className="text-xl font-bold text-gray-800">Taruna Overview</h2>
        <Button variant="outline" size="sm" onClick={() => {
          const data = tarunaList.map((t) => ({
            NamaTaruna: t.namaTaruna,
            Jenis: t.jenisTaruna,
            Pegawai: t.pegawaiNama,
            Tanggal: t.tanggalBulanTahun,
            Progress: `${t.progress}%`,
            Status: t.status,
          }));
          exportToCSV(data, 'overview-taruna');
        }}>
          <Download className="w-4 h-4 mr-1" /> Export
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-orange-600">{aktif}</p>
            <p className="text-xs text-gray-500">Aktif</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-green-600">{selesai}</p>
            <p className="text-xs text-gray-500">Selesai</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-red-600">{mendesak}</p>
            <p className="text-xs text-gray-500">Mendesak</p>
          </CardContent>
        </Card>
      </div>

      {/* Filter */}
      <div className="no-print">
        <Label className="text-xs">Status</Label>
        <Select value={filterStatus} onValueChange={(v) => setFilterStatus(v === '_all' ? '' : v)}>
          <SelectTrigger className="w-44"><SelectValue placeholder="Semua" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="_all">Semua</SelectItem>
            <SelectItem value="Aktif">Aktif</SelectItem>
            <SelectItem value="Selesai">Selesai</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-orange-500" /></div>
      ) : (
        <div className="space-y-3">
          {tarunaList.map((t) => (
            <Card key={t.id as string} className="hover:shadow-md transition-shadow cursor-pointer" onClick={() => setViewTaruna(t)}>
              <CardContent className="p-4">
                <div className="flex flex-col sm:flex-row justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-medium">{t.namaTaruna as string}</p>
                      <Badge className={getStatusBadgeClass(t.jenisTaruna as string)}>{t.jenisTaruna as string}</Badge>
                      <Badge className={getStatusBadgeClass(t.status as string)}>{t.status as string}</Badge>
                    </div>
                    <p className="text-sm text-gray-600">Pegawai: <strong>{t.pegawaiNama as string}</strong></p>
                    <p className="text-xs text-gray-400">{t.tanggalBulanTahun as string}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-24">
                      <Progress value={t.progress as number} className="h-2" />
                      <p className="text-xs text-center mt-1">{t.progress as number}%</p>
                    </div>
                    {/* Mini photos */}
                    <div className="flex gap-1">
                      {t.fotoPekerjaan0 && (
                        <button onClick={(e) => { e.stopPropagation(); setPhotoView(t.fotoPekerjaan0 as string); }} className="w-10 h-10 rounded border overflow-hidden">
                          <img src={t.fotoPekerjaan0 as string} alt="0%" className="w-full h-full object-cover" />
                        </button>
                      )}
                      {t.fotoPekerjaan50 && (
                        <button onClick={(e) => { e.stopPropagation(); setPhotoView(t.fotoPekerjaan50 as string); }} className="w-10 h-10 rounded border overflow-hidden">
                          <img src={t.fotoPekerjaan50 as string} alt="50%" className="w-full h-full object-cover" />
                        </button>
                      )}
                      {t.fotoPekerjaan100 && (
                        <button onClick={(e) => { e.stopPropagation(); setPhotoView(t.fotoPekerjaan100 as string); }} className="w-10 h-10 rounded border overflow-hidden">
                          <img src={t.fotoPekerjaan100 as string} alt="100%" className="w-full h-full object-cover" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
          {tarunaList.length === 0 && (
            <Card>
              <CardContent className="py-12 text-center text-gray-500">
                Tidak ada data taruna
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* View dialog */}
      <Dialog open={!!viewTaruna} onOpenChange={(v) => { if (!v) setViewTaruna(null); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{viewTaruna?.namaTaruna as string}</DialogTitle>
          </DialogHeader>
          {viewTaruna && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="text-gray-500">Pegawai:</span>
                  <p className="font-medium">{viewTaruna.pegawaiNama as string}</p>
                </div>
                <div>
                  <span className="text-gray-500">Tanggal:</span>
                  <p className="font-medium">{viewTaruna.tanggalBulanTahun as string}</p>
                </div>
                <div>
                  <span className="text-gray-500">Jenis:</span>
                  <Badge className={getStatusBadgeClass(viewTaruna.jenisTaruna as string)}>{viewTaruna.jenisTaruna as string}</Badge>
                </div>
                <div>
                  <span className="text-gray-500">Status:</span>
                  <Badge className={getStatusBadgeClass(viewTaruna.status as string)}>{viewTaruna.status as string}</Badge>
                </div>
              </div>
              <div>
                <span className="text-sm text-gray-500">Progress: {viewTaruna.progress as number}%</span>
                <Progress value={viewTaruna.progress as number} className="mt-1 h-2" />
              </div>
              <div>
                <span className="text-sm text-gray-500 mb-2 block">Foto Pekerjaan</span>
                <div className="grid grid-cols-3 gap-3">
                  {viewTaruna.fotoPekerjaan0 && (
                    <div>
                      <p className="text-xs text-center mb-1">0%</p>
                      <img src={viewTaruna.fotoPekerjaan0 as string} alt="0%" className="w-full rounded-lg border cursor-pointer" onClick={() => setPhotoView(viewTaruna.fotoPekerjaan0 as string)} />
                    </div>
                  )}
                  {viewTaruna.fotoPekerjaan50 && (
                    <div>
                      <p className="text-xs text-center mb-1">50%</p>
                      <img src={viewTaruna.fotoPekerjaan50 as string} alt="50%" className="w-full rounded-lg border cursor-pointer" onClick={() => setPhotoView(viewTaruna.fotoPekerjaan50 as string)} />
                    </div>
                  )}
                  {viewTaruna.fotoPekerjaan100 && (
                    <div>
                      <p className="text-xs text-center mb-1">100%</p>
                      <img src={viewTaruna.fotoPekerjaan100 as string} alt="100%" className="w-full rounded-lg border cursor-pointer" onClick={() => setPhotoView(viewTaruna.fotoPekerjaan100 as string)} />
                    </div>
                  )}
                </div>
              </div>
              {/* Laporan terkait */}
              {Array.isArray(viewTaruna.laporanKerja) && viewTaruna.laporanKerja.length > 0 && (
                <div>
                  <span className="text-sm font-medium">Laporan Terkait</span>
                  <div className="mt-2 space-y-2">
                    {(viewTaruna.laporanKerja as Record<string, unknown>[]).map((l, i) => (
                      <div key={i} className="bg-gray-50 rounded p-3 text-sm">
                        <div className="flex justify-between">
                          <span className="font-medium">{l.pekerjaan as string}</span>
                          <Badge className={`${getProgressColor(l.progress as number)} text-xs`}>{l.progress as number}%</Badge>
                        </div>
                        <p className="text-xs text-gray-500">{l.lokasi as string}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Photo view */}
      <Dialog open={!!photoView} onOpenChange={(v) => { if (!v) setPhotoView(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Foto Pekerjaan</DialogTitle></DialogHeader>
          {photoView && <img src={photoView} alt="Foto" className="w-full rounded-lg" />}
        </DialogContent>
      </Dialog>
    </div>
  );
}
