import React, { useEffect } from 'react';
import { X, Calendar, Search, Inbox } from 'lucide-react';
import { fmt, fmtShort, shortDate, todayStr, addDays, monthStartStr, monthEndStr, yearStartStr } from '../utils';

/* ---------- Sahifa sarlavhasi ---------- */
export function PageHeader({ icon: Icon, title, subtitle, action, back }) {
  return (
    <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-sm flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        {back}
        {Icon && (
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Icon className="w-5 h-5" />
          </div>
        )}
        <div className="min-w-0">
          <h2 className="text-lg font-bold text-slate-800 truncate">{title}</h2>
          {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

export function PrimaryButton({ children, className = '', ...props }) {
  return (
    <button
      {...props}
      className={`bg-blue-600 hover:bg-blue-700 active:scale-95 text-white px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-md shadow-blue-500/20 transition cursor-pointer shrink-0 ${className}`}
    >
      {children}
    </button>
  );
}

/* ---------- Statistika kartasi ---------- */
const TONES = {
  blue: 'bg-blue-50 text-blue-600',
  green: 'bg-emerald-50 text-emerald-600',
  red: 'bg-rose-50 text-rose-600',
  amber: 'bg-amber-50 text-amber-600',
  violet: 'bg-violet-50 text-violet-600',
  slate: 'bg-slate-100 text-slate-600',
};
const VALUE_TONES = {
  blue: 'text-blue-600',
  green: 'text-emerald-600',
  red: 'text-rose-600',
  amber: 'text-amber-600',
  violet: 'text-violet-600',
  slate: 'text-slate-800',
};

export function StatCard({ label, value, hint, icon: Icon, tone = 'slate', suffix = '' }) {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-3.5 shadow-sm min-w-0">
      <div className="flex items-start justify-between gap-2">
        <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider leading-tight">{label}</span>
        {Icon && (
          <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${TONES[tone]}`}>
            <Icon className="w-4 h-4" />
          </span>
        )}
      </div>
      <div className={`text-lg font-extrabold mt-1.5 truncate ${VALUE_TONES[tone]}`} title={`${value}${suffix}`}>
        {value}
        {suffix && <span className="text-[11px] font-semibold text-slate-400 ml-1">{suffix}</span>}
      </div>
      {hint && <div className="text-[11px] text-slate-400 mt-0.5 truncate">{hint}</div>}
    </div>
  );
}

/* ---------- Kartochka (blok) ---------- */
export function Card({ title, right, children, className = '', padded = true }) {
  return (
    <div className={`bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden ${className}`}>
      {(title || right) && (
        <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2">
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">{title}</h3>
          {right}
        </div>
      )}
      <div className={padded ? 'p-4' : ''}>{children}</div>
    </div>
  );
}

export function EmptyState({ text = "Ma'lumot topilmadi" }) {
  return (
    <div className="flex flex-col items-center justify-center py-10 text-slate-400 gap-2">
      <Inbox className="w-8 h-8 text-slate-300" />
      <span className="text-xs">{text}</span>
    </div>
  );
}

export function Badge({ children, tone = 'slate' }) {
  const t = {
    blue: 'bg-blue-50 text-blue-600 border-blue-100',
    green: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    red: 'bg-rose-50 text-rose-600 border-rose-100',
    amber: 'bg-amber-50 text-amber-600 border-amber-100',
    violet: 'bg-violet-50 text-violet-600 border-violet-100',
    slate: 'bg-slate-100 text-slate-600 border-slate-200',
  }[tone];
  return <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md border ${t}`}>{children}</span>;
}

/* ---------- Modal ---------- */
export function Modal({ open, onClose, title, subtitle, children, footer, maxWidth = 'max-w-md' }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center sm:p-4" onMouseDown={onClose}>
      <div
        className={`bg-white w-full ${maxWidth} rounded-t-3xl sm:rounded-2xl shadow-2xl flex flex-col max-h-[92vh]`}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 px-5 pt-4 pb-3 border-b border-slate-100">
          <div className="min-w-0">
            <h3 className="font-bold text-slate-800 text-base truncate">{title}</h3>
            {subtitle && <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>}
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer shrink-0">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="px-5 py-3 border-t border-slate-100">{footer}</div>}
      </div>
    </div>
  );
}

/* ---------- Qidiruv maydoni ---------- */
export function SearchInput({ value, onChange, placeholder = 'Qidirish...', className = '' }) {
  return (
    <div className={`relative ${className}`}>
      <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500 shadow-sm"
      />
    </div>
  );
}

/* ---------- Segment (tab) tugmalar ---------- */
export function Segmented({ options, value, onChange }) {
  return (
    <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
      {options.map((o) => (
        <button
          key={o.id}
          onClick={() => onChange(o.id)}
          className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold transition cursor-pointer shrink-0 ${
            value === o.id ? 'bg-blue-600 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          {o.label}
          {o.count !== undefined && <span className={`ml-1 ${value === o.id ? 'text-blue-100' : 'text-slate-400'}`}>{o.count}</span>}
        </button>
      ))}
    </div>
  );
}

/* ---------- Sana oralig'i va tezkor davrlar ---------- */
export const PERIODS = [
  { id: 'today', label: 'Bugun', get: () => [todayStr(), todayStr()] },
  { id: 'yesterday', label: 'Kecha', get: () => [addDays(todayStr(), -1), addDays(todayStr(), -1)] },
  { id: 'week', label: '7 kun', get: () => [addDays(todayStr(), -6), todayStr()] },
  { id: 'month', label: 'Shu oy', get: () => [monthStartStr(), todayStr()] },
  { id: 'prevmonth', label: "O'tgan oy", get: () => [monthStartStr(-1), monthEndStr(-1)] },
  { id: 'year', label: 'Shu yil', get: () => [yearStartStr(), todayStr()] },
  { id: 'all', label: 'Hammasi', get: () => ['', ''] },
];

export function DateRangeBar({ from, to, onChange, period, onPeriod }) {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-3 shadow-sm space-y-2.5 print:hidden">
      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
        {PERIODS.map((p) => (
          <button
            key={p.id}
            onClick={() => {
              const [f, t] = p.get();
              onChange(f, t);
              onPeriod(p.id);
            }}
            className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold transition cursor-pointer shrink-0 ${
              period === p.id ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-2 text-xs text-slate-500">
        <Calendar className="w-4 h-4 text-blue-600 shrink-0" />
        <input
          type="date"
          value={from}
          onChange={(e) => { onChange(e.target.value, to); onPeriod('custom'); }}
          className="px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs flex-1 min-w-0"
        />
        <span>—</span>
        <input
          type="date"
          value={to}
          onChange={(e) => { onChange(from, e.target.value); onPeriod('custom'); }}
          className="px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs flex-1 min-w-0"
        />
      </div>
    </div>
  );
}

/* ---------- Kunlik ustunli grafik ---------- */
export function DailyBars({ data, color = 'bg-blue-500', negativeColor = 'bg-rose-500', height = 120 }) {
  // data: [{ date, value }]
  const max = Math.max(1, ...data.map((d) => Math.abs(d.value)));
  const dense = data.length > 20;
  const labelEvery = Math.max(1, Math.ceil(data.length / 6));
  return (
    <div>
      <div className="flex items-end gap-[3px]" style={{ height }}>
        {data.map((d) => {
          const h = Math.max(d.value !== 0 ? 4 : 1, (Math.abs(d.value) / max) * (height - 8));
          return (
            <div key={d.date} className="flex-1 min-w-0 flex flex-col justify-end h-full group relative">
              <div
                className={`${d.value < 0 ? negativeColor : color} rounded-t-sm transition-all ${d.value === 0 ? 'opacity-20' : 'group-hover:opacity-80'}`}
                style={{ height: h }}
              />
              <div className="hidden group-hover:block absolute bottom-full mb-1 left-1/2 -translate-x-1/2 z-10 bg-slate-800 text-white text-[10px] font-semibold px-2 py-1 rounded-md whitespace-nowrap pointer-events-none">
                {shortDate(d.date)}: {fmt(d.value)}
              </div>
            </div>
          );
        })}
      </div>
      <div className="flex gap-[3px] mt-1.5">
        {data.map((d, i) => (
          <div key={d.date} className="flex-1 min-w-0 text-center text-[9px] text-slate-400 overflow-visible">
            {i % labelEvery === 0 && !dense ? shortDate(d.date) : i % labelEvery === 0 ? shortDate(d.date) : ''}
          </div>
        ))}
      </div>
      <div className="flex justify-between text-[10px] text-slate-400 mt-1">
        <span>0</span>
        <span>eng ko'p: {fmtShort(max)}</span>
      </div>
    </div>
  );
}

/* ---------- Gorizontal ulush ro'yxati ---------- */
export function ShareBars({ items, color = 'bg-blue-500', unit = 'UZS', emptyText }) {
  // items: [{ label, value, sub }]
  const total = items.reduce((a, i) => a + i.value, 0);
  const max = Math.max(1, ...items.map((i) => i.value));
  if (items.length === 0) return <EmptyState text={emptyText} />;
  return (
    <div className="space-y-3">
      {items.map((it) => (
        <div key={it.label} className="space-y-1">
          <div className="flex items-baseline justify-between gap-2 text-xs">
            <span className="font-semibold text-slate-700 truncate">{it.label}</span>
            <span className="font-bold text-slate-800 shrink-0">
              {fmt(it.value)} <span className="text-[10px] text-slate-400 font-medium">{unit}</span>
            </span>
          </div>
          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
            <div className={`h-full rounded-full ${color}`} style={{ width: `${(it.value / max) * 100}%` }} />
          </div>
          <div className="flex justify-between text-[10px] text-slate-400">
            <span>{it.sub}</span>
            <span>{total > 0 ? Math.round((it.value / total) * 1000) / 10 : 0}%</span>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ---------- Jadval ---------- */
export function DataTable({ columns, rows, footer, onRowClick, empty }) {
  // columns: [{ key, label, align, render, className }]
  if (rows.length === 0) return <EmptyState text={empty} />;
  return (
    <div className="overflow-x-auto -mx-4 sm:mx-0">
      <table className="w-full text-xs min-w-max sm:min-w-0">
        <thead>
          <tr className="text-[10px] uppercase tracking-wider text-slate-400 border-b border-slate-100">
            {columns.map((c) => (
              <th key={c.key} className={`py-2 px-3 font-bold ${c.align === 'right' ? 'text-right' : 'text-left'}`}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-50">
          {rows.map((r, i) => (
            <tr
              key={r.key ?? i}
              onClick={onRowClick ? () => onRowClick(r) : undefined}
              className={`${onRowClick ? 'cursor-pointer hover:bg-blue-50/50' : ''} transition`}
            >
              {columns.map((c) => (
                <td key={c.key} className={`py-2.5 px-3 ${c.align === 'right' ? 'text-right' : 'text-left'} ${c.className || 'text-slate-700'}`}>
                  {c.render ? c.render(r) : r[c.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        {footer && (
          <tfoot>
            <tr className="border-t-2 border-slate-200 bg-slate-50 font-bold text-slate-800">
              {footer.map((f, i) => (
                <td key={i} className={`py-2.5 px-3 ${columns[i]?.align === 'right' ? 'text-right' : 'text-left'}`}>
                  {f}
                </td>
              ))}
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}
