export function exportToCSV(data: Record<string, unknown>[], filename: string, columns?: { key: string; label: string }[]) {
  if (!data.length) return;

  const cols = columns || Object.keys(data[0]).map((key) => ({ key, label: key }));
  const header = cols.map((c) => `"${c.label}"`).join(',');
  const rows = data.map((row) =>
    cols
      .map((c) => {
        const val = row[c.key];
        if (val === null || val === undefined) return '""';
        if (typeof val === 'object') return `"${JSON.stringify(val).replace(/"/g, '""')}"`;
        return `"${String(val).replace(/"/g, '""')}"`;
      })
      .join(',')
  );

  const csv = [header, ...rows].join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `${filename}.csv`;
  link.click();
  URL.revokeObjectURL(link.href);
}

export function printView(title: string) {
  const style = document.createElement('style');
  style.id = 'print-styles-temp';
  style.textContent = `
    @media print {
      body * { visibility: hidden; }
      .print-area, .print-area * { visibility: visible; }
      .print-area { position: absolute; left: 0; top: 0; width: 100%; }
      .no-print { display: none !important; }
    }
  `;
  document.head.appendChild(style);

  const printTitle = document.createElement('div');
  printTitle.id = 'print-title-temp';
  printTitle.style.cssText = 'display:none;';
  printTitle.className = 'print-only';
  printTitle.innerHTML = `<h1 style="text-align:center;margin-bottom:20px;font-size:20px;">${title}</h1><p style="text-align:center;margin-bottom:20px;color:#666;">Dicetak pada: ${new Date().toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>`;
  document.body.prepend(printTitle);

  window.print();

  setTimeout(() => {
    style.remove();
    printTitle.remove();
  }, 1000);
}

export function formatDate(dateStr: string): string {
  if (!dateStr) return '-';
  try {
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    return dateStr;
  } catch {
    return dateStr;
  }
}

export function getTodayString(): string {
  const now = new Date();
  const wibOffset = 7 * 60;
  const wibTime = new Date(now.getTime() + (wibOffset + now.getTimezoneOffset()) * 60000);
  return `${wibTime.getFullYear()}-${String(wibTime.getMonth() + 1).padStart(2, '0')}-${String(wibTime.getDate()).padStart(2, '0')}`;
}

export function getWibNow() {
  const now = new Date();
  const wibOffset = 7 * 60;
  const wibTime = new Date(now.getTime() + (wibOffset + now.getTimezoneOffset()) * 60000);
  return wibTime;
}

export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (error) => reject(error);
  });
}

export function getProgressColor(progress: number): string {
  if (progress === 0) return 'bg-gray-200 text-gray-700';
  if (progress === 50) return 'bg-orange-200 text-orange-800';
  return 'bg-green-200 text-green-800';
}

export function getProgressLabel(progress: number): string {
  if (progress === 0) return 'Baru';
  if (progress === 50) return 'Setengah';
  return 'Selesai';
}

export function getStatusBadgeClass(status: string): string {
  switch (status) {
    case 'Pending':
      return 'bg-yellow-100 text-yellow-800 border-yellow-300';
    case 'Disetujui':
      return 'bg-green-100 text-green-800 border-green-300';
    case 'Ditolak':
      return 'bg-red-100 text-red-800 border-red-300';
    case 'Dibatalkan':
      return 'bg-gray-100 text-gray-600 border-gray-300';
    case 'Masuk':
      return 'bg-green-100 text-green-800 border-green-300';
    case 'Libur':
      return 'bg-red-100 text-red-800 border-red-300';
    case 'Cuti':
      return 'bg-yellow-100 text-yellow-800 border-yellow-300';
    case 'Aktif':
      return 'bg-orange-100 text-orange-800 border-orange-300';
    case 'Selesai':
      return 'bg-green-100 text-green-800 border-green-300';
    case 'Mendesak':
      return 'bg-red-100 text-red-800 border-red-300';
    case 'Terjadwal':
      return 'bg-blue-100 text-blue-800 border-blue-300';
    case 'Pagi':
      return 'bg-amber-100 text-amber-800 border-amber-300';
    case 'Siang':
      return 'bg-orange-100 text-orange-800 border-orange-300';
    case 'Malam':
      return 'bg-indigo-100 text-indigo-800 border-indigo-300';
    default:
      return 'bg-gray-100 text-gray-700 border-gray-300';
  }
}
