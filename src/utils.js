import * as XLSX from 'xlsx';

/* ---------- Pul va son formati ---------- */
export const fmt = (n) =>
  Math.round(Number(n) || 0).toLocaleString('ru-RU').replace(/ /g, ' ');

export const money = (n) => `${fmt(n)} UZS`;

/** Katta summalarni qisqa ko'rsatish: 1 250 000 -> 1.25 mln */
export const fmtShort = (n) => {
  const v = Number(n) || 0;
  const a = Math.abs(v);
  if (a >= 1e9) return `${(v / 1e9).toFixed(2).replace(/\.?0+$/, '')} mlrd`;
  if (a >= 1e6) return `${(v / 1e6).toFixed(2).replace(/\.?0+$/, '')} mln`;
  if (a >= 1e3) return `${(v / 1e3).toFixed(1).replace(/\.?0+$/, '')} ming`;
  return fmt(v);
};

export const pct = (part, total) =>
  total > 0 ? Math.round((part / total) * 1000) / 10 : 0;

/* ---------- Sana (mahalliy vaqt bo'yicha, UTC xatosisiz) ---------- */
const pad = (n) => String(n).padStart(2, '0');

export const toDateStr = (d) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const todayStr = () => toDateStr(new Date());

export const addDays = (dateStr, days) => {
  const d = new Date(`${dateStr}T00:00:00`);
  d.setDate(d.getDate() + days);
  return toDateStr(d);
};

export const monthStartStr = (offset = 0) => {
  const n = new Date();
  return toDateStr(new Date(n.getFullYear(), n.getMonth() + offset, 1));
};

export const monthEndStr = (offset = 0) => {
  const n = new Date();
  return toDateStr(new Date(n.getFullYear(), n.getMonth() + offset + 1, 0));
};

export const yearStartStr = () => `${new Date().getFullYear()}-01-01`;

const MONTHS = ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avg', 'sen', 'okt', 'noy', 'dek'];

/** 2026-11-10 -> 10 noy 2026 */
export const niceDate = (s) => {
  if (!s) return '—';
  const [y, m, d] = s.split('-');
  return `${Number(d)} ${MONTHS[Number(m) - 1] || ''} ${y}`;
};

export const shortDate = (s) => {
  if (!s) return '';
  const [, m, d] = s.split('-');
  return `${Number(d)} ${MONTHS[Number(m) - 1] || ''}`;
};

/** Bugundan necha kun keyin (manfiy bo'lsa — o'tib ketgan) */
export const daysUntil = (dateStr) =>
  Math.round((new Date(`${dateStr}T00:00:00`) - new Date(`${todayStr()}T00:00:00`)) / 86400000);

/** To'lash muddati holati: { text, tone } */
export const dueStatus = (dueDate) => {
  if (!dueDate) return { text: 'Muddatsiz', tone: 'slate', days: null };
  const d = daysUntil(dueDate);
  if (d < 0) return { text: `${-d} kun o'tgan`, tone: 'red', days: d };
  if (d === 0) return { text: 'Bugun to\'lashi kerak', tone: 'amber', days: d };
  if (d <= 3) return { text: `${d} kundan keyin`, tone: 'amber', days: d };
  return { text: `${d} kundan keyin`, tone: 'green', days: d };
};

export const inRange = (date, from, to) => (!from || date >= from) && (!to || date <= to);

/** Sana oralig'idagi barcha kunlar ro'yxati (grafik uchun, ko'pi bilan 62 kun) */
export const daysBetween = (from, to) => {
  const out = [];
  let cur = from;
  let guard = 0;
  while (cur <= to && guard < 400) {
    out.push(cur);
    cur = addDays(cur, 1);
    guard++;
  }
  return out;
};

/* ---------- ID generatsiya (o'chirishdan keyin ham takrorlanmaydi) ---------- */
export const nextDocId = (prefix, list) => {
  const max = list.reduce((m, x) => {
    const n = parseInt(String(x.id).split('-')[1], 10);
    return Number.isFinite(n) && n > m ? n : m;
  }, 1000);
  return `${prefix}-${max + 1}`;
};

/* ---------- Savdo hisob-kitoblari ---------- */
export const saleCost = (s) =>
  (s.items || []).reduce((a, i) => a + (Number(i.costPrice) || 0) * (Number(i.qty) || 0), 0);

/** Yalpi foyda = savdo summasi (chegirma ayirilgan) - tannarx */
export const saleProfit = (s) => (Number(s.totalAmount) || 0) - saleCost(s);

export const saleQty = (s) => (s.items || []).reduce((a, i) => a + (Number(i.qty) || 0), 0);

/* ---------- Guruhlash ---------- */
export const groupBy = (list, keyFn) => {
  const map = new Map();
  list.forEach((x) => {
    const k = keyFn(x);
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(x);
  });
  return map;
};

export const sum = (list, fn) => list.reduce((a, x) => a + (Number(fn(x)) || 0), 0);

/* ---------- Excelga eksport ---------- */
export const exportExcel = (fileName, sheets) => {
  const wb = XLSX.utils.book_new();
  sheets.forEach(({ name, rows }) => {
    const ws = XLSX.utils.json_to_sheet(rows.length ? rows : [{ Xabar: "Ma'lumot yo'q" }]);
    const widths = Object.keys(rows[0] || { Xabar: '' }).map((k) => ({
      wch: Math.min(40, Math.max(k.length + 2, ...rows.slice(0, 50).map((r) => String(r[k] ?? '').length + 2))),
    }));
    ws['!cols'] = widths;
    XLSX.utils.book_append_sheet(wb, ws, name.slice(0, 31));
  });
  XLSX.writeFile(wb, `${fileName}_${todayStr()}.xlsx`);
};
