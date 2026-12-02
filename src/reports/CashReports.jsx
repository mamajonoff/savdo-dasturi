import React, { useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Wallet, Banknote, CreditCard, Users, Truck, TrendingDown, Receipt, Hash } from 'lucide-react';
import { StatCard, Card, DataTable, Badge, Segmented, ShareBars, DailyBars } from '../components/ui';
import { ReportActions, DocModal, Row } from './common';
import { buildCashTransactions, previousRange } from './data';
import { fmt, money, niceDate, inRange, sum, daysBetween, pct } from '../utils';

/* ======================= KASSA HISOBOTI ======================= */
export function KassaReport({ ctx, from, to }) {
  const [filter, setFilter] = useState('all');
  const [doc, setDoc] = useState(null);

  const all = useMemo(() => buildCashTransactions(ctx), [ctx]);
  const signed = (t) => (t.action === 'in' ? t.amount : -t.amount);

  const opening = (Number(ctx.settings?.openingCash) || 0) + sum(all.filter((t) => from && t.date < from), signed);
  const range = all.filter((t) => inRange(t.date, from, to));
  const totalIn = sum(range.filter((t) => t.action === 'in'), (t) => t.amount);
  const totalOut = sum(range.filter((t) => t.action === 'out'), (t) => t.amount);
  const closing = opening + totalIn - totalOut;

  const salesCash = sum(range.filter((t) => t.type === 'savdo'), (t) => t.cash);
  const salesCard = sum(range.filter((t) => t.type === 'savdo'), (t) => t.card);

  // Kategoriya bo'yicha jamlash
  const categories = (action) => {
    const m = new Map();
    range.filter((t) => t.action === action).forEach((t) => {
      const label = t.type === 'savdo' ? 'Savdo tushumi'
        : t.type === 'mijoz' ? (action === 'in' ? "Mijozlardan to'lovlar" : 'Mijozlarga berilgan pul')
        : t.type === 'taminotchi' ? (action === 'in' ? "Ta'minotchidan qaytgan pul" : "Ta'minotchilarga to'lovlar")
        : t.type === 'qaytarish' ? (action === 'in' ? "Ta'minotchidan qaytarish puli" : 'Mijozlarga qaytarilgan pul')
        : t.type === 'kirim' ? "Kirim uchun to'langan pul"
        : 'Xarajatlar';
      const r = m.get(label) || { label, value: 0, n: 0 };
      r.value += t.amount;
      r.n += 1;
      m.set(label, r);
    });
    return [...m.values()].sort((a, b) => b.value - a.value).map((r) => ({ ...r, sub: `${r.n} ta harakat` }));
  };

  // Kunlik jadval
  const daily = (() => {
    const m = new Map();
    range.forEach((t) => {
      const r = m.get(t.date) || { date: t.date, in: 0, out: 0 };
      if (t.action === 'in') r.in += t.amount; else r.out += t.amount;
      m.set(t.date, r);
    });
    let run = opening;
    return [...m.values()].sort((a, b) => a.date.localeCompare(b.date)).map((r) => {
      run += r.in - r.out;
      return { ...r, key: r.date, balance: run };
    }).reverse();
  })();

  const list = range.filter((t) => filter === 'all' || (filter === 'in' ? t.action === 'in' : filter === 'out' ? t.action === 'out' : t.type === filter));

  const sheets = [
    { name: 'Xulosa', rows: [
      { Ko_rsatkich: 'Davr boshidagi qoldiq', Summa: opening },
      { Ko_rsatkich: 'Kassaga kirim', Summa: totalIn },
      { Ko_rsatkich: 'Kassadan chiqim', Summa: -totalOut },
      { Ko_rsatkich: 'Davr oxiridagi qoldiq', Summa: closing },
    ] },
    { name: 'Harakatlar', rows: range.map((t) => ({ ID: t.id, Sana: t.date, Harakat: t.title, Turi: t.action === 'in' ? 'Kirim' : 'Chiqim', Summa: t.action === 'in' ? t.amount : -t.amount })) },
    { name: 'Kunlik', rows: daily.map((d) => ({ Sana: d.date, Kirim: d.in, Chiqim: d.out, Qoldiq: d.balance })) },
  ];

  const filters = [
    { id: 'all', label: 'Barchasi', count: range.length },
    { id: 'in', label: 'Kirim', count: range.filter((t) => t.action === 'in').length },
    { id: 'out', label: 'Chiqim', count: range.filter((t) => t.action === 'out').length },
    { id: 'savdo', label: 'Savdo' },
    { id: 'mijoz', label: 'Mijoz' },
    { id: 'taminotchi', label: "Ta'minotchi" },
    { id: 'xarajat', label: 'Xarajat' },
    { id: 'kirim', label: 'Kirim to\'lovi' },
    { id: 'qaytarish', label: 'Qaytarish' },
  ];

  return (
    <div className="space-y-4">
      <ReportActions fileName="Kassa_hisoboti" sheets={sheets} />

      <div className="bg-gradient-to-br from-slate-900 to-slate-700 text-white rounded-2xl p-5 shadow-lg">
        <div className="flex items-center justify-between text-slate-300 text-xs font-semibold uppercase tracking-wider">
          <span>Davr oxiridagi kassa qoldig'i</span>
          <Wallet className="w-5 h-5" />
        </div>
        <div className={`text-3xl font-extrabold mt-1 ${closing < 0 ? 'text-rose-300' : 'text-white'}`}>{fmt(closing)} <span className="text-base font-semibold text-slate-300">UZS</span></div>
        <div className="grid grid-cols-3 gap-2 mt-4 text-xs">
          <div className="bg-white/10 rounded-xl p-2.5">
            <div className="text-slate-300 text-[10px] uppercase font-bold">Boshlang'ich</div>
            <div className="font-bold mt-0.5">{fmt(opening)}</div>
          </div>
          <div className="bg-white/10 rounded-xl p-2.5">
            <div className="text-emerald-300 text-[10px] uppercase font-bold">Kirim</div>
            <div className="font-bold mt-0.5">+{fmt(totalIn)}</div>
          </div>
          <div className="bg-white/10 rounded-xl p-2.5">
            <div className="text-rose-300 text-[10px] uppercase font-bold">Chiqim</div>
            <div className="font-bold mt-0.5">-{fmt(totalOut)}</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <StatCard label="Savdodan naqd" value={fmt(salesCash)} suffix="UZS" icon={Banknote} tone="green" hint={`Savdo kirimining ${pct(salesCash, salesCash + salesCard)}%`} />
        <StatCard label="Savdodan plastik" value={fmt(salesCard)} suffix="UZS" icon={CreditCard} tone="blue" hint={`Savdo kirimining ${pct(salesCard, salesCash + salesCard)}%`} />
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <Card title="Kirim manbalari" right={<span className="text-xs font-bold text-emerald-600">+{fmt(totalIn)}</span>}>
          <ShareBars items={categories('in')} color="bg-emerald-500" emptyText="Kirim bo'lmagan" />
        </Card>
        <Card title="Chiqim yo'nalishlari" right={<span className="text-xs font-bold text-rose-600">-{fmt(totalOut)}</span>}>
          <ShareBars items={categories('out')} color="bg-rose-500" emptyText="Chiqim bo'lmagan" />
        </Card>
      </div>

      <Card title="Kunlik kassa harakati" padded={false}>
        <div className="p-4 pt-2">
          <DataTable
            columns={[
              { key: 'date', label: 'Sana', render: (r) => niceDate(r.date) },
              { key: 'in', label: 'Kirim', align: 'right', className: 'text-emerald-600 font-semibold', render: (r) => fmt(r.in) },
              { key: 'out', label: 'Chiqim', align: 'right', className: 'text-rose-600 font-semibold', render: (r) => fmt(r.out) },
              { key: 'balance', label: 'Qoldiq', align: 'right', className: 'font-bold text-slate-800', render: (r) => fmt(r.balance) },
            ]}
            rows={daily}
            empty="Ushbu davrda kassa harakati yo'q"
          />
        </div>
      </Card>

      <Card title="Barcha harakatlar" padded={false}>
        <div className="p-4 space-y-3">
          <Segmented options={filters} value={filter} onChange={setFilter} />
          {list.length === 0 ? (
            <div className="text-center text-xs text-slate-400 py-6">Harakat topilmadi</div>
          ) : (
            <div className="space-y-2">
              {list.map((t) => (
                <button
                  key={t.key}
                  onClick={() => setDoc(t)}
                  className="w-full text-left bg-slate-50 hover:bg-blue-50 border border-slate-100 rounded-xl p-3 flex items-center gap-3 transition cursor-pointer"
                >
                  <span className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${t.action === 'in' ? 'bg-emerald-100 text-emerald-600' : 'bg-rose-100 text-rose-600'}`}>
                    {t.action === 'in' ? <ArrowDownLeft className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-slate-800 truncate">{t.title}</div>
                    <div className="text-[11px] text-slate-400">{t.id} · {niceDate(t.date)}</div>
                  </div>
                  <div className={`text-sm font-extrabold shrink-0 ${t.action === 'in' ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {t.action === 'in' ? '+' : '-'}{fmt(t.amount)}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </Card>

      <p className="text-[11px] text-slate-400 px-1 leading-relaxed">
        Kassaga faqat haqiqiy pul harakati kiradi: savdodagi naqd va plastik to'lov, mijoz/ta'minotchi to'lovlari, xarajatlar, qaytarish va kirim uchun to'langan summa. Qarzga olingan/berilgan tovar kassaga ta'sir qilmaydi.
      </p>

      <DocModal kind={doc?.docKind} doc={doc?.doc} onClose={() => setDoc(null)} />
    </div>
  );
}

/* ======================= TO'LOVLAR HISOBOTI ======================= */
export function TolovReport({ payments, from, to }) {
  const [filter, setFilter] = useState('all');
  const [doc, setDoc] = useState(null);
  const rows = payments.filter((p) => inRange(p.date, from, to)).sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));

  const custIn = sum(rows.filter((p) => p.targetType === 'customer' && p.action === 'in'), (p) => p.amount);
  const custOut = sum(rows.filter((p) => p.targetType === 'customer' && p.action === 'out'), (p) => p.amount);
  const supOut = sum(rows.filter((p) => p.targetType === 'supplier' && p.action === 'out'), (p) => p.amount);
  const supIn = sum(rows.filter((p) => p.targetType === 'supplier' && p.action === 'in'), (p) => p.amount);

  const byPerson = (() => {
    const m = new Map();
    rows.forEach((p) => {
      const k = `${p.targetType}-${p.targetId}`;
      const r = m.get(k) || { key: k, name: p.targetName, type: p.targetType, in: 0, out: 0, n: 0 };
      if (p.action === 'in') r.in += p.amount; else r.out += p.amount;
      r.n += 1;
      m.set(k, r);
    });
    return [...m.values()].sort((a, b) => b.in + b.out - (a.in + a.out));
  })();

  const list = rows.filter((p) => filter === 'all' || p.targetType === filter);

  const sheets = [{ name: "To'lovlar", rows: rows.map((p) => ({ ID: p.id, Sana: p.date, Kim: p.targetName, Turi: p.targetType === 'customer' ? 'Mijoz' : "Ta'minotchi", Amal: p.action === 'in' ? 'Pul olindi' : 'Pul berildi', Summa: p.amount })) }];

  return (
    <div className="space-y-4">
      <ReportActions fileName="Tolovlar_hisoboti" sheets={sheets} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Mijozlardan olindi" value={fmt(custIn)} suffix="UZS" icon={ArrowDownLeft} tone="green" hint="Qarz to'lovlari" />
        <StatCard label="Mijozlarga berildi" value={fmt(custOut)} suffix="UZS" icon={ArrowUpRight} tone="red" />
        <StatCard label="Ta'minotchilarga to'landi" value={fmt(supOut)} suffix="UZS" icon={Truck} tone="amber" hint="Alohida to'lovlar" />
        <StatCard label="Ta'minotchidan olindi" value={fmt(supIn)} suffix="UZS" icon={ArrowDownLeft} tone="blue" />
      </div>

      <Card title="Sof pul oqimi">
        <Row label="Jami olingan pul" value={`+${money(custIn + supIn)}`} tone="green" />
        <Row label="Jami berilgan pul" value={`-${money(custOut + supOut)}`} tone="red" />
        <Row label="Farq" value={money(custIn + supIn - custOut - supOut)} bold />
        <p className="text-[11px] text-slate-400 mt-2">Bu yerda faqat «To'lov» bo'limidagi hujjatlar. Kirim hujjati paytida to'langan summa Kirim hisobotida.</p>
      </Card>

      <Card title="Kim bilan hisob-kitob" padded={false}>
        <div className="p-4 pt-2">
          <DataTable
            columns={[
              { key: 'name', label: 'Nomi', className: 'text-slate-800 font-semibold' },
              { key: 'type', label: 'Turi', render: (r) => <Badge tone={r.type === 'customer' ? 'blue' : 'amber'}>{r.type === 'customer' ? 'Mijoz' : "Ta'minotchi"}</Badge> },
              { key: 'n', label: 'Soni', align: 'right' },
              { key: 'in', label: 'Olindi', align: 'right', className: 'text-emerald-600 font-semibold', render: (r) => fmt(r.in) },
              { key: 'out', label: 'Berildi', align: 'right', className: 'text-rose-600 font-semibold', render: (r) => fmt(r.out) },
            ]}
            rows={byPerson}
            footer={['Jami', '', fmt(rows.length), fmt(custIn + supIn), fmt(custOut + supOut)]}
            empty="Ushbu davrda to'lov yo'q"
          />
        </div>
      </Card>

      <Card title="To'lov hujjatlari">
        <div className="space-y-3">
          <Segmented value={filter} onChange={setFilter} options={[{ id: 'all', label: 'Barchasi', count: rows.length }, { id: 'customer', label: 'Mijozlar' }, { id: 'supplier', label: "Ta'minotchilar" }]} />
          {list.length === 0 ? <div className="text-center text-xs text-slate-400 py-6">To'lov topilmadi</div> : (
            <div className="space-y-2">
              {list.map((p) => (
                <button key={p.id} onClick={() => setDoc(p)} className="w-full text-left bg-slate-50 hover:bg-blue-50 border border-slate-100 rounded-xl p-3 flex items-center gap-3 transition cursor-pointer">
                  <span className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${p.targetType === 'customer' ? 'bg-blue-100 text-blue-600' : 'bg-amber-100 text-amber-600'}`}>
                    {p.targetType === 'customer' ? <Users className="w-4 h-4" /> : <Truck className="w-4 h-4" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-slate-800 truncate">{p.targetName}</div>
                    <div className="text-[11px] text-slate-400">{p.id} · {niceDate(p.date)} · {p.action === 'in' ? 'pul olindi' : 'pul berildi'}</div>
                  </div>
                  <div className={`text-sm font-extrabold shrink-0 ${p.action === 'in' ? 'text-emerald-600' : 'text-rose-600'}`}>{p.action === 'in' ? '+' : '-'}{fmt(p.amount)}</div>
                </button>
              ))}
            </div>
          )}
        </div>
      </Card>
      <DocModal kind="payment" doc={doc} onClose={() => setDoc(null)} />
    </div>
  );
}

/* ======================= XARAJATLAR HISOBOTI ======================= */
export function XarajatReport({ expenses, from, to }) {
  const [doc, setDoc] = useState(null);
  const rows = expenses.filter((e) => inRange(e.date, from, to)).sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  const total = sum(rows, (e) => e.amount);
  const days = from && to ? daysBetween(from, to).length : new Set(rows.map((r) => r.date)).size || 1;

  const prev = previousRange(from, to);
  const prevTotal = prev ? sum(expenses.filter((e) => inRange(e.date, prev[0], prev[1])), (e) => e.amount) : null;
  const change = prevTotal ? ((total - prevTotal) / prevTotal) * 100 : null;

  const byBasis = (() => {
    const m = new Map();
    rows.forEach((e) => {
      const r = m.get(e.basis) || { label: e.basis, value: 0, n: 0 };
      r.value += e.amount;
      r.n += 1;
      m.set(e.basis, r);
    });
    return [...m.values()].sort((a, b) => b.value - a.value).map((r) => ({ ...r, sub: `${r.n} ta hujjat` }));
  })();

  const series = (() => {
    const m = new Map();
    rows.forEach((e) => m.set(e.date, (m.get(e.date) || 0) + e.amount));
    const ds = from && to && daysBetween(from, to).length <= 62 ? daysBetween(from, to) : [...m.keys()].sort();
    return ds.map((d) => ({ date: d, value: m.get(d) || 0 }));
  })();

  const sheets = [
    { name: 'Xarajatlar', rows: rows.map((e) => ({ ID: e.id, Sana: e.date, Asos: e.basis, Summa: e.amount, Izoh: e.comment || '' })) },
    { name: 'Turlar bo\'yicha', rows: byBasis.map((b) => ({ Asos: b.label, Soni: b.n, Summa: b.value })) },
  ];

  return (
    <div className="space-y-4">
      <ReportActions fileName="Xarajatlar_hisoboti" sheets={sheets} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Jami xarajat" value={fmt(total)} suffix="UZS" icon={TrendingDown} tone="red"
          hint={change === null ? undefined : `Oldingi davrga nisbatan ${change >= 0 ? '+' : ''}${change.toFixed(1)}%`} />
        <StatCard label="Hujjatlar soni" value={fmt(rows.length)} suffix="ta" icon={Receipt} tone="blue" />
        <StatCard label="O'rtacha xarajat" value={fmt(rows.length ? total / rows.length : 0)} suffix="UZS" icon={Hash} tone="amber" hint="Bitta hujjat uchun" />
        <StatCard label="Kuniga o'rtacha" value={fmt(total / Math.max(1, days))} suffix="UZS" icon={Wallet} tone="slate" hint={`${days} kun`} />
      </div>

      <Card title="Xarajat turlari bo'yicha">
        <ShareBars items={byBasis} color="bg-rose-500" emptyText="Ushbu davrda xarajat yo'q" />
      </Card>

      {series.length > 0 && rows.length > 0 && (
        <Card title="Kunlar bo'yicha xarajat"><DailyBars data={series} color="bg-rose-500" /></Card>
      )}

      <Card title={`Xarajat hujjatlari (${rows.length})`} padded={false}>
        <div className="p-4 pt-2">
          <DataTable
            onRowClick={setDoc}
            columns={[
              { key: 'id', label: 'ID', render: (r) => <Badge tone="red">{r.id}</Badge> },
              { key: 'date', label: 'Sana', render: (r) => niceDate(r.date) },
              { key: 'basis', label: 'Asos', className: 'text-slate-800 font-semibold' },
              { key: 'comment', label: 'Izoh', className: 'text-slate-500', render: (r) => r.comment || '—' },
              { key: 'amount', label: 'Summa', align: 'right', className: 'font-bold text-rose-600', render: (r) => fmt(r.amount) },
            ]}
            rows={rows}
            footer={['', '', '', 'Jami', fmt(total)]}
            empty="Xarajat topilmadi"
          />
        </div>
      </Card>
      <DocModal kind="expense" doc={doc} onClose={() => setDoc(null)} />
    </div>
  );
}
