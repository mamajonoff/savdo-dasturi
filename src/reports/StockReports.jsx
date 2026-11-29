import React, { useMemo, useState } from 'react';
import { PackagePlus, Truck, HandCoins, Boxes, RotateCcw, Users, AlertTriangle, PackageX, Coins, TrendingUp, Layers } from 'lucide-react';
import { StatCard, Card, DataTable, Badge, Segmented, ShareBars, SearchInput } from '../components/ui';
import { ReportActions, DocModal } from './common';
import { fmt, niceDate, inRange, sum, pct } from '../utils';

/* ======================= KIRIM HISOBOTI ======================= */
export function KirimReport({ invoices, from, to }) {
  const [doc, setDoc] = useState(null);
  const rows = invoices.filter((v) => inRange(v.date, from, to)).sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));

  const total = sum(rows, (v) => v.totalAmount);
  const paid = sum(rows, (v) => v.paidAmount);
  const debt = total - paid;
  const qty = sum(rows, (v) => sum(v.items || [], (i) => i.qty));

  const bySupplier = (() => {
    const m = new Map();
    rows.forEach((v) => {
      const r = m.get(v.supplierName) || { label: v.supplierName, value: 0, n: 0 };
      r.value += v.totalAmount || 0;
      r.n += 1;
      m.set(v.supplierName, r);
    });
    return [...m.values()].sort((a, b) => b.value - a.value).map((r) => ({ ...r, sub: `${r.n} ta kirim` }));
  })();

  const byProduct = (() => {
    const m = new Map();
    rows.forEach((v) => (v.items || []).forEach((i) => {
      const r = m.get(i.productName) || { key: i.productName, name: i.productName, qty: 0, sum: 0, last: 0 };
      r.qty += Number(i.qty) || 0;
      r.sum += (Number(i.qty) || 0) * (Number(i.costPrice) || 0);
      r.last = Number(i.costPrice) || r.last;
      m.set(i.productName, r);
    }));
    return [...m.values()].map((r) => ({ ...r, avg: r.qty ? r.sum / r.qty : 0 })).sort((a, b) => b.sum - a.sum);
  })();

  const sheets = [
    { name: 'Kirimlar', rows: rows.map((v) => ({ ID: v.id, Sana: v.date, Taminotchi: v.supplierName, Summa: v.totalAmount, Tolangan: v.paidAmount, Qarz: v.totalAmount - v.paidAmount })) },
    { name: 'Tovarlar', rows: byProduct.map((p) => ({ Tovar: p.name, Soni: p.qty, Summa: p.sum, 'O\'rtacha narx': Math.round(p.avg) })) },
  ];

  return (
    <div className="space-y-4">
      <ReportActions fileName="Kirim_hisoboti" sheets={sheets} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Kirimlar soni" value={fmt(rows.length)} suffix="ta" icon={PackagePlus} tone="violet" hint={`${fmt(qty)} dona tovar keldi`} />
        <StatCard label="Jami kirim summasi" value={fmt(total)} suffix="UZS" icon={Layers} tone="blue" />
        <StatCard label="To'langan" value={fmt(paid)} suffix="UZS" icon={Coins} tone="green" hint={`${pct(paid, total)}%`} />
        <StatCard label="Qarzga olindi" value={fmt(debt)} suffix="UZS" icon={HandCoins} tone="red" hint={`${pct(debt, total)}%`} />
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <Card title="Ta'minotchilar kesimida"><ShareBars items={bySupplier} color="bg-violet-500" emptyText="Kirim yo'q" /></Card>
        <Card title="Eng ko'p kirim qilingan tovarlar">
          <ShareBars items={byProduct.slice(0, 6).map((p) => ({ label: p.name, value: p.sum, sub: `${fmt(p.qty)} dona · o'rtacha ${fmt(p.avg)}` }))} color="bg-violet-500" emptyText="Kirim yo'q" />
        </Card>
      </div>

      <Card title={`Kirim hujjatlari (${rows.length})`} padded={false}>
        <div className="p-4 pt-2">
          <DataTable
            onRowClick={setDoc}
            columns={[
              { key: 'id', label: 'ID', render: (r) => <Badge tone="violet">{r.id}</Badge> },
              { key: 'date', label: 'Sana', render: (r) => niceDate(r.date) },
              { key: 'supplierName', label: "Ta'minotchi", className: 'text-slate-800 font-semibold' },
              { key: 'total', label: 'Summa', align: 'right', className: 'font-bold', render: (r) => fmt(r.totalAmount) },
              { key: 'paid', label: "To'langan", align: 'right', className: 'text-emerald-600', render: (r) => fmt(r.paidAmount) },
              { key: 'debt', label: 'Qarz', align: 'right', className: 'text-rose-600 font-semibold', render: (r) => (r.totalAmount - r.paidAmount > 0 ? fmt(r.totalAmount - r.paidAmount) : '—') },
            ]}
            rows={rows}
            footer={['', '', 'Jami', fmt(total), fmt(paid), fmt(debt)]}
            empty="Kirim hujjatlari topilmadi"
          />
        </div>
      </Card>

      <Card title="Tovarlar bo'yicha kirim" padded={false}>
        <div className="p-4 pt-2">
          <DataTable
            columns={[
              { key: 'name', label: 'Tovar', className: 'text-slate-800 font-semibold' },
              { key: 'qty', label: 'Soni', align: 'right', render: (r) => fmt(r.qty) },
              { key: 'avg', label: "O'rtacha narx", align: 'right', render: (r) => fmt(r.avg) },
              { key: 'sum', label: 'Summa', align: 'right', className: 'font-bold', render: (r) => fmt(r.sum) },
            ]}
            rows={byProduct}
            empty="Kirim qilingan tovar yo'q"
          />
        </div>
      </Card>
      <DocModal kind="invoice" doc={doc} onClose={() => setDoc(null)} />
    </div>
  );
}

/* ======================= QAYTARISH HISOBOTI ======================= */
export function QaytarishReport({ returnsList, from, to }) {
  const [doc, setDoc] = useState(null);
  const [filter, setFilter] = useState('all');
  const rows = returnsList.filter((r) => inRange(r.date, from, to)).sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  const cust = rows.filter((r) => r.returnType === 'customer');
  const sup = rows.filter((r) => r.returnType !== 'customer');
  const qtyOf = (list) => sum(list, (r) => sum(r.items || [], (i) => i.qty));

  const byProduct = (() => {
    const m = new Map();
    rows.forEach((r) => (r.items || []).forEach((i) => {
      const r2 = m.get(i.productName) || { key: i.productName, name: i.productName, qty: 0, sum: 0, fromCust: 0, toSup: 0 };
      const q = Number(i.qty) || 0;
      r2.qty += q;
      r2.sum += q * (Number(i.price) || 0);
      if (r.returnType === 'customer') r2.fromCust += q; else r2.toSup += q;
      m.set(i.productName, r2);
    }));
    return [...m.values()].sort((a, b) => b.qty - a.qty);
  })();

  const list = rows.filter((r) => filter === 'all' || (filter === 'customer' ? r.returnType === 'customer' : r.returnType !== 'customer'));

  const sheets = [
    { name: 'Qaytarishlar', rows: rows.map((r) => ({ ID: r.id, Sana: r.date, Turi: r.returnType === 'customer' ? 'Mijozdan' : "Ta'minotchiga", Kim: r.targetName, 'Tovar soni': sum(r.items || [], (i) => i.qty), Summa: r.totalAmount, 'Qaytarilgan pul': r.refundAmount })) },
    { name: 'Tovarlar', rows: byProduct.map((p) => ({ Tovar: p.name, 'Mijozdan': p.fromCust, "Ta'minotchiga": p.toSup, Summa: p.sum })) },
  ];

  return (
    <div className="space-y-4">
      <ReportActions fileName="Qaytarish_hisoboti" sheets={sheets} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Mijozlardan qaytgan" value={fmt(sum(cust, (r) => r.totalAmount))} suffix="UZS" icon={Users} tone="amber" hint={`${cust.length} ta hujjat · ${fmt(qtyOf(cust))} dona`} />
        <StatCard label="Ta'minotchiga qaytarilgan" value={fmt(sum(sup, (r) => r.totalAmount))} suffix="UZS" icon={Truck} tone="blue" hint={`${sup.length} ta hujjat · ${fmt(qtyOf(sup))} dona`} />
        <StatCard label="Naqd pul qaytarildi" value={fmt(sum(cust, (r) => r.refundAmount))} suffix="UZS" icon={Coins} tone="red" hint="Mijozlarga berilgan" />
        <StatCard label="Balansga yozilgan" value={fmt(sum(rows, (r) => (r.totalAmount || 0) - (r.refundAmount || 0)))} suffix="UZS" icon={RotateCcw} tone="slate" hint="Qarzdan ayirilgan" />
      </div>

      <Card title="Eng ko'p qaytarilgan tovarlar" padded={false}>
        <div className="p-4 pt-2">
          <DataTable
            columns={[
              { key: 'name', label: 'Tovar', className: 'text-slate-800 font-semibold' },
              { key: 'fromCust', label: 'Mijozdan', align: 'right', render: (r) => fmt(r.fromCust) },
              { key: 'toSup', label: "Ta'minotchiga", align: 'right', render: (r) => fmt(r.toSup) },
              { key: 'sum', label: 'Summa', align: 'right', className: 'font-bold', render: (r) => fmt(r.sum) },
            ]}
            rows={byProduct}
            empty="Qaytarilgan tovar yo'q"
          />
        </div>
      </Card>

      <Card title="Qaytarish hujjatlari">
        <div className="space-y-3">
          <Segmented value={filter} onChange={setFilter} options={[{ id: 'all', label: 'Barchasi', count: rows.length }, { id: 'customer', label: 'Mijozdan', count: cust.length }, { id: 'supplier', label: "Ta'minotchiga", count: sup.length }]} />
          {list.length === 0 ? <div className="text-center text-xs text-slate-400 py-6">Hujjat topilmadi</div> : (
            <div className="space-y-2">
              {list.map((r) => (
                <button key={r.id} onClick={() => setDoc(r)} className="w-full text-left bg-slate-50 hover:bg-blue-50 border border-slate-100 rounded-xl p-3 flex items-center justify-between gap-3 transition cursor-pointer">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <Badge tone="amber">{r.id}</Badge>
                      <Badge tone={r.returnType === 'customer' ? 'blue' : 'violet'}>{r.returnType === 'customer' ? 'Mijozdan' : "Ta'minotchiga"}</Badge>
                      <span className="text-[11px] text-slate-400">{niceDate(r.date)}</span>
                    </div>
                    <div className="text-xs font-bold text-slate-800 truncate">{r.targetName}</div>
                    <div className="text-[11px] text-slate-400">{sum(r.items || [], (i) => i.qty)} dona · pul qaytarildi: {fmt(r.refundAmount)}</div>
                  </div>
                  <div className="text-sm font-extrabold text-slate-800 shrink-0">{fmt(r.totalAmount)}</div>
                </button>
              ))}
            </div>
          )}
        </div>
      </Card>
      <DocModal kind="return" doc={doc} onClose={() => setDoc(null)} />
    </div>
  );
}

/* ======================= OMBOR HISOBOTI ======================= */
export function OmborReport({ products, settings }) {
  const limit = Number(settings?.lowStockLimit) || 10;
  const [filter, setFilter] = useState('all');
  const [sort, setSort] = useState('value');
  const [q, setQ] = useState('');

  const enriched = products.map((p) => ({
    ...p,
    key: p.id,
    costValue: (p.stock || 0) * (p.costPrice || 0),
    saleValue: (p.stock || 0) * (p.salePrice || 0),
  }));
  enriched.forEach((p) => { p.profit = p.saleValue - p.costValue; });

  const totalStock = sum(products, (p) => p.stock);
  const costValue = sum(enriched, (p) => p.costValue);
  const saleValue = sum(enriched, (p) => p.saleValue);
  const empty = enriched.filter((p) => p.stock <= 0);
  const low = enriched.filter((p) => p.stock > 0 && p.stock <= limit);

  let list = enriched.filter((p) => {
    if (filter === 'low' && !(p.stock > 0 && p.stock <= limit)) return false;
    if (filter === 'empty' && p.stock > 0) return false;
    if (filter === 'ok' && p.stock <= limit) return false;
    return !q || p.name.toLowerCase().includes(q.toLowerCase()) || (p.barcode || '').includes(q);
  });
  list = [...list].sort((a, b) =>
    sort === 'name' ? a.name.localeCompare(b.name)
    : sort === 'stock' ? a.stock - b.stock
    : b.costValue - a.costValue);

  const sheets = [{
    name: 'Ombor',
    rows: enriched.map((p) => ({ Tovar: p.name, Shtrixkod: p.barcode || '', Qoldiq: p.stock, 'Kirim narxi': p.costPrice || 0, 'Sotuv narxi': p.salePrice || 0, 'Tannarx qiymati': p.costValue, 'Sotuv qiymati': p.saleValue, 'Kutilayotgan foyda': p.profit })),
  }];

  return (
    <div className="space-y-4">
      <ReportActions fileName="Ombor_hisoboti" sheets={sheets} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Tovar turlari" value={fmt(products.length)} suffix="xil" icon={Boxes} tone="blue" hint={`Jami ${fmt(totalStock)} dona`} />
        <StatCard label="Tannarx bo'yicha qiymat" value={fmt(costValue)} suffix="UZS" icon={Coins} tone="slate" hint="Omborga sarflangan pul" />
        <StatCard label="Sotuv bo'yicha qiymat" value={fmt(saleValue)} suffix="UZS" icon={TrendingUp} tone="green" hint={`Kutilayotgan foyda: ${fmt(saleValue - costValue)}`} />
        <StatCard label="Diqqat talab" value={`${low.length + empty.length}`} suffix="ta" icon={AlertTriangle} tone="red" hint={`${empty.length} ta tugagan · ${low.length} ta kam`} />
      </div>

      {(low.length > 0 || empty.length > 0) && (
        <Card title={`Buyurtma qilish kerak (${limit} donadan kam)`}>
          <div className="flex flex-wrap gap-2">
            {[...empty, ...low].map((p) => (
              <span key={p.id} className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-lg border ${p.stock <= 0 ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
                {p.stock <= 0 && <PackageX className="w-3 h-3" />}
                {p.name}: {p.stock} dona
              </span>
            ))}
          </div>
        </Card>
      )}

      <Card title="Ombor qoldig'i" padded={false}>
        <div className="p-4 space-y-3">
          <div className="grid sm:grid-cols-3 gap-2">
            <SearchInput value={q} onChange={setQ} placeholder="Tovar yoki shtrix-kod..." className="sm:col-span-2" />
            <select value={sort} onChange={(e) => setSort(e.target.value)} className="bg-white border border-slate-200 text-xs font-medium px-2 py-2 rounded-xl text-slate-600 shadow-sm cursor-pointer">
              <option value="value">Qiymat bo'yicha</option>
              <option value="stock">Qoldiq (kamidan)</option>
              <option value="name">Nomi bo'yicha</option>
            </select>
          </div>
          <Segmented value={filter} onChange={setFilter} options={[{ id: 'all', label: 'Hammasi', count: enriched.length }, { id: 'ok', label: 'Yetarli' }, { id: 'low', label: 'Kam qolgan', count: low.length }, { id: 'empty', label: 'Tugagan', count: empty.length }]} />
          <DataTable
            columns={[
              { key: 'name', label: 'Tovar', className: 'text-slate-800 font-semibold', render: (r) => (<div>{r.name}{r.barcode && <div className="text-[10px] text-slate-400 font-normal">{r.barcode}</div>}</div>) },
              { key: 'stock', label: 'Qoldiq', align: 'right', render: (r) => <span className={`font-bold ${r.stock <= 0 ? 'text-rose-600' : r.stock <= limit ? 'text-amber-600' : 'text-slate-800'}`}>{fmt(r.stock)}</span> },
              { key: 'costPrice', label: 'Kirim narxi', align: 'right', render: (r) => fmt(r.costPrice) },
              { key: 'salePrice', label: 'Sotuv narxi', align: 'right', render: (r) => fmt(r.salePrice) },
              { key: 'costValue', label: 'Qiymati', align: 'right', className: 'font-bold', render: (r) => fmt(r.costValue) },
            ]}
            rows={list}
            footer={['Jami', fmt(sum(list, (r) => r.stock)), '', '', fmt(sum(list, (r) => r.costValue))]}
            empty="Tovar topilmadi"
          />
        </div>
      </Card>
    </div>
  );
}
