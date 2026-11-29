import { saleCost, inRange } from '../utils';

/* Kassa harakat turlari */
export const CASH_TYPES = {
  savdo: { label: 'Savdo tushumi', action: 'in' },
  mijoz: { label: "Mijoz bilan hisob-kitob", action: 'both' },
  taminotchi: { label: "Ta'minotchi bilan hisob-kitob", action: 'both' },
  qaytarish: { label: 'Tovar qaytarish', action: 'both' },
  kirim: { label: "Kirim uchun to'lov", action: 'out' },
  xarajat: { label: 'Xarajat', action: 'out' },
};

/**
 * Kassadagi barcha pul harakatlari.
 * Kassaga faqat haqiqatda kelgan/ketgan pul kiradi (qarzga olingan tovar kassaga tegmaydi).
 */
export function buildCashTransactions({ sales, payments, expenses, returnsList, invoices }) {
  const tx = [];

  sales.forEach((s) => {
    const cash = Number(s.cashAmount) || 0;
    const card = Number(s.cardAmount) || 0;
    if (cash + card <= 0) return;
    tx.push({
      key: `sale-${s.id}`, id: s.id, date: s.date, type: 'savdo', action: 'in', amount: cash + card, cash, card,
      title: s.customerName ? `Savdo — ${s.customerName}` : 'Savdo — 1 martalik mijoz',
      docKind: 'sale', doc: s,
    });
  });

  payments.forEach((p) => {
    const isCust = p.targetType === 'customer';
    const isIn = p.action === 'in';
    tx.push({
      key: `pay-${p.id}`, id: p.id, date: p.date, type: isCust ? 'mijoz' : 'taminotchi',
      action: isIn ? 'in' : 'out', amount: Number(p.amount) || 0,
      title: isCust
        ? (isIn ? `Mijozdan to'lov — ${p.targetName}` : `Mijozga pul berildi — ${p.targetName}`)
        : (isIn ? `Ta'minotchidan pul qaytdi — ${p.targetName}` : `Ta'minotchiga to'lov — ${p.targetName}`),
      docKind: 'payment', doc: p,
    });
  });

  expenses.forEach((e) => {
    tx.push({
      key: `exp-${e.id}`, id: e.id, date: e.date, type: 'xarajat', action: 'out', amount: Number(e.amount) || 0,
      title: `Xarajat — ${e.basis}`, docKind: 'expense', doc: e,
    });
  });

  returnsList.forEach((r) => {
    const refund = Number(r.refundAmount) || 0;
    if (refund <= 0) return;
    const fromCustomer = r.returnType === 'customer';
    tx.push({
      key: `ret-${r.id}`, id: r.id, date: r.date, type: 'qaytarish', action: fromCustomer ? 'out' : 'in', amount: refund,
      title: fromCustomer ? `Mijozga qaytarilgan pul — ${r.targetName}` : `Ta'minotchidan qaytgan pul — ${r.targetName}`,
      docKind: 'return', doc: r,
    });
  });

  (invoices || []).forEach((inv) => {
    const paid = Number(inv.paidAmount) || 0;
    if (paid <= 0) return;
    tx.push({
      key: `inv-${inv.id}`, id: inv.id, date: inv.date, type: 'kirim', action: 'out', amount: paid,
      title: `Kirim uchun to'lov — ${inv.supplierName}`, docKind: 'invoice', doc: inv,
    });
  });

  return tx.sort((a, b) => (a.date === b.date ? String(b.id).localeCompare(String(a.id)) : b.date.localeCompare(a.date)));
}

/** Qaytarilgan tovarlarning tannarxi (ombordagi joriy tannarx bo'yicha) */
export function returnCost(ret, products) {
  return (ret.items || []).reduce((a, i) => {
    const p = products.find((x) => x.id === i.productId);
    return a + (Number(i.qty) || 0) * (Number(p?.costPrice) || 0);
  }, 0);
}

/** Davr bo'yicha savdodan mahsulot kesimidagi statistika */
export function productStats(sales) {
  const map = new Map();
  sales.forEach((s) => {
    (s.items || []).forEach((i) => {
      const key = i.productId ?? i.name;
      const row = map.get(key) || { key, name: i.name, qty: 0, revenue: 0, cost: 0 };
      const qty = Number(i.qty) || 0;
      row.qty += qty;
      row.revenue += qty * (Number(i.price) || 0);
      row.cost += qty * (Number(i.costPrice) || 0);
      map.set(key, row);
    });
  });
  return [...map.values()]
    .map((r) => ({ ...r, profit: r.revenue - r.cost, margin: r.revenue > 0 ? ((r.revenue - r.cost) / r.revenue) * 100 : 0 }))
    .sort((a, b) => b.revenue - a.revenue);
}

/** Oldingi teng davr (taqqoslash uchun) */
export function previousRange(from, to) {
  if (!from || !to) return null;
  const f = new Date(`${from}T00:00:00`);
  const t = new Date(`${to}T00:00:00`);
  const days = Math.round((t - f) / 86400000) + 1;
  const pt = new Date(f);
  pt.setDate(pt.getDate() - 1);
  const pf = new Date(pt);
  pf.setDate(pf.getDate() - (days - 1));
  const s = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return [s(pf), s(pt)];
}

export const salesInRange = (sales, from, to) => sales.filter((s) => inRange(s.date, from, to));

export { saleCost };
