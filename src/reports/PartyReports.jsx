import React, { useMemo, useState } from 'react';
import { Users, HandCoins, ShoppingCart, ArrowDownLeft, Truck, Layers, Coins, UserCheck, Wallet, TrendingUp } from 'lucide-react';
import { StatCard, Card, DataTable, Badge, Segmented, SearchInput, ShareBars } from '../components/ui';
import { ReportActions, StatementModal } from './common';
import { fmt, niceDate, inRange, sum, pct } from '../utils';

const SORTS = [
  { id: 'balance', label: "Qarz bo'yicha" },
  { id: 'turnover', label: "Davr aylanmasi bo'yicha" },
  { id: 'name', label: "Nomi bo'yicha" },
];

/* ======================= MIJOZLAR HISOBOTI ======================= */
export function MijozReport({ ctx, from, to }) {
  const { customers, sales, payments, returnsList } = ctx;
  const [filter, setFilter] = useState('all');
  const [sort, setSort] = useState('balance');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(null);

  const rows = useMemo(() => customers.map((c) => {
    const cs = sales.filter((s) => s.customerId === c.id && inRange(s.date, from, to));
    const paid = sum(payments.filter((p) => p.targetType === 'customer' && p.targetId === c.id && p.action === 'in' && inRange(p.date, from, to)), (p) => p.amount);
    const ret = sum(returnsList.filter((r) => r.returnType === 'customer' && r.targetId === c.id && inRange(r.date, from, to)), (r) => r.totalAmount);
    const lastSale = sales.filter((s) => s.customerId === c.id).map((s) => s.date).sort().pop();
    return { ...c, key: c.id, bought: sum(cs, (s) => s.totalAmount), count: cs.length, paid, ret, lastSale };
  }), [customers, sales, payments, returnsList, from, to]);

  const anonSales = sales.filter((s) => !s.customerId && inRange(s.date, from, to));
  const debtors = rows.filter((r) => r.balance > 0);
  const totalDebt = sum(debtors, (r) => r.balance);
  const advance = sum(rows.filter((r) => r.balance < 0), (r) => -r.balance);
  const bought = sum(rows, (r) => r.bought);

  let list = rows.filter((r) => {
    if (filter === 'debt' && !(r.balance > 0)) return false;
    if (filter === 'active' && r.count === 0) return false;
    if (filter === 'clean' && r.balance > 0) return false;
    return !q || r.name.toLowerCase().includes(q.toLowerCase()) || (r.phone || '').includes(q);
  });
  list = [...list].sort((a, b) => sort === 'name' ? a.name.localeCompare(b.name) : sort === 'turnover' ? b.bought - a.bought : b.balance - a.balance);

  const sheets = [{
    name: 'Mijozlar',
    rows: rows.map((r) => ({ Mijoz: r.name, Telefon: r.phone || '', Manzil: r.address || '', 'Joriy qarz': r.balance || 0, 'Davrdagi savdo': r.bought, 'Savdolar soni': r.count, "To'lagan": r.paid, 'Qaytargan': r.ret, 'Oxirgi xarid': r.lastSale || '' })),
  }];

  return (
    <div className="space-y-4">
      <ReportActions fileName="Mijozlar_hisoboti" sheets={sheets} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Jami mijozlar" value={fmt(customers.length)} suffix="ta" icon={Users} tone="blue" hint={`${fmt(debtors.length)} tasi qarzdor`} />
        <StatCard label="Umumiy qarz" value={fmt(totalDebt)} suffix="UZS" icon={HandCoins} tone="red" hint="Mijozlar bizga qarz" />
        <StatCard label="Davrdagi savdo" value={fmt(bought)} suffix="UZS" icon={ShoppingCart} tone="green" hint={`+ ${fmt(sum(anonSales, (s) => s.totalAmount))} (1 martalik)`} />
        <StatCard label="Davrda to'langan" value={fmt(sum(rows, (r) => r.paid))} suffix="UZS" icon={ArrowDownLeft} tone="violet" hint={advance > 0 ? `Avans: ${fmt(advance)}` : "Qarz to'lovlari"} />
      </div>

      {debtors.length > 0 && (
        <Card title="Eng katta qarzdorlar">
          <ShareBars items={[...debtors].sort((a, b) => b.balance - a.balance).slice(0, 5).map((r) => ({ label: r.name, value: r.balance, sub: r.phone || 'Telefon yo\'q' }))} color="bg-rose-500" />
        </Card>
      )}

      <Card title="Mijozlar ro'yxati" padded={false}>
        <div className="p-4 space-y-3">
          <div className="grid sm:grid-cols-3 gap-2">
            <SearchInput value={q} onChange={setQ} placeholder="Ism yoki telefon..." className="sm:col-span-2" />
            <select value={sort} onChange={(e) => setSort(e.target.value)} className="bg-white border border-slate-200 text-xs font-medium px-2 py-2 rounded-xl text-slate-600 shadow-sm cursor-pointer">
              {SORTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          </div>
          <Segmented value={filter} onChange={setFilter} options={[{ id: 'all', label: 'Hammasi', count: rows.length }, { id: 'debt', label: 'Qarzdorlar', count: debtors.length }, { id: 'active', label: 'Davrda xarid qilgan' }, { id: 'clean', label: 'Qarzsiz' }]} />
          <DataTable
            onRowClick={setOpen}
            columns={[
              { key: 'name', label: 'Mijoz', className: 'text-slate-800 font-semibold', render: (r) => (<div>{r.name}{r.phone && <div className="text-[10px] text-slate-400 font-normal">{r.phone}</div>}</div>) },
              { key: 'balance', label: 'Joriy qarz', align: 'right', render: (r) => r.balance > 0 ? <span className="font-bold text-rose-600">{fmt(r.balance)}</span> : r.balance < 0 ? <span className="font-bold text-emerald-600">avans {fmt(-r.balance)}</span> : <span className="text-slate-400">—</span> },
              { key: 'bought', label: 'Xaridi', align: 'right', render: (r) => (r.count ? <div><b>{fmt(r.bought)}</b><div className="text-[10px] text-slate-400">{r.count} ta savdo</div></div> : '—') },
              { key: 'paid', label: "To'lagan", align: 'right', render: (r) => (r.paid ? fmt(r.paid) : '—') },
              { key: 'lastSale', label: 'Oxirgi xarid', render: (r) => (r.lastSale ? niceDate(r.lastSale) : '—') },
            ]}
            rows={list}
            footer={['Jami', fmt(sum(list, (r) => Math.max(0, r.balance))), fmt(sum(list, (r) => r.bought)), fmt(sum(list, (r) => r.paid)), '']}
            empty="Mijoz topilmadi"
          />
          <p className="text-[11px] text-slate-400">Mijoz ustiga bossangiz — batafsil hisob-kitob varaqasi ochiladi.</p>
        </div>
      </Card>

      <StatementModal kind="customer" entity={open} ctx={{ ...ctx, from, to }} onClose={() => setOpen(null)} />
    </div>
  );
}

/* ======================= TA'MINOTCHILAR HISOBOTI ======================= */
export function TaminotchiReport({ ctx, from, to }) {
  const { suppliers, invoices, payments, returnsList } = ctx;
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(null);

  const rows = useMemo(() => suppliers.map((s) => {
    const inv = invoices.filter((v) => v.supplierName === s.name && inRange(v.date, from, to));
    const paidPay = sum(payments.filter((p) => p.targetType === 'supplier' && p.targetId === s.id && p.action === 'out' && inRange(p.date, from, to)), (p) => p.amount);
    const ret = sum(returnsList.filter((r) => r.returnType === 'supplier' && r.targetId === s.id && inRange(r.date, from, to)), (r) => r.totalAmount);
    return { ...s, key: s.id, count: inv.length, supplied: sum(inv, (v) => v.totalAmount), paidInInvoice: sum(inv, (v) => v.paidAmount), paidPay, ret };
  }).sort((a, b) => b.balance - a.balance), [suppliers, invoices, payments, returnsList, from, to]);

  const totalDebt = sum(rows.filter((r) => r.balance > 0), (r) => r.balance);
  const supplied = sum(rows, (r) => r.supplied);
  const paid = sum(rows, (r) => r.paidInInvoice + r.paidPay);

  const list = rows.filter((r) => {
    if (filter === 'debt' && !(r.balance > 0)) return false;
    if (filter === 'active' && r.count === 0) return false;
    return !q || r.name.toLowerCase().includes(q.toLowerCase());
  });

  const sheets = [{ name: "Ta'minotchilar", rows: rows.map((r) => ({ "Ta'minotchi": r.name, Telefon: r.phone || '', 'Joriy qarzimiz': r.balance || 0, 'Davrdagi kirim': r.supplied, 'Kirim paytida to\'langan': r.paidInInvoice, "Alohida to'lov": r.paidPay, Qaytarilgan: r.ret })) }];

  return (
    <div className="space-y-4">
      <ReportActions fileName="Taminotchilar_hisoboti" sheets={sheets} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Ta'minotchilar" value={fmt(suppliers.length)} suffix="ta" icon={Truck} tone="blue" hint={`${rows.filter((r) => r.balance > 0).length} tasiga qarzimiz bor`} />
        <StatCard label="Umumiy qarzimiz" value={fmt(totalDebt)} suffix="UZS" icon={HandCoins} tone="red" hint="Biz ta'minotchilarga qarzmiz" />
        <StatCard label="Davrdagi kirim" value={fmt(supplied)} suffix="UZS" icon={Layers} tone="violet" />
        <StatCard label="Davrda to'langan" value={fmt(paid)} suffix="UZS" icon={Coins} tone="green" hint={`${pct(paid, supplied)}% kirimdan`} />
      </div>

      <Card title="Qarzimiz bo'yicha">
        <ShareBars items={rows.filter((r) => r.balance > 0).slice(0, 6).map((r) => ({ label: r.name, value: r.balance, sub: r.phone || '' }))} color="bg-rose-500" emptyText="Ta'minotchilarga qarzimiz yo'q" />
      </Card>

      <Card title="Ta'minotchilar ro'yxati" padded={false}>
        <div className="p-4 space-y-3">
          <SearchInput value={q} onChange={setQ} placeholder="Ta'minotchi nomi..." />
          <Segmented value={filter} onChange={setFilter} options={[{ id: 'all', label: 'Hammasi', count: rows.length }, { id: 'debt', label: 'Qarzimiz bor' }, { id: 'active', label: 'Davrda kirim bo\'lgan' }]} />
          <DataTable
            onRowClick={setOpen}
            columns={[
              { key: 'name', label: "Ta'minotchi", className: 'text-slate-800 font-semibold', render: (r) => (<div>{r.name}{r.phone && <div className="text-[10px] text-slate-400 font-normal">{r.phone}</div>}</div>) },
              { key: 'balance', label: 'Qarzimiz', align: 'right', render: (r) => r.balance > 0 ? <span className="font-bold text-rose-600">{fmt(r.balance)}</span> : r.balance < 0 ? <span className="font-bold text-emerald-600">avans {fmt(-r.balance)}</span> : <span className="text-slate-400">—</span> },
              { key: 'supplied', label: 'Kirim', align: 'right', render: (r) => (r.count ? <div><b>{fmt(r.supplied)}</b><div className="text-[10px] text-slate-400">{r.count} ta hujjat</div></div> : '—') },
              { key: 'paid', label: "To'langan", align: 'right', render: (r) => (r.paidInInvoice + r.paidPay ? fmt(r.paidInInvoice + r.paidPay) : '—') },
            ]}
            rows={list}
            footer={['Jami', fmt(sum(list, (r) => Math.max(0, r.balance))), fmt(sum(list, (r) => r.supplied)), fmt(sum(list, (r) => r.paidInInvoice + r.paidPay))]}
            empty="Ta'minotchi topilmadi"
          />
          <p className="text-[11px] text-slate-400">Ta'minotchi ustiga bossangiz — batafsil hisob-kitob varaqasi ochiladi.</p>
        </div>
      </Card>
      <StatementModal kind="supplier" entity={open} ctx={{ ...ctx, from, to }} onClose={() => setOpen(null)} />
    </div>
  );
}

/* ======================= XODIMLAR HISOBOTI ======================= */
export function XodimReport({ employees, sales, expenses, from, to }) {
  const fund = sum(employees, (e) => e.salary);
  const withSalary = employees.filter((e) => e.salary > 0);
  const avg = withSalary.length ? fund / withSalary.length : 0;
  const max = [...employees].sort((a, b) => b.salary - a.salary)[0];
  const min = [...withSalary].sort((a, b) => a.salary - b.salary)[0];

  const periodSales = sum(sales.filter((s) => inRange(s.date, from, to)), (s) => s.totalAmount);
  const periodExp = sum(expenses.filter((e) => inRange(e.date, from, to)), (e) => e.amount);

  const rows = [...employees].sort((a, b) => b.salary - a.salary).map((e) => ({ ...e, key: e.id, share: pct(e.salary, fund) }));

  const sheets = [{ name: 'Xodimlar', rows: rows.map((e) => ({ Xodim: e.name, Telefon: e.phone || '', 'Oylik (UZS)': e.salary || 0, 'Yillik (UZS)': (e.salary || 0) * 12, 'Ulushi %': e.share })) }];

  return (
    <div className="space-y-4">
      <ReportActions fileName="Xodimlar_hisoboti" sheets={sheets} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Xodimlar soni" value={fmt(employees.length)} suffix="ta" icon={UserCheck} tone="blue" />
        <StatCard label="Oylik fond" value={fmt(fund)} suffix="UZS" icon={Wallet} tone="red" hint={`Yiliga ${fmt(fund * 12)}`} />
        <StatCard label="O'rtacha oylik" value={fmt(avg)} suffix="UZS" icon={TrendingUp} tone="amber" />
        <StatCard label="Eng yuqori oylik" value={fmt(max?.salary || 0)} suffix="UZS" icon={TrendingUp} tone="green" hint={max?.name} />
      </div>

      <Card title="Oylik fondning ko'rsatkichlari">
        <div className="space-y-1 text-xs">
          <div className="flex justify-between py-1.5 border-b border-slate-50"><span className="text-slate-500">Tanlangan davr savdosi</span><b>{fmt(periodSales)} UZS</b></div>
          <div className="flex justify-between py-1.5 border-b border-slate-50"><span className="text-slate-500">Davrdagi xarajatlar</span><b>{fmt(periodExp)} UZS</b></div>
          <div className="flex justify-between py-1.5 border-b border-slate-50"><span className="text-slate-500">Oylik fond / davr savdosi</span><b className="text-rose-600">{periodSales > 0 ? `${pct(fund, periodSales)}%` : '—'}</b></div>
          {min && <div className="flex justify-between py-1.5"><span className="text-slate-500">Eng past oylik</span><b>{fmt(min.salary)} UZS ({min.name})</b></div>}
        </div>
        <p className="text-[11px] text-slate-400 mt-2">Oylik fond savdo hajmining qancha qismini egallashini ko'rsatadi (davr bir oydan ko'p bo'lsa, ko'rsatkich yuqori chiqadi).</p>
      </Card>

      <Card title="Oylik ulushi">
        <ShareBars items={rows.filter((e) => e.salary > 0).map((e) => ({ label: e.name, value: e.salary, sub: e.phone || '' }))} color="bg-fuchsia-500" emptyText="Oylik belgilanmagan" />
      </Card>

      <Card title="Xodimlar ro'yxati" padded={false}>
        <div className="p-4 pt-2">
          <DataTable
            columns={[
              { key: 'name', label: 'Xodim', className: 'text-slate-800 font-semibold' },
              { key: 'phone', label: 'Telefon', render: (r) => r.phone || '—' },
              { key: 'salary', label: 'Oylik', align: 'right', className: 'font-bold', render: (r) => fmt(r.salary) },
              { key: 'year', label: 'Yillik', align: 'right', render: (r) => fmt((r.salary || 0) * 12) },
              { key: 'share', label: 'Ulushi', align: 'right', render: (r) => <Badge tone="violet">{r.share}%</Badge> },
            ]}
            rows={rows}
            footer={['Jami', '', fmt(fund), fmt(fund * 12), '100%']}
            empty="Xodimlar qo'shilmagan"
          />
        </div>
      </Card>
    </div>
  );
}
