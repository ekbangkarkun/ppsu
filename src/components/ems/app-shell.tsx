'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Building2, Loader2, LogOut, Mail, Lock, User, Phone, KeyRound, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { EmployeeView } from './employee-view';
import { AdminView } from './admin-view';
import { LeadershipView } from './leadership-view';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
type Role = 'pegawai' | 'admin' | 'pimpinan';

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

interface User {
  id: string;
  nama: string;
  email: string;
  telepon: string;
  jabatan: string;
  groupKerja: string;
  sisaCuti: number;
  sisaSakit: number;
  role: Role;
  profilPict: string;
}

type AuthTab = 'login' | 'register';

// ---------------------------------------------------------------------------
// Role display helpers
// ---------------------------------------------------------------------------
const roleLabels: Record<Role, string> = {
  pegawai: 'Pegawai',
  admin: 'Admin',
  pimpinan: 'Pimpinan',
};

const roleBadgeColors: Record<Role, string> = {
  pegawai: 'bg-orange-500',
  admin: 'bg-orange-600',
  pimpinan: 'bg-orange-700',
};

// ---------------------------------------------------------------------------
// Helper: get initials from a name
// ---------------------------------------------------------------------------
function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}

// ===========================================================================
// AppShell
// ===========================================================================
export function AppShell() {
  const [user, setUser] = useState<User | null>(null);
  const [pegawaiList, setPegawaiList] = useState<Pegawai[]>([]);
  const [selectedPegawai, setSelectedPegawai] = useState<Pegawai | null>(null);

  // -----------------------------------------------------------------------
  // Fetch pegawai list when user is pegawai
  // -----------------------------------------------------------------------
  useEffect(() => {
    if (user?.role === 'pegawai') {
      // For pegawai, only fetch their own data
      fetch(`/api/pegawai?limit=50`)
        .then((r) => r.json())
        .then((json) => {
          if (json.data) {
            // Filter to only the logged-in user
            const ownData = json.data.filter((p: Pegawai) => p.id === user.id);
            setPegawaiList(ownData);
            if (ownData.length > 0) {
              setSelectedPegawai(ownData[0]);
            }
          }
        })
        .catch(() => toast.error('Gagal memuat data pegawai'));
    }
  }, [user]);

  // -----------------------------------------------------------------------
  // Logout
  // -----------------------------------------------------------------------
  const handleLogout = () => {
    setUser(null);
    setPegawaiList([]);
    setSelectedPegawai(null);
    toast.success('Berhasil logout');
  };



  // -----------------------------------------------------------------------
  // Auth screen (login / register)
  // -----------------------------------------------------------------------
  if (!user) {
    return <AuthScreen onLoginSuccess={(u) => setUser(u)} />;
  }

  // -----------------------------------------------------------------------
  // Main app view
  // -----------------------------------------------------------------------
  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      {/* Header */}
      <header className="bg-gradient-to-r from-orange-500 to-orange-600 text-white shadow-lg sticky top-0 z-50 no-print">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2 md:gap-3">
            <Building2 className="w-5 h-5 md:w-6 md:h-6" />
            <h1 className="text-base md:text-lg font-bold">eMS</h1>
            <span className="hidden sm:inline text-orange-100 text-sm">Ekbang Management System</span>
          </div>

          <div className="flex items-center gap-2 md:gap-3">
            <Avatar className="w-8 h-8 border-2 border-white/40">
              {user.profilPict ? (
                <AvatarImage src={user.profilPict} alt={user.nama} />
              ) : null}
              <AvatarFallback className="bg-orange-700 text-white text-xs font-bold">
                {getInitials(user.nama)}
              </AvatarFallback>
            </Avatar>
            <div className="hidden sm:flex flex-col leading-tight">
              <span className="text-sm font-medium">{user.nama}</span>
            </div>
            <Badge className={`${roleBadgeColors[user.role]} text-white border-0 text-xs px-2 py-0.5`}>
              {roleLabels[user.role]}
            </Badge>
            <Button
              variant="outline"
              size="sm"
              onClick={handleLogout}
              className="bg-white/10 border-white/30 text-white hover:bg-white/20 text-xs md:text-sm"
            >
              <LogOut className="w-3 h-3 md:w-4 md:h-4 mr-1" />
              <span className="hidden sm:inline">Keluar</span>
            </Button>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1">
        <AnimatePresence mode="wait">
          {user.role === 'pegawai' && selectedPegawai ? (
            <motion.div
              key="pegawai"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.3 }}
            >
              <EmployeeView
                pegawai={{ ...selectedPegawai, profilPict: user.profilPict, role: user.role }}
                onProfilPictUpdate={(updated) => {
                  setSelectedPegawai(updated);
                  setUser({ ...user, profilPict: updated.profilPict, nama: updated.nama });
                }}
              />
            </motion.div>
          ) : user.role === 'pegawai' && !selectedPegawai && (
            <motion.div
              key="pegawai-loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex justify-center py-12"
            >
              <Loader2 className="w-8 h-8 animate-spin text-orange-500" />
            </motion.div>
          )}
          {user.role === 'admin' && (
            <motion.div
              key="admin"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.3 }}
            >
              <AdminView />
            </motion.div>
          )}
          {user.role === 'pimpinan' && (
            <motion.div
              key="pimpinan"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.3 }}
            >
              <LeadershipView />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="py-4 text-center text-sm text-gray-500 bg-white border-t no-print mt-auto">
        © 2025 eMS - Ekbang Management System
      </footer>
    </div>
  );
}

// ===========================================================================
// AuthScreen — Login / Register / Reset Password
// ===========================================================================
function AuthScreen({
  onLoginSuccess,
}: {
  onLoginSuccess: (user: User) => void;
}) {
  const [activeTab, setActiveTab] = useState<AuthTab>('login');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Login fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register fields
  const [regNama, setRegNama] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regTelepon, setRegTelepon] = useState('');

  // Reset password state
  const [showResetDialog, setShowResetDialog] = useState(false);
  const [resetStep, setResetStep] = useState<'request' | 'confirm'>('request');
  const [resetEmail, setResetEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [resetError, setResetError] = useState('');

  // -----------------------------------------------------------------------
  // Login handler
  // -----------------------------------------------------------------------
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!loginEmail || !loginPassword) {
      setError('Email dan password wajib diisi');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth?action=login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const json = await res.json();

      if (json.data) {
        onLoginSuccess(json.data as User);
        toast.success(`Selamat datang, ${json.data.nama}!`);
      } else {
        setError(json.error || 'Login gagal');
      }
    } catch {
      setError('Terjadi kesalahan pada server');
    } finally {
      setLoading(false);
    }
  };

  // -----------------------------------------------------------------------
  // Register handler
  // -----------------------------------------------------------------------
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!regNama || !regEmail || !regPassword || !regTelepon) {
      setError('Semua field wajib diisi');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth?action=register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nama: regNama,
          email: regEmail,
          password: regPassword,
          telepon: regTelepon,
        }),
      });
      const json = await res.json();

      if (json.data) {
        onLoginSuccess(json.data as User);
        toast.success('Registrasi berhasil!');
      } else {
        setError(json.error || 'Registrasi gagal');
      }
    } catch {
      setError('Terjadi kesalahan pada server');
    } finally {
      setLoading(false);
    }
  };

  // -----------------------------------------------------------------------
  // Reset password handlers
  // -----------------------------------------------------------------------
  const handleResetRequest = async () => {
    if (!resetEmail) {
      setResetError('Email wajib diisi');
      return;
    }
    setResetLoading(true);
    setResetError('');
    try {
      const res = await fetch('/api/reset-password?action=request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: resetEmail }),
      });
      const json = await res.json();

      if (json.token) {
        // Demo: Token returned directly (in production, sent via email)
        setResetToken(json.token);
        setResetStep('confirm');
        toast.success('Token reset berhasil dibuat. Masukkan token dan password baru.');
      } else if (json.message) {
        // Email not found or security response
        setResetError('Jika email terdaftar, token reset akan dikirim. Untuk demo, gunakan email yang sudah terdaftar.');
      } else {
        setResetError(json.error || 'Gagal memproses permintaan reset');
      }
    } catch {
      setResetError('Terjadi kesalahan pada server');
    } finally {
      setResetLoading(false);
    }
  };

  const handleResetConfirm = async () => {
    if (!resetToken || !resetNewPassword) {
      setResetError('Token dan password baru wajib diisi');
      return;
    }
    if (resetNewPassword.length < 6) {
      setResetError('Password baru minimal 6 karakter');
      return;
    }
    setResetLoading(true);
    setResetError('');
    try {
      const res = await fetch('/api/reset-password?action=confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: resetToken, newPassword: resetNewPassword }),
      });
      const json = await res.json();

      if (json.message) {
        toast.success('Password berhasil direset! Silakan login dengan password baru.');
        setShowResetDialog(false);
        setResetStep('request');
        setResetEmail('');
        setResetToken('');
        setResetNewPassword('');
        setActiveTab('login');
      } else {
        setResetError(json.error || 'Gagal mereset password');
      }
    } catch {
      setResetError('Terjadi kesalahan pada server');
    } finally {
      setResetLoading(false);
    }
  };

  // -----------------------------------------------------------------------
  // Render
  // -----------------------------------------------------------------------
  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-orange-50 via-white to-orange-50">
      {/* Header */}
      <header className="bg-gradient-to-r from-orange-500 to-orange-600 text-white py-6 px-4 shadow-lg">
        <div className="max-w-4xl mx-auto text-center">
          <div className="flex items-center justify-center gap-3 mb-2">
            <Building2 className="w-8 h-8" />
            <h1 className="text-2xl md:text-3xl font-bold">eMS</h1>
          </div>
          <p className="text-orange-100 text-sm md:text-base">Ekbang Management System</p>
        </div>
      </header>

      {/* Auth card */}
      <main className="flex-1 flex items-center justify-center p-4 md:p-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-md"
        >
          <div className="bg-white rounded-2xl shadow-xl border border-orange-100 overflow-hidden">
            {/* Tabs */}
            <div className="flex border-b border-orange-100">
              <button
                onClick={() => { setActiveTab('login'); setError(''); }}
                className={`flex-1 py-3.5 text-sm font-semibold transition-colors relative ${
                  activeTab === 'login'
                    ? 'text-orange-600'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                Masuk
                {activeTab === 'login' && (
                  <motion.div
                    layoutId="auth-tab-indicator"
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-orange-500"
                    transition={{ type: 'spring', duration: 0.4 }}
                  />
                )}
              </button>
              <button
                onClick={() => { setActiveTab('register'); setError(''); }}
                className={`flex-1 py-3.5 text-sm font-semibold transition-colors relative ${
                  activeTab === 'register'
                    ? 'text-orange-600'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                Daftar Akun
                {activeTab === 'register' && (
                  <motion.div
                    layoutId="auth-tab-indicator"
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-orange-500"
                    transition={{ type: 'spring', duration: 0.4 }}
                  />
                )}
              </button>
            </div>

            {/* Form content */}
            <div className="p-6 md:p-8">
              <AnimatePresence mode="wait">
                {activeTab === 'login' ? (
                  <motion.form
                    key="login-form"
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10 }}
                    transition={{ duration: 0.2 }}
                    onSubmit={handleLogin}
                    className="space-y-5"
                  >
                    <div className="text-center mb-2">
                      <h2 className="text-xl font-bold text-gray-800">Selamat Datang</h2>
                      <p className="text-sm text-gray-500 mt-1">Masuk ke akun Anda</p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="login-email" className="text-sm font-medium text-gray-700">
                        Email
                      </Label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <Input
                          id="login-email"
                          type="email"
                          placeholder="nama@ekbang.go.id"
                          value={loginEmail}
                          onChange={(e) => setLoginEmail(e.target.value)}
                          className="pl-10"
                          autoComplete="email"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="login-password" className="text-sm font-medium text-gray-700">
                        Password
                      </Label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <Input
                          id="login-password"
                          type="password"
                          placeholder="••••••••"
                          value={loginPassword}
                          onChange={(e) => setLoginPassword(e.target.value)}
                          className="pl-10"
                          autoComplete="current-password"
                        />
                      </div>
                    </div>

                    {error && (
                      <motion.div
                        initial={{ opacity: 0, y: -5 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-sm text-red-700"
                      >
                        {error}
                      </motion.div>
                    )}

                    <Button
                      type="submit"
                      disabled={loading}
                      className="w-full bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-semibold py-2.5"
                    >
                      {loading ? (
                        <Loader2 className="w-4 h-4 animate-spin mr-2" />
                      ) : null}
                      Masuk
                    </Button>

                    <div className="flex items-center justify-between">
                      <p className="text-xs text-gray-500">
                        Belum punya akun?{' '}
                        <button
                          type="button"
                          onClick={() => { setActiveTab('register'); setError(''); }}
                          className="text-orange-600 font-medium hover:underline"
                        >
                          Daftar di sini
                        </button>
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setShowResetDialog(true);
                          setResetStep('request');
                          setResetEmail('');
                          setResetToken('');
                          setResetNewPassword('');
                          setResetError('');
                        }}
                        className="text-xs text-orange-600 font-medium hover:underline"
                      >
                        Lupa Password?
                      </button>
                    </div>
                  </motion.form>
                ) : (
                  <motion.form
                    key="register-form"
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    transition={{ duration: 0.2 }}
                    onSubmit={handleRegister}
                    className="space-y-4"
                  >
                    <div className="text-center mb-2">
                      <h2 className="text-xl font-bold text-gray-800">Buat Akun Baru</h2>
                      <p className="text-sm text-gray-500 mt-1">Daftar sebagai Pegawai</p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="reg-nama" className="text-sm font-medium text-gray-700">
                        Nama Lengkap
                      </Label>
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <Input
                          id="reg-nama"
                          type="text"
                          placeholder="Nama lengkap"
                          value={regNama}
                          onChange={(e) => setRegNama(e.target.value)}
                          className="pl-10"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="reg-email" className="text-sm font-medium text-gray-700">
                        Email
                      </Label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <Input
                          id="reg-email"
                          type="email"
                          placeholder="nama@ekbang.go.id"
                          value={regEmail}
                          onChange={(e) => setRegEmail(e.target.value)}
                          className="pl-10"
                          autoComplete="email"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="reg-password" className="text-sm font-medium text-gray-700">
                        Password
                      </Label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <Input
                          id="reg-password"
                          type="password"
                          placeholder="Minimal 6 karakter"
                          value={regPassword}
                          onChange={(e) => setRegPassword(e.target.value)}
                          className="pl-10"
                          autoComplete="new-password"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="reg-telepon" className="text-sm font-medium text-gray-700">
                        Nomor Telepon
                      </Label>
                      <div className="relative">
                        <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <Input
                          id="reg-telepon"
                          type="tel"
                          placeholder="081234567890"
                          value={regTelepon}
                          onChange={(e) => setRegTelepon(e.target.value)}
                          className="pl-10"
                        />
                      </div>
                    </div>

                    {error && (
                      <motion.div
                        initial={{ opacity: 0, y: -5 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-sm text-red-700"
                      >
                        {error}
                      </motion.div>
                    )}

                    <Button
                      type="submit"
                      disabled={loading}
                      className="w-full bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-semibold py-2.5"
                    >
                      {loading ? (
                        <Loader2 className="w-4 h-4 animate-spin mr-2" />
                      ) : null}
                      Daftar
                    </Button>

                    <p className="text-xs text-center text-gray-500">
                      Sudah punya akun?{' '}
                      <button
                        type="button"
                        onClick={() => { setActiveTab('login'); setError(''); }}
                        className="text-orange-600 font-medium hover:underline"
                      >
                        Masuk di sini
                      </button>
                    </p>
                  </motion.form>
                )}
              </AnimatePresence>
            </div>
          </div>

        </motion.div>
      </main>

      {/* Footer */}
      <footer className="py-4 text-center text-sm text-gray-500">
        © 2025 eMS - Ekbang Management System
      </footer>

      {/* Reset Password Dialog */}
      <Dialog open={showResetDialog} onOpenChange={setShowResetDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-orange-500" />
              Reset Password
            </DialogTitle>
          </DialogHeader>

          {resetStep === 'request' ? (
            <div className="space-y-4">
              <p className="text-sm text-gray-500">
                Masukkan email yang terdaftar. Kami akan mengirimkan token reset password.
              </p>
              <div className="space-y-2">
                <Label>Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input
                    type="email"
                    placeholder="nama@ekbang.go.id"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              {resetError && (
                <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-sm text-red-700">
                  {resetError}
                </div>
              )}

              <DialogFooter>
                <Button variant="outline" onClick={() => setShowResetDialog(false)}>Batal</Button>
                <Button
                  onClick={handleResetRequest}
                  disabled={resetLoading}
                  className="bg-gradient-to-r from-orange-500 to-orange-600"
                >
                  {resetLoading && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                  Kirim Token Reset
                </Button>
              </DialogFooter>
            </div>
          ) : (
            <div className="space-y-4">
              <button
                onClick={() => setResetStep('request')}
                className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700"
              >
                <ArrowLeft className="w-4 h-4" /> Kembali
              </button>

              <div className="bg-orange-50 border border-orange-200 rounded-lg p-3 text-sm">
                <p className="font-medium text-orange-700">Token berhasil dibuat!</p>
                <p className="text-xs text-orange-600 mt-1">
                  Masukkan token di bawah beserta password baru Anda.
                </p>
              </div>

              <div className="space-y-2">
                <Label>Token Reset</Label>
                <Input
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                  placeholder="Token reset password"
                  className="font-mono text-sm"
                />
              </div>

              <div className="space-y-2">
                <Label>Password Baru</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input
                    type="password"
                    placeholder="Minimal 6 karakter"
                    value={resetNewPassword}
                    onChange={(e) => setResetNewPassword(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              {resetError && (
                <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-sm text-red-700">
                  {resetError}
                </div>
              )}

              <DialogFooter>
                <Button variant="outline" onClick={() => setShowResetDialog(false)}>Batal</Button>
                <Button
                  onClick={handleResetConfirm}
                  disabled={resetLoading}
                  className="bg-gradient-to-r from-orange-500 to-orange-600"
                >
                  {resetLoading && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                  Reset Password
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
