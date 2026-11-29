import React from 'react';
import { FileSpreadsheet, Printer } from 'lucide-react';
import { Modal, Badge, DataTable } from '../components/ui';
import { fmt, money, niceDate, exportExcel, todayStr } from '../utils';

/* ---------- Excel va Chop etish tugmalari ---------- */
export function ReportActions({ fileName, sheets }) {
  return (
    <div className="flex items-center gap-2 print:hidden">
      <button
        onClick={() => exportExcel(fileName, sheets)}
        className="flex items-center gap-1.5 px-3 py-2 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 rounded-xl text-xs font-semibold transition cursor-pointer"
      >
        <FileSpreadsheet className="w-4 h-4" />
        Excel
      </button>
      <button
        onClick={() => window.print()}
        className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200 rounded-xl text-xs font-semibold transition cursor-pointer"
      >
        <Printer className="w-4 h-4" />
        Chop etish
      </button>
    </div>
  );
}

/* Faqat chop etishda ko'rinadigan sarlavha */
export function PrintHeader({ shopName, title, from, to }) {
  return (
    <div className="hidden print:block mb-4 border-b border-slate-300 pb-2">
      <div className="text-lg font-bold">{shopName}</div>
      <div className="text-sm">{title}</div>
      <div className="text-xs text-slate-500">
        {from || to ? `Davr: ${from ? niceDate(from) : '...'} — ${to ? niceDate(to) : '...'}` : 'Barcha davr'}
        {' · '}Chop etilgan: {niceDate(todayStr())}
      </div>
    </div>
  );
}

export function Row({ label, value, tone, bold }) {
  const c = tone === 'green' ? 'text-emerald-600' : tone === 'red' ? 'text-rose-600' : 'text-slate-800';
  return (
    <div className="flex justify-between items-baseline gap-3 py-1.5 border-b border-slate-50 last:border-0 text-xs">
      <span className="text-slate-500">{label}</span>
      <span className={`${bold ? 'font-extrabold text-sm' : 'font-bold'} ${c} text-right`}>{value}</span>
    </div>
  );
}

const itemColsSale = [
  { key: 'name', label: 'Tovar', className: 'text-slate-800 font-semibold' },
  { key: 'qty', label: 'Soni', align: 'right' },
  { key: 'price', label: 'Narx', align: 'right', render: (r) => fmt(r.price) },
  { key: 'sum', label: 'Summa', align: 'right', className: 'font-bold text-slate-800', render: (r) => fmt(r.qty * r.price) },
];

/* ---------- Hujjat tafsilotlari (savdo, kirim, qaytarish, to'lov, xarajat) ---------- */
export function DocModal({ kind, doc, onClose }) {
  if (!doc) return null;

  let title = doc.id;
  let body = null;

  if (kind === 'sale') {
    const items = (doc.items || []).map((i, idx) => ({ ...i, key: idx }));
    title = `Savdo ${doc.id}`;
    body = (
      <div className="space-y-4">
        <div>
          <Row label="Sana" value={niceDate(doc.date)} />
          <Row label="Mijoz" value={doc.customerName || '1 martalik mijoz'} />
        </div>
        <DataTable columns={itemColsSale} rows={items} />
        <div>
          <Row label="Tovarlar summasi" value={money(doc.subTotal ?? doc.totalAmount)} />
          {doc.discount > 0 && <Row label="Chegirma" value={`-${money(doc.discount)}`} tone="red" />}
          <Row label="Jami" value={money(doc.totalAmount)} bold />
          <Row label="Naqd" value={money(doc.cashAmount)} />
          <Row label="Plastik / o'tkazma" value={money(doc.cardAmount)} />
          {doc.debt > 0 && <Row label="Qarzga qoldi" value={money(doc.debt)} tone="red" />}
        </div>
      </div>
    );
  } else if (kind === 'invoice') {
    title = `Kirim ${doc.id}`;
    const items = (doc.items || []).map((i, idx) => ({ ...i, key: idx }));
    body = (
      <div className="space-y-4">
        <div>
          <Row label="Sana" value={niceDate(doc.date)} />
          <Row label="Ta'minotchi" value={doc.supplierName} />
        </div>
        <DataTable
          columns={[
            { key: 'productName', label: 'Tovar', className: 'text-slate-800 font-semibold' },
            { key: 'qty', label: 'Soni', align: 'right' },
            { key: 'costPrice', label: 'Kirim narxi', align: 'right', render: (r) => fmt(r.costPrice) },
            { key: 'sum', label: 'Summa', align: 'right', className: 'font-bold text-slate-800', render: (r) => fmt(r.qty * r.costPrice) },
          ]}
          rows={items}
        />
        <div>
          <Row label="Jami kirim summasi" value={money(doc.totalAmount)} bold />
          <Row label="To'langan" value={money(doc.paidAmount)} tone="green" />
          <Row label="Qarzga qolgan" value={money((doc.totalAmount || 0) - (doc.paidAmount || 0))} tone="red" />
        </div>
      </div>
    );
  } else if (kind === 'return') {
    title = `Qaytarish ${doc.id}`;
    const items = (doc.items || []).map((i, idx) => ({ ...i, key: idx }));
    body = (
      <div className="space-y-4">
        <div>
          <Row label="Sana" value={niceDate(doc.date)} />
          <Row label="Turi" value={doc.returnType === 'customer' ? 'Mijozdan qaytgan' : "Ta'minotchiga qaytarilgan"} />
          <Row label={doc.returnType === 'customer' ? 'Mijoz' : "Ta'minotchi"} value={doc.targetName} />
        </div>
        <DataTable
          columns={[
            { key: 'productName', label: 'Tovar', className: 'text-slate-800 font-semibold' },
            { key: 'qty', label: 'Soni', align: 'right' },
            { key: 'price', label: 'Narx', align: 'right', render: (r) => fmt(r.price) },
            { key: 'sum', label: 'Summa', align: 'right', className: 'font-bold text-slate-800', render: (r) => fmt(r.qty * r.price) },
          ]}
          rows={items}
        />
        <div>
          <Row label="Tovarlar summasi" value={money(doc.totalAmount)} bold />
          <Row label="Naqd pul qaytarildi" value={money(doc.refundAmount)} />
          <Row label="Balansga yozildi" value={money((doc.totalAmount || 0) - (doc.refundAmount || 0))} />
        </div>
      </div>
    );
  } else if (kind === 'payment') {
    title = `To'lov ${doc.id}`;
    const isCust = doc.targetType === 'customer';
    body = (
      <div>
        <Row label="Sana" value={niceDate(doc.date)} />
        <Row label={isCust ? 'Mijoz' : "Ta'minotchi"} value={doc.targetName} />
        <Row label="Amal" value={doc.action === 'in' ? 'Pul qabul qilindi' : 'Pul berildi'} tone={doc.action === 'in' ? 'green' : 'red'} />
        <Row label="Summa" value={money(doc.amount)} bold />
      </div>
    );
  } else if (kind === 'expense') {
    title = `Xarajat ${doc.id}`;
    body = (
      <div>
        <Row label="Sana" value={niceDate(doc.date)} />
        <Row label="Xarajat asosi" value={doc.basis} />
        <Row label="Summa" value={money(doc.amount)} tone="red" bold />
        {doc.comment && <Row label="Izoh" value={doc.comment} />}
      </div>
    );
  }

  return (
    <Modal open onClose={onClose} title={title} maxWidth="max-w-lg">
      {body}
    </Modal>
  );
}

/* ---------- Mijoz / ta'minotchi hisob-kitob varaqasi ---------- */
export function StatementModal({ kind, entity, ctx, onClose }) {
  const [open, setOpen] = React.useState(null);
  if (!entity) return null;
  const { sales, payments, returnsList, invoices, from, to } = ctx;
  const inR = (d) => (!from || d >= from) && (!to || d <= to);
  const entries = [];

  if (kind === 'customer') {
    sales.filter((s) => s.customerId === entity.id && inR(s.date)).forEach((s) =>
      entries.push({ key: `s${s.id}`, date: s.date, id: s.id, what: `Savdo: ${fmt(s.totalAmount)} (to'langan ${fmt((s.cashAmount || 0) + (s.cardAmount || 0))})`, effect: s.debt || 0, dk: 'sale', doc: s }));
    payments.filter((p) => p.targetType === 'customer' && p.targetId === entity.id && inR(p.date)).forEach((p) =>
      entries.push({ key: `p${p.id}`, date: p.date, id: p.id, what: p.action === 'in' ? "Mijoz to'lov qildi" : 'Mijozga pul berildi', effect: p.action === 'in' ? -p.amount : p.amount, dk: 'payment', doc: p }));
    returnsList.filter((r) => r.returnType === 'customer' && r.targetId === entity.id && inR(r.date)).forEach((r) =>
      entries.push({ key: `r${r.id}`, date: r.date, id: r.id, what: `Tovar qaytardi: ${fmt(r.totalAmount)}`, effect: -((r.totalAmount || 0) - (r.refundAmount || 0)), dk: 'return', doc: r }));
  } else {
    (invoices || []).filter((v) => v.supplierName === entity.name && inR(v.date)).forEach((v) =>
      entries.push({ key: `k${v.id}`, date: v.date, id: v.id, what: `Kirim: ${fmt(v.totalAmount)} (to'langan ${fmt(v.paidAmount)})`, effect: (v.totalAmount || 0) - (v.paidAmount || 0), dk: 'invoice', doc: v }));
    payments.filter((p) => p.targetType === 'supplier' && p.targetId === entity.id && inR(p.date)).forEach((p) =>
      entries.push({ key: `p${p.id}`, date: p.date, id: p.id, what: p.action === 'out' ? "Ta'minotchiga to'landi" : 'Ta\'minotchidan pul qaytdi', effect: p.action === 'out' ? -p.amount : p.amount, dk: 'payment', doc: p }));
    returnsList.filter((r) => r.returnType === 'supplier' && r.targetId === entity.id && inR(r.date)).forEach((r) =>
      entries.push({ key: `r${r.id}`, date: r.date, id: r.id, what: `Tovar qaytarildi: ${fmt(r.totalAmount)}`, effect: -((r.totalAmount || 0) - (r.refundAmount || 0)), dk: 'return', doc: r }));
  }
  entries.sort((a, b) => b.date.localeCompare(a.date));
  const total = entries.reduce((a, e) => a + e.effect, 0);

  return (
    <>
      <Modal
        open
        onClose={onClose}
        title={entity.name}
        subtitle={`${kind === 'customer' ? 'Mijoz' : "Ta'minotchi"} hisob-kitob varaqasi · ${from || to ? `${from ? niceDate(from) : '...'} — ${to ? niceDate(to) : '...'}` : 'barcha davr'}`}
        maxWidth="max-w-xl"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <div className="bg-slate-50 rounded-xl p-3">
              <div className="text-[10px] uppercase font-bold text-slate-400">Hozirgi balans</div>
              <div className={`text-base font-extrabold ${entity.balance > 0 ? 'text-rose-600' : entity.balance < 0 ? 'text-emerald-600' : 'text-slate-700'}`}>
                {fmt(Math.abs(entity.balance || 0))} UZS
              </div>
              <div className="text-[11px] text-slate-400">
                {entity.balance > 0 ? (kind === 'customer' ? 'Mijoz bizga qarz' : 'Biz ta\'minotchiga qarzmiz') : entity.balance < 0 ? 'Avans (oldindan to\'langan)' : 'Qarz yo\'q'}
              </div>
            </div>
            <div className="bg-slate-50 rounded-xl p-3">
              <div className="text-[10px] uppercase font-bold text-slate-400">Davrdagi o'zgarish</div>
              <div className={`text-base font-extrabold ${total > 0 ? 'text-rose-600' : total < 0 ? 'text-emerald-600' : 'text-slate-700'}`}>
                {total > 0 ? '+' : ''}{fmt(total)} UZS
              </div>
              <div className="text-[11px] text-slate-400">{total > 0 ? 'Qarz oshgan' : total < 0 ? 'Qarz kamaygan' : "O'zgarmagan"}</div>
            </div>
          </div>

          {entity.phone && <Row label="Telefon" value={entity.phone} />}
          {entity.address && <Row label="Manzil" value={entity.address} />}

          {entries.length === 0 ? (
            <div className="text-center text-xs text-slate-400 py-6">Tanlangan davrda harakat yo'q</div>
          ) : (
            <div className="space-y-2">
              {entries.map((e) => (
                <button
                  key={e.key}
                  onClick={() => setOpen(e)}
                  className="w-full text-left bg-slate-50 hover:bg-blue-50 border border-slate-100 rounded-xl p-3 flex items-center justify-between gap-3 transition cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <Badge tone="blue">{e.id}</Badge>
                      <span className="text-[11px] text-slate-400">{niceDate(e.date)}</span>
                    </div>
                    <div className="text-xs text-slate-700 truncate">{e.what}</div>
                  </div>
                  <div className={`text-xs font-bold shrink-0 ${e.effect > 0 ? 'text-rose-600' : e.effect < 0 ? 'text-emerald-600' : 'text-slate-400'}`}>
                    {e.effect > 0 ? '+' : ''}{fmt(e.effect)}
                  </div>
                </button>
              ))}
              <p className="text-[10px] text-slate-400">Yon tomondagi summa — qarzga ta'siri (+ qarz oshdi, − qarz kamaydi).</p>
            </div>
          )}
        </div>
      </Modal>
      {open && <DocModal kind={open.dk} doc={open.doc} onClose={() => setOpen(null)} />}
    </>
  );
}
