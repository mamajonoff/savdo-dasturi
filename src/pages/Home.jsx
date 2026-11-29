import React from 'react';
import { Wallet, ArrowUpRight, ArrowDownLeft, AlertTriangle, ShoppingCart, PackagePlus, CreditCard, TrendingUp, ChevronRight, PackageX } from 'lucide-react';
import { StatCard, Card, DailyBars, Badge } from '../components/ui';
import { buildCashTransactions } from '../reports/data';
import { fmt, money, todayStr, addDays, sum, saleProfit, saleQty, niceDate } from '../utils';

export default function Home({ settings, sales, payments, expenses, returnsList, invoices, products, customers, suppliers, goto }) {
  const today = todayStr();
  const limit = Number(settings.lowStockLimit) || 10;

  const todaySales = sales.filter((s) => s.date === today);
  const todayTotal = sum(todaySales, (s) => s.totalAmount);
  const todayProfit = sum(todaySales, saleProfit);

  const cashTx = buildCashTransactions({ sales, payments, expenses, returnsList, invoices });
  const cashBalance = sum(cashTx, (t) => (t.action === 'in' ? t.amount : -t.amount));
  const todayIn = sum(cashTx.filter((t) => t.date === today && t.action === 'in'), (t) => t.amount);
  const todayOut = sum(cashTx.filter((t) => t.date === today && t.action === 'out'), (t) => t.amount);

  const receivable = sum(customers.filter((c) => c.balance > 0), (c) => c.balance);
  const payable = sum(suppliers.filter((s) => s.balance > 0), (s) => s.balance);
  const debtors = customers.filter((c) => c.balance > 0).sort((a, b) => b.balance - a.balance).slice(0, 3);

  const lowStock = products.filter((p) => p.stock <= limit).sort((a, b) => a.stock - b.stock);
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6)).map((d) => ({
    date: d,
    value: sum(sales.filter((s) => s.date === d), (s) => s.totalAmount),
  }));
  const weekTotal = sum(week, (d) => d.value);
  const recent = [...sales].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)).slice(0, 4);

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

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Bugungi savdo" value={fmt(todayTotal)} suffix="UZS" icon={ShoppingCart} tone="green" hint={`${todaySales.length} ta savdo · ${fmt(sum(todaySales, saleQty))} dona`} />
        {settings.showCostPrice !== false && <StatCard label="Bugungi foyda" value={fmt(todayProfit)} suffix="UZS" icon={TrendingUp} tone="violet" hint="Yalpi foyda" />}
        <StatCard label="Haqdorlik (mijozlar)" value={fmt(receivable)} suffix="UZS" icon={ArrowDownLeft} tone="green" hint="Biz olishimiz kerak" />
        <StatCard label="Qarzdorlik (ta'minotchi)" value={fmt(payable)} suffix="UZS" icon={ArrowUpRight} tone="red" hint="Biz berishimiz kerak" />
      </div>

      <Card title="Oxirgi 7 kunlik savdo" right={<span className="text-xs font-bold text-emerald-600">{money(weekTotal)}</span>}>
        <DailyBars data={week} color="bg-blue-500" height={100} />
      </Card>

      <div className="grid lg:grid-cols-2 gap-4">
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

        <Card title="Eng katta qarzdorlar" right={<button onClick={() => goto('mijozlar')} className="text-[11px] text-blue-600 font-semibold cursor-pointer">Hammasi</button>}>
          {debtors.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-4">Qarzdor mijoz yo'q ✓</p>
          ) : (
            <div className="space-y-2">
              {debtors.map((c) => (
                <div key={c.id} className="flex justify-between items-center bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-700 truncate">{c.name}</div>
                    {c.phone && <div className="text-[10px] text-slate-400">{c.phone}</div>}
                  </div>
                  <span className="text-xs font-bold text-rose-600 shrink-0">{fmt(c.balance)} UZS</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Card title="Oxirgi savdolar" right={<button onClick={() => goto('savdo')} className="text-[11px] text-blue-600 font-semibold cursor-pointer">Hammasi</button>} padded={false}>
        {recent.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-6">Hali savdo yo'q</p>
        ) : (
          <div className="divide-y divide-slate-50">
            {recent.map((s) => (
              <button key={s.id} onClick={() => goto('savdo')} className="w-full px-4 py-3 flex items-center justify-between gap-3 hover:bg-slate-50 transition cursor-pointer text-left">
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-800 truncate">{s.customerName || '1 martalik mijoz'}</div>
                  <div className="text-[11px] text-slate-400">{s.id} · {niceDate(s.date)}</div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <span className="text-sm font-bold text-emerald-600">{fmt(s.totalAmount)}</span>
                  <ChevronRight className="w-4 h-4 text-slate-300" />
                </div>
              </button>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
