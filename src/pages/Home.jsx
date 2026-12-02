import React, { useState } from 'react';
import { Wallet, AlertTriangle, ShoppingCart, PackagePlus, CreditCard, TrendingUp, PackageX, Phone, HandCoins, Search } from 'lucide-react';
import { StatCard, Card, Badge, Segmented } from '../components/ui';
import { buildCashTransactions } from '../reports/data';
import { fmt, todayStr, sum, saleProfit, saleQty, niceDate, dueStatus } from '../utils';

const TIME_FILTERS = [
  { id: 'all', label: 'Hammasi' },
  { id: 'overdue', label: "Muddati o'tgan" },
  { id: 'today', label: 'Bugun' },
  { id: 'week', label: '7 kun ichida' },
  { id: 'month', label: '30 kun ichida' },
  { id: 'none', label: 'Muddatsiz' },
];

const AMOUNT_PRESETS = [
  { v: 0, label: 'Barcha summa' },
  { v: 100000, label: '100 mingdan' },
  { v: 500000, label: '500 mingdan' },
  { v: 1000000, label: '1 mln dan' },
  { v: 5000000, label: '5 mln dan' },
];

export default function Home({ settings, sales, payments, expenses, returnsList, invoices, products, customers, goto }) {
  const today = todayStr();
  const limit = Number(settings.lowStockLimit) || 10;

  const [timeFilter, setTimeFilter] = useState('all');
  const [minAmount, setMinAmount] = useState(0);
  const [sortBy, setSortBy] = useState('amount');
  const [q, setQ] = useState('');

  const todaySales = sales.filter((s) => s.date === today);
  const todayTotal = sum(todaySales, (s) => s.totalAmount);
  const todayProfit = sum(todaySales, saleProfit);

  const cashTx = buildCashTransactions({ sales, payments, expenses, returnsList, invoices });
  const cashBalance = (Number(settings.openingCash) || 0) + sum(cashTx, (t) => (t.action === 'in' ? t.amount : -t.amount));
  const todayIn = sum(cashTx.filter((t) => t.date === today && t.action === 'in'), (t) => t.amount);
  const todayOut = sum(cashTx.filter((t) => t.date === today && t.action === 'out'), (t) => t.amount);

  const lowStock = products.filter((p) => p.stock <= limit).sort((a, b) => a.stock - b.stock);

  /* ----- Qarzdorlar ----- */
  const allDebtors = customers
    .filter((c) => c.balance > 0)
    .map((c) => ({ ...c, due: dueStatus(c.dueDate) }));
  const totalDebt = sum(allDebtors, (c) => c.balance);

  const timeMatch = (c) => {
    const d = c.due.days;
    switch (timeFilter) {
      case 'overdue': return d !== null && d < 0;
      case 'today': return d === 0;
      case 'week': return d !== null && d >= 0 && d <= 7;
      case 'month': return d !== null && d >= 0 && d <= 30;
      case 'none': return d === null;
      default: return true;
    }
  };

  const debtors = allDebtors
    .filter((c) => timeMatch(c) && c.balance >= minAmount)
    .filter((c) => !q || c.name.toLowerCase().includes(q.toLowerCase()) || (c.phone || '').includes(q))
    .sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'due') {
        const da = a.due.days ?? 99999;
        const db = b.due.days ?? 99999;
        return da - db || b.balance - a.balance;
      }
      return b.balance - a.balance;
    });
  const overdueCount = allDebtors.filter((c) => c.due.days !== null && c.due.days < 0).length;

  const hour = new Date().getHours();
  const greeting = hour < 5 ? 'Xayrli tun' : hour < 12 ? 'Xayrli tong' : hour < 18 ? 'Xayrli kun' : 'Xayrli kech';

  return (
    <div className="space-y-4">
      <div className="bg-gradient-to-br from-blue-600 to-indigo-600 text-white rounded-3xl p-5 shadow-lg shadow-blue-500/20">
        <div className="flex justify-between items-start">
          <div>
            <p className="text-blue-100 text-xs">{greeting}! · {niceDate(today)}</p>
            <p className="font-bold text-lg">{settings.shopName}</p>
          </div>
          <Wallet className="w-6 h-6 text-blue-200" />
        </div>
        <div className="mt-4 text-blue-100 text-[11px] font-semibold uppercase tracking-wider">Kassadagi pul</div>
        <div className="text-3xl font-extrabold">{fmt(cashBalance)} <span className="text-base font-semibold text-blue-200">UZS</span></div>
        <div className="grid grid-cols-2 gap-2 mt-4 text-xs">
          <div className="bg-white/15 rounded-xl p-2.5"><div className="text-blue-100 text-[10px] uppercase font-bold">Bugun kirim</div><div className="font-bold mt-0.5">+{fmt(todayIn)}</div></div>
          <div className="bg-white/15 rounded-xl p-2.5"><div className="text-blue-100 text-[10px] uppercase font-bold">Bugun chiqim</div><div className="font-bold mt-0.5">-{fmt(todayOut)}</div></div>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {[
          { id: 'savdo', label: 'Yangi savdo', icon: ShoppingCart, c: 'bg-emerald-50 text-emerald-600' },
          { id: 'kirim', label: 'Kirim', icon: PackagePlus, c: 'bg-violet-50 text-violet-600' },
          { id: 'tolov', label: "To'lov", icon: CreditCard, c: 'bg-amber-50 text-amber-600' },
          { id: 'hisobotlar', label: 'Hisobot', icon: TrendingUp, c: 'bg-blue-50 text-blue-600' },
        ].map((a) => (
          <button key={a.id} onClick={() => goto(a.id)} className="bg-white border border-slate-200 rounded-2xl py-3 flex flex-col items-center gap-1.5 shadow-sm hover:shadow-md transition cursor-pointer active:scale-95">
            <span className={`w-10 h-10 rounded-xl flex items-center justify-center ${a.c}`}><a.icon className="w-5 h-5" /></span>
            <span className="text-[11px] font-semibold text-slate-700">{a.label}</span>
          </button>
        ))}
      </div>

      <div className={`grid gap-3 ${settings.showCostPrice !== false ? 'grid-cols-2' : 'grid-cols-1'}`}>
        <StatCard label="Bugungi savdo" value={fmt(todayTotal)} suffix="UZS" icon={ShoppingCart} tone="green" hint={`${todaySales.length} ta savdo · ${fmt(sum(todaySales, saleQty))} dona`} />
        {settings.showCostPrice !== false && <StatCard label="Bugungi foyda" value={fmt(todayProfit)} suffix="UZS" icon={TrendingUp} tone="violet" hint="Yalpi foyda" />}
      </div>

      {/* Tugab qolayotgan tovarlar */}
      <Card
        title="Tugab qolayotgan tovarlar"
        right={<Badge tone={lowStock.length ? 'amber' : 'green'}>{lowStock.length} ta</Badge>}
      >
        {lowStock.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-4">Hamma tovar yetarli ✓</p>
        ) : (
          <div className="space-y-2">
            {lowStock.slice(0, 6).map((p) => (
              <div key={p.id} className="flex justify-between items-center bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                <span className="text-sm font-medium text-slate-700 flex items-center gap-1.5">
                  {p.stock <= 0 ? <PackageX className="w-4 h-4 text-rose-500" /> : <AlertTriangle className="w-4 h-4 text-amber-500" />}
                  {p.name}
                </span>
                <span className={`text-xs font-bold ${p.stock <= 0 ? 'text-rose-600' : 'text-amber-600'}`}>{p.stock <= 0 ? 'Tugagan' : `${p.stock} dona qoldi`}</span>
              </div>
            ))}
            {lowStock.length > 6 && <button onClick={() => goto('ombor')} className="text-xs text-blue-600 font-semibold cursor-pointer">Yana {lowStock.length - 6} ta →</button>}
          </div>
        )}
      </Card>

      {/* Qarzdorlar */}
      <Card
        title="Qarzdorlar"
        right={<Badge tone={allDebtors.length ? 'red' : 'green'}>{allDebtors.length} ta</Badge>}
        padded={false}
      >
        <div className="p-4 space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <div className="bg-rose-50 border border-rose-100 rounded-xl p-2.5">
              <div className="text-[10px] uppercase font-bold text-rose-400">Umumiy qarz</div>
              <div className="text-base font-extrabold text-rose-600">{fmt(totalDebt)}</div>
            </div>
            <div className={`rounded-xl p-2.5 border ${overdueCount ? 'bg-amber-50 border-amber-100' : 'bg-slate-50 border-slate-100'}`}>
              <div className={`text-[10px] uppercase font-bold ${overdueCount ? 'text-amber-500' : 'text-slate-400'}`}>Muddati o'tgan</div>
              <div className={`text-base font-extrabold ${overdueCount ? 'text-amber-600' : 'text-slate-500'}`}>{overdueCount} ta</div>
            </div>
          </div>

          <div className="relative">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Ism yoki telefon..."
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500"
            />
          </div>

          <Segmented options={TIME_FILTERS} value={timeFilter} onChange={setTimeFilter} />

          <div className="grid grid-cols-2 gap-2">
            <select value={minAmount} onChange={(e) => setMinAmount(Number(e.target.value))} className="bg-slate-50 border border-slate-200 text-xs font-medium px-2 py-2 rounded-xl text-slate-600 cursor-pointer">
              {AMOUNT_PRESETS.map((a) => <option key={a.v} value={a.v}>{a.label}</option>)}
            </select>
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="bg-slate-50 border border-slate-200 text-xs font-medium px-2 py-2 rounded-xl text-slate-600 cursor-pointer">
              <option value="amount">Summa bo'yicha</option>
              <option value="due">Muddat bo'yicha</option>
              <option value="name">Ism bo'yicha</option>
            </select>
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-500">
            <span>Topildi: <b className="text-slate-700">{debtors.length} ta</b></span>
            <span>Jami: <b className="text-rose-600">{fmt(sum(debtors, (c) => c.balance))} UZS</b></span>
          </div>

          {debtors.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-6">{allDebtors.length === 0 ? "Qarzdor mijoz yo'q ✓" : "Filtr bo'yicha qarzdor topilmadi"}</p>
          ) : (
            <div className="space-y-2 max-h-[28rem] overflow-y-auto pr-0.5">
              {debtors.map((c) => (
                <div key={c.id} className="bg-slate-50 border border-slate-100 rounded-xl p-3 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-slate-800 truncate">{c.name}</div>
                      {c.address && <div className="text-[11px] text-slate-400 truncate">{c.address}</div>}
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-sm font-extrabold text-rose-600">{fmt(c.balance)}</div>
                      <div className="text-[10px] text-slate-400">UZS</div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <Badge tone={c.due.tone}>{c.dueDate ? `${niceDate(c.dueDate)} · ${c.due.text}` : c.due.text}</Badge>
                      {c.debtDate && <span className="text-[10px] text-slate-400">nasiya: {niceDate(c.debtDate)}</span>}
                    </div>
                    <div className="flex items-center gap-1.5">
                      {c.phone && (
                        <a href={`tel:${c.phone}`} className="inline-flex items-center gap-1 bg-blue-50 text-blue-600 hover:bg-blue-100 px-2 py-1 rounded-lg text-[11px] font-semibold">
                          <Phone className="w-3 h-3" />Qo'ng'iroq
                        </a>
                      )}
                      <button onClick={() => goto('tolov')} className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 px-2 py-1 rounded-lg text-[11px] font-semibold cursor-pointer">
                        <HandCoins className="w-3 h-3" />To'lov
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
