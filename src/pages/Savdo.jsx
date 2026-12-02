import React, { useState, useEffect, useRef } from 'react';
import {
  ShoppingCart, Plus, Search, Trash2, Edit3, X, Check, ArrowLeft, PlusCircle, ShoppingBag,
  Zap, Banknote, CreditCard, HandCoins, Printer, Minus, User, UserPlus, Receipt, TrendingUp,
  Package, AlertCircle, ScanLine, ChevronRight, Percent
} from 'lucide-react';
import { PageHeader, PrimaryButton, StatCard, Badge, Modal, EmptyState, PERIODS } from '../components/ui';
import { usePasswordGate } from '../components/PasswordGate';
import { fmt, money, niceDate, todayStr, addDays, nextDocId, inRange, sum, saleQty, saleProfit, groupBy } from '../utils';

/* ---------- Chek chop etish ---------- */
function printReceipt(sale, shopName) {
  const w = window.open('', '_blank', 'width=380,height=640');
  if (!w) {
    alert("Brauzer oynani blokladi. Popup'larga ruxsat bering.");
    return;
  }
  const rows = (sale.items || [])
    .map((i) => `<tr><td>${i.name}<br><small>${i.qty} × ${fmt(i.price)}</small></td><td style="text-align:right">${fmt(i.qty * i.price)}</td></tr>`)
    .join('');
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Chek ${sale.id}</title>
  <style>body{font-family:monospace;font-size:12px;padding:12px;max-width:320px;margin:auto}h2{text-align:center;margin:0 0 4px}
  table{width:100%;border-collapse:collapse}td{padding:4px 0;border-bottom:1px dashed #bbb;vertical-align:top}small{color:#555}
  .r{display:flex;justify-content:space-between;margin:3px 0}.b{font-weight:bold;font-size:14px;border-top:2px solid #000;padding-top:6px;margin-top:6px}
  .c{text-align:center;color:#555;margin-top:10px}</style></head><body>
  <h2>${shopName || "Do'kon"}</h2><div class="c">Chek № ${sale.id}<br>${niceDate(sale.date)}</div><br>
  <table>${rows}</table><br>
  <div class="r"><span>Tovarlar</span><span>${fmt(sale.subTotal ?? sale.totalAmount)}</span></div>
  ${sale.discount > 0 ? `<div class="r"><span>Chegirma</span><span>-${fmt(sale.discount)}</span></div>` : ''}
  <div class="r b"><span>JAMI</span><span>${fmt(sale.totalAmount)} UZS</span></div>
  <div class="r"><span>Naqd</span><span>${fmt(sale.cashAmount)}</span></div>
  <div class="r"><span>Plastik</span><span>${fmt(sale.cardAmount)}</span></div>
  ${sale.debt > 0 ? `<div class="r"><span>Qarz (${sale.customerName || ''})</span><span>${fmt(sale.debt)}</span></div>` : ''}
  <div class="c">Xaridingiz uchun rahmat!</div>
  <script>window.onload=function(){window.print()}</script></body></html>`);
  w.document.close();
}

const PERIOD_CHIPS = PERIODS.filter((p) => ['all', 'today', 'yesterday', 'week', 'month'].includes(p.id));

export default function Savdo({ sales, setSales, products, setProducts, customers, setCustomers, settings }) {
  const { gate, modal: gateModal } = usePasswordGate(settings);

  /* ----- ro'yxat filtrlari ----- */
  const [searchQuery, setSearchQuery] = useState('');
  const [searchType, setSearchType] = useState('product');
  const [period, setPeriod] = useState('all');
  const [filterDate, setFilterDate] = useState('');
  const [viewSale, setViewSale] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);

  /* ----- yangi sotuv oynasi ----- */
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSale, setEditingSale] = useState(null);
  const [mobileView, setMobileView] = useState('catalog'); // 'catalog' | 'cart'
  const [productSearch, setProductSearch] = useState('');
  const [cart, setCart] = useState([]);
  const [customerId, setCustomerId] = useState(null);
  const [customerFallback, setCustomerFallback] = useState(null); // o'chirib yuborilgan mijoz uchun
  const [customerSearchQuery, setCustomerSearchQuery] = useState('');
  const [isCustDropdownOpen, setIsCustDropdownOpen] = useState(false);
  const [showNewCustForm, setShowNewCustForm] = useState(false);
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const [discount, setDiscount] = useState('');
  const [cashAmount, setCashAmount] = useState('');
  const [cardAmount, setCardAmount] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);
  const searchRef = useRef(null);

  const showToast = (msg, tone = 'error') => {
    setToast({ msg, tone });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2600);
  };
  useEffect(() => () => clearTimeout(toastTimer.current), []);

  useEffect(() => {
    const handler = (e) => {
      if (!e.target.closest('.customer-dropdown-container')) setIsCustDropdownOpen(false);
    };
    document.addEventListener('click', handler);
    return () => document.removeEventListener('click', handler);
  }, []);

  /* ----- yordamchilar ----- */
  // Tahrirlashda eski savdodagi tovarlar omborga qaytgan hisoblanadi
  const oldQty = (productId) => (editingSale?.items || []).filter((i) => i.productId === productId).reduce((a, i) => a + i.qty, 0);
  const available = (prod) => prod.stock + oldQty(prod.id);

  const targetCustomer = customerId != null ? (customers.find((c) => c.id === customerId) || customerFallback) : null;

  const resetForm = () => {
    setCart([]);
    setCustomerId(null);
    setCustomerFallback(null);
    setCustomerSearchQuery('');
    setShowNewCustForm(false);
    setDiscount('');
    setCashAmount('');
    setCardAmount('');
    setDueDate('');
    setProductSearch('');
    setMobileView('catalog');
  };

  const handleOpenModal = (sale = null) => {
    const open = () => {
      resetForm();
      if (sale) {
        setEditingSale(sale);
        setCart((sale.items || []).map((i) => ({ ...i })));
        setCustomerId(sale.customerId ?? null);
        setCustomerFallback(sale.customerId ? { id: sale.customerId, name: sale.customerName, balance: 0 } : null);
        setDiscount(sale.discount || '');
        setCashAmount(sale.cashAmount || '');
        setCardAmount(sale.cardAmount || '');
      } else {
        setEditingSale(null);
      }
      setViewSale(null);
      setIsModalOpen(true);
    };
    if (sale) gate(open);
    else open();
  };

  const closeModal = () => {
    if (cart.length > 0 && !editingSale && !window.confirm("Savatdagi tovarlar saqlanmaydi. Chiqasizmi?")) return;
    setIsModalOpen(false);
  };

  const setQty = (prod, q) => {
    const max = available(prod);
    let qty = Math.floor(Number(q) || 0);
    if (qty > max) {
      showToast(`Omborda faqat ${max} dona mavjud`);
      qty = max;
    }
    setCart((prev) => {
      const exists = prev.find((i) => i.productId === prod.id);
      if (qty <= 0) return prev.filter((i) => i.productId !== prod.id);
      if (exists) return prev.map((i) => (i.productId === prod.id ? { ...i, qty } : i));
      return [...prev, { productId: prod.id, name: prod.name, qty, price: prod.salePrice || 0, costPrice: prod.costPrice || 0 }];
    });
  };

  const addOne = (prod) => {
    const cur = cart.find((i) => i.productId === prod.id)?.qty || 0;
    if (available(prod) <= 0) return showToast("Tovar omborda qolmagan");
    setQty(prod, cur + 1);
  };

  const setPrice = (productId, v) =>
    setCart((prev) => prev.map((i) => (i.productId === productId ? { ...i, price: Number(v) || 0 } : i)));
  const removeItem = (productId) => setCart((prev) => prev.filter((i) => i.productId !== productId));

  const subTotal = cart.reduce((s, i) => s + i.qty * i.price, 0);
  const discountNum = Math.min(Math.max(Number(discount) || 0, 0), subTotal);
  const finalTotal = Math.max(0, subTotal - discountNum);
  const totalItemsCount = cart.reduce((s, i) => s + i.qty, 0);
  const cashNum = Number(cashAmount) || 0;
  const cardNum = Number(cardAmount) || 0;
  const paidSum = cashNum + cardNum;
  const debtAmount = Math.max(0, finalTotal - paidSum);
  const changeAmount = Math.max(0, paidSum - finalTotal);
  const cartProfit = cart.reduce((s, i) => s + i.qty * (i.price - (i.costPrice || 0)), 0) - discountNum;

  const handleBarcodeEnter = (e) => {
    if (e.key !== 'Enter') return;
    const q = productSearch.trim();
    if (!q) return;
    const exact = products.find((p) => p.barcode && p.barcode === q);
    const matches = exact ? [exact] : products.filter((p) => p.name.toLowerCase().includes(q.toLowerCase()));
    if (matches.length === 1) {
      addOne(matches[0]);
      setProductSearch('');
    }
  };

  const handleCreateCustomer = (e) => {
    e.preventDefault();
    if (!newCustName.trim()) return;
    const newCust = { id: Date.now(), name: newCustName.trim(), phone: newCustPhone, address: '', balance: 0, hasOperations: false };
    setCustomers([...customers, newCust]);
    setCustomerId(newCust.id);
    setNewCustName('');
    setNewCustPhone('');
    setShowNewCustForm(false);
  };

  /* ----- saqlash ----- */
  const handleSaveSale = () => {
    if (cart.length === 0) return showToast("Savat bo'sh!");
    if (!targetCustomer && debtAmount > 0) return showToast("Bir martalik mijoz uchun to'liq summa kiritilishi shart!");

    // Ortiqcha berilgan pul qaytim sifatida qaytariladi — kassaga faqat haqiqiy summa tushadi
    let cashFinal = cashNum;
    let cardFinal = cardNum;
    let over = changeAmount;
    const fromCash = Math.min(cashFinal, over);
    cashFinal -= fromCash;
    over -= fromCash;
    cardFinal = Math.max(0, cardFinal - over);

    const newSale = {
      id: editingSale ? editingSale.id : nextDocId('S', sales),
      date: editingSale ? editingSale.date : todayStr(),
      customerId: targetCustomer ? targetCustomer.id : null,
      customerName: targetCustomer ? targetCustomer.name : null,
      items: cart.map((i) => ({ productId: i.productId, name: i.name, qty: i.qty, price: i.price, costPrice: i.costPrice || 0 })),
      subTotal,
      discount: discountNum,
      totalAmount: finalTotal,
      cashAmount: cashFinal,
      cardAmount: cardFinal,
      debt: debtAmount,
    };

    // Ombor: eskisini qaytarib, yangisini ayiramiz
    const delta = new Map();
    (editingSale?.items || []).forEach((i) => delta.set(i.productId, (delta.get(i.productId) || 0) + i.qty));
    cart.forEach((i) => delta.set(i.productId, (delta.get(i.productId) || 0) - i.qty));
    setProducts(products.map((p) => (delta.has(p.id) ? { ...p, stock: Math.max(0, p.stock + delta.get(p.id)), hasOperations: true } : p)));

    // Mijoz qarzi: eski savdo qarzini ayirib, yangisini qo'shamiz
    const balanceDelta = new Map();
    if (editingSale?.customerId && editingSale.debt > 0) {
      balanceDelta.set(editingSale.customerId, (balanceDelta.get(editingSale.customerId) || 0) - editingSale.debt);
    }
    if (newSale.customerId) {
      balanceDelta.set(newSale.customerId, (balanceDelta.get(newSale.customerId) || 0) + debtAmount);
    }
    if (balanceDelta.size > 0) {
      setCustomers(customers.map((c) => {
        if (!balanceDelta.has(c.id)) return c;
        const isThis = c.id === newSale.customerId && debtAmount > 0;
        return {
          ...c,
          balance: (c.balance || 0) + balanceDelta.get(c.id),
          hasOperations: true,
          // nasiya berilgan sana va (ixtiyoriy) qaytarish muddati
          ...(isThis ? { debtDate: newSale.date, dueDate: dueDate || c.dueDate || '' } : {}),
        };
      }));
    }

    setSales(editingSale ? sales.map((s) => (s.id === editingSale.id ? newSale : s)) : [newSale, ...sales]);
    setIsModalOpen(false);
    setViewSale(newSale);
  };

  /* ----- o'chirish ----- */
  const handleDeleteSale = (sale) => {
    const back = new Map();
    (sale.items || []).forEach((i) => back.set(i.productId, (back.get(i.productId) || 0) + i.qty));
    setProducts(products.map((p) => (back.has(p.id) ? { ...p, stock: p.stock + back.get(p.id) } : p)));
    if (sale.customerId && sale.debt > 0) {
      setCustomers(customers.map((c) => (c.id === sale.customerId ? { ...c, balance: (c.balance || 0) - sale.debt } : c)));
    }
    setSales(sales.filter((s) => s.id !== sale.id));
    setConfirmDelete(null);
    setViewSale(null);
  };

  /* ----- ro'yxat ----- */
  const [pFrom, pTo] = filterDate ? [filterDate, filterDate] : (PERIODS.find((p) => p.id === period)?.get() || ['', '']);
  const q = searchQuery.trim().toLowerCase();
  const filteredSales = sales
    .filter((s) => {
      if (!inRange(s.date, pFrom, pTo)) return false;
      if (!q) return true;
      if (searchType === 'id') return s.id.toLowerCase().includes(q);
      if (searchType === 'customer') return (s.customerName || '1 martalik mijoz').toLowerCase().includes(q);
      return (s.items || []).some((i) => i.name.toLowerCase().includes(q));
    })
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));

  const grouped = [...groupBy(filteredSales, (s) => s.date).entries()];
  const today = todayStr();
  const todays = sales.filter((s) => s.date === today);
  const showProfit = settings.showCostPrice !== false;

  const catalog = products.filter((p) => {
    const t = productSearch.trim().toLowerCase();
    return !t || p.name.toLowerCase().includes(t) || (p.barcode || '').includes(t);
  });
  const filteredCustomersList = customers.filter((c) => c.name.toLowerCase().includes(customerSearchQuery.toLowerCase()) || (c.phone || '').includes(customerSearchQuery));

  /* ======================= RENDER ======================= */
  return (
    <div className="space-y-4 pb-10">
      <PageHeader
        icon={ShoppingCart}
        title="Savdo"
        subtitle={`Jami sotuvlar: ${sales.length} ta`}
        action={<PrimaryButton onClick={() => handleOpenModal()}><Plus className="w-4 h-4" />Yangi sotuv</PrimaryButton>}
      />

      {/* Bugungi ko'rsatkichlar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Bugungi savdo" value={fmt(sum(todays, (s) => s.totalAmount))} suffix="UZS" icon={ShoppingCart} tone="green" hint={niceDate(today)} />
        <StatCard label="Savdolar soni" value={fmt(todays.length)} suffix="ta" icon={Receipt} tone="blue" hint={`${fmt(sum(todays, saleQty))} dona tovar`} />
        {showProfit
          ? <StatCard label="Bugungi foyda" value={fmt(sum(todays, saleProfit))} suffix="UZS" icon={TrendingUp} tone="violet" hint="Yalpi (xarajatsiz)" />
          : <StatCard label="Naqd + plastik" value={fmt(sum(todays, (s) => (s.cashAmount || 0) + (s.cardAmount || 0)))} suffix="UZS" icon={Banknote} tone="violet" />}
        <StatCard label="Bugun qarzga" value={fmt(sum(todays, (s) => s.debt))} suffix="UZS" icon={HandCoins} tone="red" hint={`${todays.filter((s) => s.debt > 0).length} ta savdo`} />
      </div>

      {/* Filtrlar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-3 shadow-sm space-y-2.5">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {PERIOD_CHIPS.map((p) => (
            <button
              key={p.id}
              onClick={() => { setPeriod(p.id); setFilterDate(''); }}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold transition cursor-pointer shrink-0 ${!filterDate && period === p.id ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
            >
              {p.label}
            </button>
          ))}
          <input
            type="date"
            value={filterDate}
            onChange={(e) => setFilterDate(e.target.value)}
            className={`px-2 py-1 border rounded-lg text-[11px] shrink-0 ${filterDate ? 'border-slate-800 bg-slate-50' : 'border-slate-200 bg-slate-50'}`}
          />
        </div>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Qidirish..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500"
            />
          </div>
          <select
            value={searchType}
            onChange={(e) => setSearchType(e.target.value)}
            className="bg-slate-50 border border-slate-200 text-xs font-medium px-2 py-2 rounded-xl text-slate-600 cursor-pointer"
          >
            <option value="product">Tovar</option>
            <option value="id">ID</option>
            <option value="customer">Mijoz</option>
          </select>
        </div>
      </div>

      {filteredSales.length > 0 && (
        <div className="flex items-center justify-between px-1 text-xs text-slate-500">
          <span>Topildi: <b className="text-slate-700">{filteredSales.length} ta</b></span>
          <span>Jami: <b className="text-emerald-600">{money(sum(filteredSales, (s) => s.totalAmount))}</b></span>
        </div>
      )}

      {/* Savdolar ro'yxati (kunlar bo'yicha) */}
      {filteredSales.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl"><EmptyState text="Savdo hujjatlari topilmadi" /></div>
      ) : (
        <div className="space-y-4">
          {grouped.map(([date, list]) => (
            <div key={date} className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{date === today ? 'Bugun' : niceDate(date)}</span>
                <span className="text-[11px] text-slate-400">{list.length} ta · <b className="text-slate-600">{fmt(sum(list, (s) => s.totalAmount))}</b></span>
              </div>
              {list.map((sale) => {
                const preview = (sale.items || []).slice(0, 2).map((i) => `${i.name} ×${i.qty}`).join(', ');
                const more = (sale.items || []).length - 2;
                return (
                  <button
                    key={sale.id}
                    onClick={() => setViewSale(sale)}
                    className="w-full text-left bg-white border border-slate-200 hover:border-blue-300 hover:shadow-md rounded-2xl p-3.5 shadow-sm transition cursor-pointer flex items-center gap-3"
                  >
                    <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${sale.debt > 0 ? 'bg-rose-50 text-rose-500' : 'bg-emerald-50 text-emerald-600'}`}>
                      <ShoppingBag className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center gap-2">
                        <Badge tone="blue">{sale.id}</Badge>
                        <h3 className="font-bold text-slate-800 text-sm truncate">{sale.customerName || '1 martalik mijoz'}</h3>
                      </div>
                      <p className="text-[11px] text-slate-500 truncate">{preview}{more > 0 ? ` +${more} ta` : ''}</p>
                      <div className="flex flex-wrap gap-1 pt-0.5">
                        {sale.cashAmount > 0 && <Badge tone="green"><Banknote className="w-3 h-3" />{fmt(sale.cashAmount)}</Badge>}
                        {sale.cardAmount > 0 && <Badge tone="blue"><CreditCard className="w-3 h-3" />{fmt(sale.cardAmount)}</Badge>}
                        {sale.debt > 0 && <Badge tone="red"><HandCoins className="w-3 h-3" />Qarz {fmt(sale.debt)}</Badge>}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-base font-extrabold text-slate-800">{fmt(sale.totalAmount)}</div>
                      <div className="text-[10px] text-slate-400">{saleQty(sale)} dona · UZS</div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-300 shrink-0 hidden sm:block" />
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      )}

      {/* ===================== SAVDO TAFSILOTI ===================== */}
      <Modal
        open={!!viewSale}
        onClose={() => setViewSale(null)}
        title={viewSale ? `Savdo ${viewSale.id}` : ''}
        subtitle={viewSale ? `${niceDate(viewSale.date)} · ${viewSale.customerName || '1 martalik mijoz'}` : ''}
        maxWidth="max-w-lg"
        footer={viewSale && (
          <div className="flex items-center justify-between gap-2">
            <button onClick={() => printReceipt(viewSale, settings.shopName)} className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold cursor-pointer">
              <Printer className="w-4 h-4" />Chek
            </button>
            <div className="flex gap-2">
              <button onClick={() => setConfirmDelete(viewSale)} className="flex items-center gap-1.5 px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-xl text-xs font-semibold cursor-pointer">
                <Trash2 className="w-4 h-4" />O'chirish
              </button>
              <button onClick={() => handleOpenModal(viewSale)} className="flex items-center gap-1.5 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold cursor-pointer">
                <Edit3 className="w-4 h-4" />Tahrirlash
              </button>
            </div>
          </div>
        )}
      >
        {viewSale && (
          <div className="space-y-4">
            <div className="space-y-2">
              {viewSale.items.map((i, idx) => (
                <div key={idx} className="flex items-center justify-between gap-3 bg-slate-50 rounded-xl px-3 py-2.5 text-xs">
                  <div className="min-w-0">
                    <div className="font-bold text-slate-800 text-sm truncate">{i.name}</div>
                    <div className="text-slate-500">{i.qty} × {fmt(i.price)}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-bold text-slate-800">{fmt(i.qty * i.price)}</div>
                    {showProfit && <div className={`text-[10px] ${i.price - (i.costPrice || 0) >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>foyda {fmt(i.qty * (i.price - (i.costPrice || 0)))}</div>}
                  </div>
                </div>
              ))}
            </div>
            <div className="bg-slate-50 rounded-xl p-3 space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-500"><span>Tovarlar</span><span>{fmt(viewSale.subTotal ?? viewSale.totalAmount)}</span></div>
              {viewSale.discount > 0 && <div className="flex justify-between text-rose-600"><span>Chegirma</span><span>-{fmt(viewSale.discount)}</span></div>}
              <div className="flex justify-between text-base font-extrabold text-slate-800 pt-1.5 border-t border-slate-200"><span>Jami</span><span>{money(viewSale.totalAmount)}</span></div>
              <div className="flex justify-between text-slate-500 pt-1"><span className="flex items-center gap-1"><Banknote className="w-3.5 h-3.5" />Naqd</span><span>{fmt(viewSale.cashAmount)}</span></div>
              <div className="flex justify-between text-slate-500"><span className="flex items-center gap-1"><CreditCard className="w-3.5 h-3.5" />Plastik / o'tkazma</span><span>{fmt(viewSale.cardAmount)}</span></div>
              {viewSale.debt > 0 && <div className="flex justify-between text-rose-600 font-bold"><span className="flex items-center gap-1"><HandCoins className="w-3.5 h-3.5" />Qarzga</span><span>{fmt(viewSale.debt)}</span></div>}
              {showProfit && <div className="flex justify-between text-violet-600 font-semibold pt-1.5 border-t border-slate-200"><span>Yalpi foyda</span><span>{fmt(saleProfit(viewSale))}</span></div>}
            </div>
          </div>
        )}
      </Modal>

      {/* O'chirishni tasdiqlash */}
      <Modal
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        title="Savdoni o'chirish"
        subtitle={confirmDelete?.id}
        maxWidth="max-w-sm"
        footer={(
          <div className="flex justify-end gap-2">
            <button onClick={() => setConfirmDelete(null)} className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer">Bekor qilish</button>
            <button onClick={() => gate(() => handleDeleteSale(confirmDelete))} className="px-4 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer">Ha, o'chirish</button>
          </div>
        )}
      >
        <p className="text-sm text-slate-600 leading-relaxed">
          Ushbu savdo hujjati o'chiriladi. Tovarlar omborga qaytariladi{confirmDelete?.debt > 0 ? " va mijoz qarzi kamaytiriladi" : ''}.
        </p>
      </Modal>

      {gateModal}

      {/* ===================== YANGI SOTUV (POS) ===================== */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm md:p-4 flex">
          <div className="bg-slate-50 w-full max-w-6xl mx-auto md:rounded-3xl flex flex-col overflow-hidden shadow-2xl animate-slide-up relative">

            {/* Sarlavha */}
            <div className="bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                {mobileView === 'cart' && (
                  <button onClick={() => setMobileView('catalog')} className="md:hidden p-1.5 hover:bg-slate-100 rounded-lg cursor-pointer">
                    <ArrowLeft className="w-5 h-5 text-slate-600" />
                  </button>
                )}
                <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
                  <ShoppingCart className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-slate-800 text-base truncate">{editingSale ? `${editingSale.id} ni tahrirlash` : 'Yangi sotuv'}</h3>
                  <p className="text-[11px] text-slate-400 hidden sm:block">{niceDate(editingSale ? editingSale.date : todayStr())}</p>
                </div>
              </div>
              <button onClick={closeModal} className="p-2 rounded-xl hover:bg-slate-100 text-slate-500 cursor-pointer shrink-0"><X className="w-5 h-5" /></button>
            </div>

            {/* Xabar */}
            {toast && (
              <div className={`absolute top-16 left-1/2 -translate-x-1/2 z-20 px-4 py-2 rounded-xl text-xs font-semibold shadow-lg flex items-center gap-2 animate-slide-up ${toast.tone === 'error' ? 'bg-rose-600 text-white' : 'bg-emerald-600 text-white'}`}>
                <AlertCircle className="w-4 h-4" />{toast.msg}
              </div>
            )}

            <div className="flex-1 min-h-0 md:grid md:grid-cols-[1fr_390px]">

              {/* ---------- KATALOG ---------- */}
              <section className={`${mobileView === 'catalog' ? 'flex' : 'hidden'} md:flex flex-col min-h-0 h-full`}>
                <div className="p-3 bg-slate-50 shrink-0">
                  <div className="relative">
                    <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                    <input
                      ref={searchRef}
                      autoFocus
                      type="text"
                      placeholder="Tovar nomi yoki shtrix-kod (Enter — qo'shish)..."
                      value={productSearch}
                      onChange={(e) => setProductSearch(e.target.value)}
                      onKeyDown={handleBarcodeEnter}
                      className="w-full pl-10 pr-10 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500 shadow-sm"
                    />
                    <ScanLine className="absolute right-3.5 top-3 w-4 h-4 text-slate-300" />
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto px-3 pb-24 md:pb-3">
                  {catalog.length === 0 ? (
                    <EmptyState text="Tovar topilmadi" />
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {catalog.map((prod) => {
                        const inCart = cart.find((i) => i.productId === prod.id);
                        const avail = available(prod);
                        const out = avail <= 0;
                        const low = !out && avail <= (Number(settings.lowStockLimit) || 10);
                        return (
                          <div
                            key={prod.id}
                            className={`relative bg-white border rounded-2xl p-3 flex flex-col gap-2 transition shadow-sm ${inCart ? 'border-blue-500 ring-2 ring-blue-100' : 'border-slate-200 hover:border-blue-300'} ${out ? 'opacity-50' : ''}`}
                          >
                            <button
                              onClick={() => addOne(prod)}
                              disabled={out}
                              className="text-left flex-1 cursor-pointer disabled:cursor-not-allowed"
                            >
                              <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center mb-2"><Package className="w-4 h-4" /></div>
                              <h4 className="font-bold text-slate-800 text-[13px] leading-tight line-clamp-2">{prod.name}</h4>
                              <div className="text-base font-extrabold text-blue-600 mt-1">{fmt(prod.salePrice)}</div>
                              <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                                <Badge tone={out ? 'red' : low ? 'amber' : 'slate'}>{out ? 'Tugagan' : `${avail} dona`}</Badge>
                                {settings.showCostPrice && prod.costPrice > 0 && <span className="text-[10px] text-slate-400">tannarx {fmt(prod.costPrice)}</span>}
                              </div>
                            </button>

                            {inCart ? (
                              <div className="flex items-center justify-between bg-blue-50 rounded-xl p-1">
                                <button onClick={() => setQty(prod, inCart.qty - 1)} className="w-8 h-8 rounded-lg bg-white text-slate-700 flex items-center justify-center shadow-sm cursor-pointer active:scale-90"><Minus className="w-4 h-4" /></button>
                                <input
                                  type="number"
                                  value={inCart.qty}
                                  onChange={(e) => setQty(prod, e.target.value)}
                                  className="w-12 text-center font-extrabold text-blue-700 bg-transparent text-sm focus:outline-none"
                                />
                                <button onClick={() => addOne(prod)} className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shadow-sm cursor-pointer active:scale-90"><Plus className="w-4 h-4" /></button>
                              </div>
                            ) : (
                              <button
                                onClick={() => addOne(prod)}
                                disabled={out}
                                className="w-full py-2 rounded-xl bg-slate-100 hover:bg-blue-600 hover:text-white text-slate-600 text-xs font-semibold flex items-center justify-center gap-1 transition cursor-pointer disabled:cursor-not-allowed disabled:hover:bg-slate-100 disabled:hover:text-slate-600"
                              >
                                <Plus className="w-3.5 h-3.5" />Qo'shish
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Mobil: pastdagi savat paneli */}
                {cart.length > 0 && (
                  <div className="md:hidden absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-slate-50 via-slate-50 to-transparent">
                    <button
                      onClick={() => setMobileView('cart')}
                      className="w-full bg-blue-600 text-white rounded-2xl px-4 py-3 flex items-center justify-between shadow-xl shadow-blue-500/30 cursor-pointer active:scale-[0.98] transition"
                    >
                      <span className="flex items-center gap-2 text-sm font-semibold">
                        <span className="relative">
                          <ShoppingBag className="w-5 h-5" />
                          <span className="absolute -top-2 -right-2.5 bg-rose-500 text-[10px] w-4 h-4 rounded-full flex items-center justify-center font-bold">{totalItemsCount}</span>
                        </span>
                        <span className="ml-1.5">Savatni ko'rish</span>
                      </span>
                      <span className="font-extrabold">{fmt(subTotal)} UZS</span>
                    </button>
                  </div>
                )}
              </section>

              {/* ---------- SAVAT + TO'LOV ---------- */}
              <section className={`${mobileView === 'cart' ? 'flex' : 'hidden'} md:flex flex-col min-h-0 h-full bg-white md:border-l border-slate-200`}>
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5"><ShoppingBag className="w-4 h-4" />Savat ({totalItemsCount} dona)</h4>
                    {cart.length > 0 && <button onClick={() => setCart([])} className="text-[11px] text-rose-500 hover:underline cursor-pointer">Tozalash</button>}
                  </div>

                  {cart.length === 0 ? (
                    <div className="text-center py-8 text-slate-400 text-xs border-2 border-dashed border-slate-200 rounded-2xl">
                      <ShoppingBag className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                      Savat bo'sh. Katalogdan tovar tanlang.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {cart.map((item) => {
                        const prod = products.find((p) => p.id === item.productId);
                        return (
                          <div key={item.productId} className="bg-slate-50 border border-slate-100 rounded-xl p-2.5 space-y-2">
                            <div className="flex items-start justify-between gap-2">
                              <h5 className="font-bold text-slate-800 text-xs leading-tight">{item.name}</h5>
                              <button onClick={() => removeItem(item.productId)} className="text-slate-400 hover:text-rose-600 cursor-pointer shrink-0"><Trash2 className="w-3.5 h-3.5" /></button>
                            </div>
                            <div className="flex items-center gap-2">
                              <div className="flex items-center bg-white border border-slate-200 rounded-lg">
                                <button onClick={() => prod && setQty(prod, item.qty - 1)} className="w-7 h-7 flex items-center justify-center text-slate-600 cursor-pointer"><Minus className="w-3.5 h-3.5" /></button>
                                <input type="number" value={item.qty} onChange={(e) => prod && setQty(prod, e.target.value)} className="w-9 text-center text-xs font-bold focus:outline-none" />
                                <button onClick={() => prod && addOne(prod)} className="w-7 h-7 flex items-center justify-center text-blue-600 cursor-pointer"><Plus className="w-3.5 h-3.5" /></button>
                              </div>
                              <span className="text-slate-400 text-xs">×</span>
                              <input
                                type="number"
                                value={item.price}
                                onChange={(e) => setPrice(item.productId, e.target.value)}
                                className={`w-24 px-2 py-1.5 bg-white border rounded-lg text-xs font-bold text-right focus:outline-none focus:border-blue-500 ${showProfit && item.price < (item.costPrice || 0) ? 'border-rose-400 text-rose-600' : 'border-slate-200 text-slate-800'}`}
                              />
                              <span className="ml-auto font-extrabold text-slate-800 text-xs">{fmt(item.qty * item.price)}</span>
                            </div>
                            {showProfit && item.price < (item.costPrice || 0) && (
                              <p className="text-[10px] text-rose-600 font-medium">⚠ Narx tannarxdan past ({fmt(item.costPrice)})</p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Mijoz */}
                  <div className="space-y-1.5 customer-dropdown-container">
                    <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5"><User className="w-3.5 h-3.5" />Mijoz <span className="font-normal normal-case text-slate-400">(ixtiyoriy)</span></label>
                    {targetCustomer ? (
                      <div className="flex items-center justify-between bg-blue-50 border border-blue-200 px-3 py-2 rounded-xl">
                        <div className="min-w-0">
                          <span className="font-bold text-slate-800 text-sm block truncate">{targetCustomer.name}</span>
                          <span className={`text-[11px] font-semibold ${targetCustomer.balance > 0 ? 'text-rose-600' : 'text-slate-400'}`}>
                            {targetCustomer.balance > 0 ? `Hozirgi qarzi: ${fmt(targetCustomer.balance)} UZS` : "Qarzi yo'q"}
                          </span>
                        </div>
                        <button onClick={() => { setCustomerId(null); setCustomerFallback(null); setIsCustDropdownOpen(true); }} className="text-xs text-blue-600 font-semibold hover:underline cursor-pointer">O'zgartirish</button>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <div className="flex gap-2">
                          <div className="relative flex-1">
                            <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                            <input
                              type="text"
                              placeholder="1 martalik mijoz — yoki qidiring..."
                              value={customerSearchQuery}
                              onFocus={() => setIsCustDropdownOpen(true)}
                              onChange={(e) => { setCustomerSearchQuery(e.target.value); setIsCustDropdownOpen(true); }}
                              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500"
                            />
                            {isCustDropdownOpen && (
                              <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-xl z-30 max-h-44 overflow-y-auto">
                                {filteredCustomersList.length === 0 ? (
                                  <div className="p-3 text-xs text-slate-400 text-center">Mijoz topilmadi</div>
                                ) : filteredCustomersList.map((c) => (
                                  <button
                                    key={c.id}
                                    onClick={() => { setCustomerId(c.id); setCustomerFallback(null); setIsCustDropdownOpen(false); setCustomerSearchQuery(''); }}
                                    className="w-full px-3 py-2 text-xs hover:bg-blue-50 cursor-pointer flex justify-between items-center border-b border-slate-50 text-left"
                                  >
                                    <span className="font-bold text-slate-800">{c.name}</span>
                                    {c.balance > 0 && <span className="text-rose-500">{fmt(c.balance)}</span>}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                          <button onClick={() => setShowNewCustForm(!showNewCustForm)} className="px-3 bg-blue-50 text-blue-600 border border-blue-200 rounded-xl hover:bg-blue-100 flex items-center gap-1 text-xs font-semibold cursor-pointer shrink-0">
                            <UserPlus className="w-4 h-4" />Yangi
                          </button>
                        </div>
                        {showNewCustForm && (
                          <form onSubmit={handleCreateCustomer} className="bg-blue-50/60 p-3 rounded-xl border border-blue-100 space-y-2">
                            <input type="text" required placeholder="Mijoz ismi..." value={newCustName} onChange={(e) => setNewCustName(e.target.value)} className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs" />
                            <input type="text" placeholder="Telefon raqami..." value={newCustPhone} onChange={(e) => setNewCustPhone(e.target.value)} className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs" />
                            <div className="flex justify-end gap-2">
                              <button type="button" onClick={() => setShowNewCustForm(false)} className="px-3 py-1 text-xs text-slate-600 cursor-pointer">Bekor</button>
                              <button type="submit" className="px-3 py-1 bg-blue-600 text-white rounded-lg text-xs font-semibold cursor-pointer flex items-center gap-1"><PlusCircle className="w-3.5 h-3.5" />Qo'shish</button>
                            </div>
                          </form>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Chegirma */}
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5"><Percent className="w-3.5 h-3.5" />Chegirma (so'mda)</label>
                    <div className="flex gap-2">
                      <input type="number" placeholder="0" value={discount} onChange={(e) => setDiscount(e.target.value)} className="flex-1 min-w-0 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-rose-600 focus:outline-none focus:border-blue-500" />
                      {[5, 10].map((p) => (
                        <button key={p} onClick={() => setDiscount(Math.round(subTotal * p / 100) || '')} className="px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-600 cursor-pointer">{p}%</button>
                      ))}
                    </div>
                  </div>

                  {/* To'lov */}
                  <div className="space-y-2">
                    <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">To'lov</label>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-semibold text-slate-600 flex items-center gap-1"><Banknote className="w-3.5 h-3.5 text-emerald-600" />Naqd</span>
                          <button onClick={() => { setCashAmount(finalTotal || ''); setCardAmount(''); }} className="text-[10px] font-bold text-blue-600 flex items-center gap-0.5 cursor-pointer"><Zap className="w-3 h-3" />Hammasi</button>
                        </div>
                        <input type="number" placeholder="0" value={cashAmount} onChange={(e) => setCashAmount(e.target.value)} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:outline-none focus:border-emerald-500" />
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-semibold text-slate-600 flex items-center gap-1"><CreditCard className="w-3.5 h-3.5 text-blue-600" />Plastik</span>
                          <button onClick={() => { setCardAmount(finalTotal || ''); setCashAmount(''); }} className="text-[10px] font-bold text-blue-600 flex items-center gap-0.5 cursor-pointer"><Zap className="w-3 h-3" />Hammasi</button>
                        </div>
                        <input type="number" placeholder="0" value={cardAmount} onChange={(e) => setCardAmount(e.target.value)} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:outline-none focus:border-blue-500" />
                      </div>
                    </div>
                    {targetCustomer && debtAmount > 0 && (
                      <div className="bg-rose-50 border border-rose-100 rounded-xl p-3 space-y-2">
                        <label className="text-[11px] font-bold text-rose-700 flex items-center gap-1.5">
                          <HandCoins className="w-3.5 h-3.5" />Nasiya: {fmt(debtAmount)} UZS — qaytarish sanasi
                          <span className="font-normal text-rose-400">(ixtiyoriy)</span>
                        </label>
                        <input type="date" value={dueDate} min={todayStr()} onChange={(e) => setDueDate(e.target.value)} className="w-full px-3 py-2 bg-white border border-rose-200 rounded-xl text-xs focus:outline-none focus:border-rose-400" />
                        <div className="flex gap-1.5 flex-wrap">
                          {[7, 15, 30].map((d) => (
                            <button key={d} onClick={() => setDueDate(addDays(todayStr(), d))} className="px-2.5 py-1 rounded-lg bg-white border border-rose-200 text-[11px] font-semibold text-rose-600 hover:bg-rose-100 cursor-pointer">{d} kun</button>
                          ))}
                          {dueDate && <button onClick={() => setDueDate('')} className="px-2.5 py-1 text-[11px] text-slate-500 cursor-pointer">Tozalash</button>}
                        </div>
                        {!dueDate && targetCustomer.dueDate && <p className="text-[10px] text-slate-500">Hozirgi muddat saqlanadi: {niceDate(targetCustomer.dueDate)}</p>}
                      </div>
                    )}
                    {targetCustomer && finalTotal > 0 && (
                      <button onClick={() => { setCashAmount(''); setCardAmount(''); }} className="w-full py-1.5 rounded-xl border border-dashed border-rose-300 text-rose-600 text-[11px] font-semibold hover:bg-rose-50 cursor-pointer flex items-center justify-center gap-1.5">
                        <HandCoins className="w-3.5 h-3.5" />Butunlay qarzga yozish
                      </button>
                    )}
                  </div>
                </div>

                {/* Yakuniy panel */}
                <div className="border-t border-slate-200 bg-white p-4 space-y-2.5 shrink-0">
                  <div className="space-y-1 text-xs">
                    <div className="flex justify-between text-slate-500"><span>Tovarlar</span><span>{fmt(subTotal)}</span></div>
                    {discountNum > 0 && <div className="flex justify-between text-rose-600"><span>Chegirma</span><span>-{fmt(discountNum)}</span></div>}
                    {debtAmount > 0 && cart.length > 0 && <div className="flex justify-between text-rose-600 font-semibold"><span>Qarzga qoladi</span><span>{fmt(debtAmount)}</span></div>}
                    {changeAmount > 0 && <div className="flex justify-between text-emerald-600 font-semibold"><span>Qaytim</span><span>{fmt(changeAmount)}</span></div>}
                    {showProfit && cart.length > 0 && <div className="flex justify-between text-violet-500"><span>Taxminiy foyda</span><span>{fmt(cartProfit)}</span></div>}
                  </div>
                  <div className="flex items-end justify-between">
                    <span className="text-xs font-bold text-slate-500 uppercase">Jami</span>
                    <span className="text-2xl font-extrabold text-slate-800">{fmt(finalTotal)} <span className="text-xs font-semibold text-slate-400">UZS</span></span>
                  </div>
                  <button
                    onClick={handleSaveSale}
                    disabled={cart.length === 0}
                    className="w-full py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] disabled:bg-slate-300 disabled:shadow-none text-white font-bold text-sm shadow-lg shadow-emerald-500/25 transition cursor-pointer disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    <Check className="w-5 h-5" />{editingSale ? "O'zgarishlarni saqlash" : 'Savdoni yakunlash'}
                  </button>
                </div>
              </section>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
