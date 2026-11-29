import React, { useMemo, useState } from 'react';
import { ShoppingCart, Receipt, Percent, Banknote, CreditCard, HandCoins, Package, TrendingUp, TrendingDown, Wallet } from 'lucide-react';
import { StatCard, Card, DailyBars, ShareBars, DataTable, Badge } from '../components/ui';
import { ReportActions, DocModal, Row } from './common';
import { productStats, returnCost, previousRange } from './data';
import { fmt, money, niceDate, inRange, daysBetween, sum, saleCost, saleProfit, saleQty, pct } from '../utils';

/* Kunlar bo'yicha qator (grafik uchun) */
function dailySeries(from, to, rows, valueFn) {
  const map = new Map();
  rows.forEach((r) => map.set(r.date, (map.get(r.date) || 0) + valueFn(r)));
  let days;
  if (from && to) days = daysBetween(from, to);
  else days = [...map.keys()].sort();
  if (days.length > 62) {
    // Juda uzun davr bo'lsa oylar bo'yicha jamlaymiz
    const byMonth = new Map();
    days.forEach((d) => byMonth.set(d.slice(0, 7), (byMonth.get(d.slice(0, 7)) || 0) + (map.get(d) || 0)));
    return [...byMonth.entries()].map(([m, value]) => ({ date: `${m}-01`, value }));
  }
  return days.map((d) => ({ date: d, value: map.get(d) || 0 }));
}

/* ======================= SAVDO HISOBOTI ======================= */
export function SavdoReport({ sales, from, to }) {
  const [doc, setDoc] = useState(null);
  const rows = useMemo(() => sales.filter((s) => inRange(s.date, from, to)).sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)), [sales, from, to]);

  const total = sum(rows, (s) => s.totalAmount);
  const discount = sum(rows, (s) => s.discount);
  const cash = sum(rows, (s) => s.cashAmount);
  const card = sum(rows, (s) => s.cardAmount);
  const debt = sum(rows, (s) => s.debt);
  const qty = sum(rows, saleQty);
  const avg = rows.length ? total / rows.length : 0;

  const prev = previousRange(from, to);
  const prevTotal = prev ? sum(sales.filter((s) => inRange(s.date, prev[0], prev[1])), (s) => s.totalAmount) : null;
  const change = prevTotal ? ((total - prevTotal) / prevTotal) * 100 : null;

  const products = productStats(rows).slice(0, 8);
  const customers = (() => {
    const m = new Map();
    rows.forEach((s) => {
      const k = s.customerName || '1 martalik mijozlar';
      const r = m.get(k) || { label: k, value: 0, n: 0 };
      r.value += s.totalAmount || 0;
      r.n += 1;
      m.set(k, r);
    });
    return [...m.values()].sort((a, b) => b.value - a.value).slice(0, 6).map((r) => ({ ...r, sub: `${r.n} ta savdo` }));
  })();

  const sheets = [
    {
      name: 'Savdolar',
      rows: rows.map((s) => ({
        ID: s.id, Sana: s.date, Mijoz: s.customerName || '1 martalik', 'Tovar soni': saleQty(s),
        'Tovarlar summasi': s.subTotal ?? s.totalAmount, Chegirma: s.discount || 0, Jami: s.totalAmount,
        Naqd: s.cashAmount || 0, Plastik: s.cardAmount || 0, Qarz: s.debt || 0,
      })),
    },
    { name: 'Tovarlar', rows: productStats(rows).map((p) => ({ Tovar: p.name, Soni: p.qty, Tushum: p.revenue })) },
  ];

  return (
    <div className="space-y-4">
      <ReportActions fileName="Savdo_hisoboti" sheets={sheets} />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Savdolar soni" value={fmt(rows.length)} suffix="ta" icon={Receipt} tone="blue" hint={`${fmt(qty)} dona tovar sotildi`} />
        <StatCard label="Jami savdo" value={fmt(total)} suffix="UZS" icon={ShoppingCart} tone="green"
          hint={change === null ? `O'rtacha chek: ${fmt(avg)}` : `Oldingi davrga nisbatan ${change >= 0 ? '+' : ''}${change.toFixed(1)}%`} />
        <StatCard label="Berilgan chegirma" value={fmt(discount)} suffix="UZS" icon={Percent} tone="amber" hint={`Savdoning ${pct(discount, total + discount)}%`} />
        <StatCard label="Qarzga berildi" value={fmt(debt)} suffix="UZS" icon={HandCoins} tone="red" hint={`${rows.filter((s) => s.debt > 0).length} ta savdo`} />
      </div>

      <Card title="To'lov turlari">
        <div className="grid grid-cols-3 gap-3 text-center">
          {[
            { l: 'Naqd', v: cash, i: Banknote, c: 'text-emerald-600 bg-emerald-50' },
            { l: 'Plastik / o\'tkazma', v: card, i: CreditCard, c: 'text-blue-600 bg-blue-50' },
            { l: 'Qarz', v: debt, i: HandCoins, c: 'text-rose-600 bg-rose-50' },
          ].map((x) => (
            <div key={x.l} className={`rounded-xl p-3 ${x.c}`}>
              <x.i className="w-5 h-5 mx-auto mb-1" />
              <div className="text-[10px] font-bold uppercase opacity-80">{x.l}</div>
              <div className="font-extrabold text-sm">{fmt(x.v)}</div>
              <div className="text-[10px] opacity-70">{pct(x.v, total)}%</div>
            </div>
          ))}
        </div>
      </Card>

      <Card title="Kunlar bo'yicha savdo">
        {rows.length === 0 ? <div className="text-center text-xs text-slate-400 py-6">Ushbu davrda savdo bo'lmagan</div> : <DailyBars data={dailySeries(from, to, rows, (s) => s.totalAmount)} color="bg-emerald-500" />}
      </Card>

      <div className="grid lg:grid-cols-2 gap-4">
        <Card title="Eng ko'p sotilgan tovarlar">
          <ShareBars items={products.map((p) => ({ label: p.name, value: p.revenue, sub: `${fmt(p.qty)} dona` }))} color="bg-emerald-500" emptyText="Savdo yo'q" />
        </Card>
        <Card title="Eng yaxshi mijozlar">
          <ShareBars items={customers} color="bg-blue-500" emptyText="Savdo yo'q" />
        </Card>
      </div>

      <Card title={`Savdo hujjatlari (${rows.length})`} padded={false}>
        <div className="p-4 pt-2">
          <DataTable
            onRowClick={(r) => setDoc(r)}
            columns={[
              { key: 'id', label: 'ID', render: (r) => <Badge tone="blue">{r.id}</Badge> },
              { key: 'date', label: 'Sana', render: (r) => niceDate(r.date) },
              { key: 'cust', label: 'Mijoz', className: 'text-slate-800 font-semibold', render: (r) => r.customerName || '1 martalik' },
              { key: 'qty', label: 'Soni', align: 'right', render: (r) => saleQty(r) },
              { key: 'total', label: 'Summa', align: 'right', className: 'font-bold text-emerald-600', render: (r) => fmt(r.totalAmount) },
              { key: 'debt', label: 'Qarz', align: 'right', className: 'text-rose-600 font-semibold', render: (r) => (r.debt > 0 ? fmt(r.debt) : '—') },
            ]}
            rows={rows}
            footer={['', 'Jami', '', fmt(qty), fmt(total), fmt(debt)]}
            empty="Savdo hujjatlari topilmadi"
          />
        </div>
      </Card>

      <DocModal kind="sale" doc={doc} onClose={() => setDoc(null)} />
    </div>
  );
}

/* ======================= FOYDA HISOBOTI ======================= */
export function FoydaReport({ sales, returnsList, expenses, products, employees, from, to }) {
  const rows = useMemo(() => sales.filter((s) => inRange(s.date, from, to)), [sales, from, to]);
  const rets = returnsList.filter((r) => r.returnType === 'customer' && inRange(r.date, from, to));
  const exps = expenses.filter((e) => inRange(e.date, from, to));

  const gross = sum(rows, (s) => s.subTotal ?? ((s.totalAmount || 0) + (s.discount || 0)));
  const discount = sum(rows, (s) => s.discount);
  const revenue = sum(rows, (s) => s.totalAmount);
  const cost = sum(rows, saleCost);
  const grossProfit = revenue - cost;
  const returnsSum = sum(rets, (r) => r.totalAmount);
  const returnsCostBack = sum(rets, (r) => returnCost(r, products));
  const returnLoss = returnsSum - returnsCostBack; // qaytgan tovarning foydasi yo'qoladi
  const expenseSum = sum(exps, (e) => e.amount);
  const net = grossProfit - returnLoss - expenseSum;
  const margin = revenue > 0 ? (grossProfit / revenue) * 100 : 0;
  const netMargin = revenue > 0 ? (net / revenue) * 100 : 0;
  const salaryFund = sum(employees, (e) => e.salary);

  const stats = productStats(rows);
  const best = [...stats].sort((a, b) => b.profit - a.profit).slice(0, 6);
  const lowMargin = stats.filter((p) => p.margin < 10 && p.qty > 0).sort((a, b) => a.margin - b.margin).slice(0, 5);

  const sheets = [
    {
      name: 'Foyda hisoboti',
      rows: [
        { Ko_rsatkich: "Sotuv summasi (chegirmagacha)", Summa: gross },
        { Ko_rsatkich: 'Chegirmalar', Summa: -discount },
        { Ko_rsatkich: 'Sof tushum', Summa: revenue },
        { Ko_rsatkich: 'Sotilgan tovar tannarxi', Summa: -cost },
        { Ko_rsatkich: 'Yalpi foyda', Summa: grossProfit },
        { Ko_rsatkich: "Qaytarishdan yo'qotilgan foyda", Summa: -returnLoss },
        { Ko_rsatkich: 'Xarajatlar', Summa: -expenseSum },
        { Ko_rsatkich: 'SOF FOYDA', Summa: net },
      ],
    },
    { name: 'Tovarlar foydasi', rows: stats.map((p) => ({ Tovar: p.name, Soni: p.qty, Tushum: p.revenue, Tannarx: p.cost, Foyda: p.profit, 'Marja %': Math.round(p.margin * 10) / 10 })) },
  ];

  return (
    <div className="space-y-4">
      <ReportActions fileName="Foyda_hisoboti" sheets={sheets} />

      <div className={`rounded-2xl p-5 text-white shadow-lg ${net >= 0 ? 'bg-gradient-to-br from-emerald-600 to-emerald-500 shadow-emerald-500/20' : 'bg-gradient-to-br from-rose-600 to-rose-500 shadow-rose-500/20'}`}>
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider opacity-90">Sof foyda</span>
          {net >= 0 ? <TrendingUp className="w-6 h-6 opacity-80" /> : <TrendingDown className="w-6 h-6 opacity-80" />}
        </div>
        <div className="text-3xl font-extrabold mt-1">{net < 0 ? '-' : ''}{fmt(Math.abs(net))} <span className="text-base font-semibold opacity-80">UZS</span></div>
        <div className="text-xs opacity-90 mt-1">Sof rentabellik: {netMargin.toFixed(1)}% · Yalpi marja: {margin.toFixed(1)}%</div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Sof tushum" value={fmt(revenue)} suffix="UZS" icon={Wallet} tone="blue" hint={`${rows.length} ta savdo`} />
        <StatCard label="Tannarx" value={fmt(cost)} suffix="UZS" icon={Package} tone="slate" />
        <StatCard label="Yalpi foyda" value={fmt(grossProfit)} suffix="UZS" icon={TrendingUp} tone="green" hint={`Marja ${margin.toFixed(1)}%`} />
        <StatCard label="Xarajatlar" value={fmt(expenseSum)} suffix="UZS" icon={TrendingDown} tone="red" hint={`${exps.length} ta hujjat`} />
      </div>

      <Card title="Foyda va zarar hisobi">
        <Row label="Sotuv summasi (chegirmagacha)" value={money(gross)} />
        <Row label="Chegirmalar" value={`-${money(discount)}`} tone="red" />
        <Row label="Sof tushum" value={money(revenue)} bold />
        <Row label="Sotilgan tovar tannarxi" value={`-${money(cost)}`} tone="red" />
        <Row label="Yalpi foyda" value={money(grossProfit)} tone={grossProfit >= 0 ? 'green' : 'red'} bold />
        <Row label={`Qaytarishlar (${rets.length} ta) bo'yicha yo'qotilgan foyda`} value={`-${money(returnLoss)}`} tone="red" />
        <Row label="Xarajatlar" value={`-${money(expenseSum)}`} tone="red" />
        <div className="mt-2 pt-2 border-t-2 border-slate-200">
          <Row label="SOF FOYDA" value={`${net < 0 ? '-' : ''}${money(Math.abs(net))}`} tone={net >= 0 ? 'green' : 'red'} bold />
        </div>
        <p className="text-[11px] text-slate-400 mt-3 leading-relaxed">
          Xodimlar oyligi (oylik fond {fmt(salaryFund)} UZS) va ombordagi tovar qiymati bu hisobga kiritilmagan. Foyda faqat sotilgan tovarlar bo'yicha hisoblanadi.
        </p>
      </Card>

      <Card title="Kunlar bo'yicha yalpi foyda">
        {rows.length === 0 ? <div className="text-center text-xs text-slate-400 py-6">Ushbu davrda savdo bo'lmagan</div> : <DailyBars data={dailySeries(from, to, rows, saleProfit)} color="bg-emerald-500" />}
      </Card>

      <div className="grid lg:grid-cols-2 gap-4">
        <Card title="Eng foydali tovarlar">
          <ShareBars items={best.filter((p) => p.profit > 0).map((p) => ({ label: p.name, value: p.profit, sub: `Marja ${p.margin.toFixed(1)}% · ${fmt(p.qty)} dona` }))} color="bg-emerald-500" emptyText="Ma'lumot yo'q" />
        </Card>
        <Card title="Past marjali tovarlar (10% dan kam)">
          {lowMargin.length === 0 ? (
            <div className="text-center text-xs text-slate-400 py-6">Past marjali tovar yo'q</div>
          ) : (
            <div className="space-y-2">
              {lowMargin.map((p) => (
                <div key={p.key} className="flex items-center justify-between bg-amber-50 border border-amber-100 rounded-xl px-3 py-2 text-xs">
                  <span className="font-semibold text-slate-800 truncate">{p.name}</span>
                  <Badge tone={p.margin < 0 ? 'red' : 'amber'}>{p.margin.toFixed(1)}%</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Card title="Tovarlar bo'yicha foyda" padded={false}>
        <div className="p-4 pt-2">
          <DataTable
            columns={[
              { key: 'name', label: 'Tovar', className: 'text-slate-800 font-semibold' },
              { key: 'qty', label: 'Soni', align: 'right', render: (r) => fmt(r.qty) },
              { key: 'revenue', label: 'Tushum', align: 'right', render: (r) => fmt(r.revenue) },
              { key: 'cost', label: 'Tannarx', align: 'right', render: (r) => fmt(r.cost) },
              { key: 'profit', label: 'Foyda', align: 'right', className: 'font-bold', render: (r) => <span className={r.profit >= 0 ? 'text-emerald-600' : 'text-rose-600'}>{fmt(r.profit)}</span> },
              { key: 'margin', label: 'Marja', align: 'right', render: (r) => `${r.margin.toFixed(1)}%` },
            ]}
            rows={stats}
            footer={['Jami', fmt(sum(stats, (r) => r.qty)), fmt(sum(stats, (r) => r.revenue)), fmt(sum(stats, (r) => r.cost)), fmt(sum(stats, (r) => r.profit)), `${(sum(stats, (r) => r.revenue) > 0 ? (sum(stats, (r) => r.profit) / sum(stats, (r) => r.revenue)) * 100 : 0).toFixed(1)}%`]}
            empty="Ushbu davrda sotilgan tovar yo'q"
          />
          <p className="text-[11px] text-slate-400 mt-2">Jadvaldagi foyda chegirmagacha hisoblangan; chegirma yuqoridagi hisobda alohida ayirilgan.</p>
        </div>
      </Card>
    </div>
  );
}
