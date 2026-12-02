import React, { useMemo, useState } from 'react';
import {
  BarChart3, PackagePlus, ShoppingCart, CreditCard,
  TrendingDown, RotateCcw, Users, Truck, UserCheck,
  Boxes, Wallet, TrendingUp, ArrowLeft, ChevronRight
} from 'lucide-react';
import { DateRangeBar, PageHeader } from '../components/ui';
import { PrintHeader } from '../reports/common';
import { SavdoReport, FoydaReport } from '../reports/SalesReports';
import { KassaReport, TolovReport, XarajatReport } from '../reports/CashReports';
import { KirimReport, QaytarishReport, OmborReport } from '../reports/StockReports';
import { MijozReport, TaminotchiReport, XodimReport } from '../reports/PartyReports';
import { buildCashTransactions, returnCost } from '../reports/data';
import { fmtShort, inRange, sum, saleCost, monthStartStr, todayStr, niceDate } from '../utils';

const GROUPS = [
  {
    title: 'Savdo va foyda',
    cards: [
      { id: 'savdo', title: 'Savdo hisoboti', desc: 'Sotuvlar, to\'lov turlari, eng ko\'p sotilgan tovarlar', icon: ShoppingCart, color: 'bg-emerald-50 text-emerald-600 border-emerald-200' },
      { id: 'foyda', title: 'Foyda hisoboti', desc: 'Yalpi va sof foyda, tovarlar marjasi', icon: TrendingUp, color: 'bg-blue-50 text-blue-600 border-blue-200' },
      { id: 'kassa', title: 'Kassa hisoboti', desc: 'Pul kirimi, chiqimi va kassa qoldig\'i', icon: Wallet, color: 'bg-indigo-50 text-indigo-600 border-indigo-200' },
    ],
  },
  {
    title: 'Pul harakati',
    cards: [
      { id: 'tolov', title: "To'lovlar hisoboti", desc: "Mijoz va ta'minotchi to'lovlari", icon: CreditCard, color: 'bg-amber-50 text-amber-600 border-amber-200' },
      { id: 'xarajatlar', title: 'Xarajatlar hisoboti', desc: "Xarajatlar turlari va dinamikasi", icon: TrendingDown, color: 'bg-rose-50 text-rose-600 border-rose-200' },
    ],
  },
  {
    title: 'Tovar',
    cards: [
      { id: 'kirim', title: 'Kirim hisoboti', desc: 'Omborga kelgan tovarlar va qarzlar', icon: PackagePlus, color: 'bg-violet-50 text-violet-600 border-violet-200' },
      { id: 'qaytarish', title: 'Tovar qaytarish hisoboti', desc: 'Qaytarilgan tovarlar va summalar', icon: RotateCcw, color: 'bg-orange-50 text-orange-600 border-orange-200' },
      { id: 'ombor', title: "Do'kondagi jami tovarlar", desc: "Ombor qoldig'i, qiymati, tugayotganlar", icon: Boxes, color: 'bg-sky-50 text-sky-600 border-sky-200' },
    ],
  },
  {
    title: 'Hamkorlar',
    cards: [
      { id: 'mijozlar', title: 'Mijozlar hisoboti', desc: 'Qarzlar, xaridlar, hisob-kitob varaqasi', icon: Users, color: 'bg-cyan-50 text-cyan-600 border-cyan-200' },
      { id: 'taminotchilar', title: "Ta'minotchilar hisoboti", desc: "Qarzimiz, kirim va to'lovlar", icon: Truck, color: 'bg-teal-50 text-teal-600 border-teal-200' },
      { id: 'xodimlar', title: 'Xodimlar hisoboti', desc: "Oylik fond va xodimlar ro'yxati", icon: UserCheck, color: 'bg-fuchsia-50 text-fuchsia-600 border-fuchsia-200' },
    ],
  },
];

const ALL_CARDS = GROUPS.flatMap((g) => g.cards);
const NO_PERIOD = ['ombor'];

export default function Hisobotlar(props) {
  const { products, sales, payments, expenses, returnsList, invoices = [], customers, suppliers, employees, settings } = props;
  const [selected, setSelected] = useState(null);
  const [from, setFrom] = useState(monthStartStr());
  const [to, setTo] = useState(todayStr());
  const [period, setPeriod] = useState('month');

  const ctx = { sales, payments, expenses, returnsList, invoices, customers, suppliers, employees, products, settings };

  // Bosh sahifadagi kartalarda ko'rinadigan jonli ko'rsatkichlar (shu oy uchun)
  const live = useMemo(() => {
    const f = monthStartStr();
    const t = todayStr();
    const ms = sales.filter((s) => inRange(s.date, f, t));
    const rev = sum(ms, (s) => s.totalAmount);
    const gross = rev - sum(ms, saleCost);
    const rets = returnsList.filter((r) => r.returnType === 'customer' && inRange(r.date, f, t));
    const net = gross - (sum(rets, (r) => r.totalAmount) - sum(rets, (r) => returnCost(r, products))) - sum(expenses.filter((e) => inRange(e.date, f, t)), (e) => e.amount);
    const cash = (Number(settings.openingCash) || 0) + sum(buildCashTransactions(ctx), (x) => (x.action === 'in' ? x.amount : -x.amount));
    return {
      savdo: `${fmtShort(rev)} · ${ms.length} ta`,
      foyda: `${fmtShort(net)} sof`,
      kassa: `${fmtShort(cash)} qoldiq`,
      tolov: `${payments.filter((p) => inRange(p.date, f, t)).length} ta`,
      xarajatlar: fmtShort(sum(expenses.filter((e) => inRange(e.date, f, t)), (e) => e.amount)),
      kirim: `${invoices.filter((v) => inRange(v.date, f, t)).length} ta`,
      qaytarish: `${returnsList.filter((r) => inRange(r.date, f, t)).length} ta`,
      ombor: `${products.length} xil`,
      mijozlar: `${fmtShort(sum(customers.filter((c) => c.balance > 0), (c) => c.balance))} qarz`,
      taminotchilar: `${fmtShort(sum(suppliers.filter((c) => c.balance > 0), (c) => c.balance))} qarz`,
      xodimlar: `${employees.length} ta`,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sales, payments, expenses, returnsList, invoices, customers, suppliers, employees, products]);

  const card = ALL_CARDS.find((c) => c.id === selected);

  const renderReport = () => {
    switch (selected) {
      case 'savdo': return <SavdoReport sales={sales} from={from} to={to} />;
      case 'foyda': return <FoydaReport sales={sales} returnsList={returnsList} expenses={expenses} products={products} employees={employees} from={from} to={to} />;
      case 'kassa': return <KassaReport ctx={ctx} from={from} to={to} />;
      case 'tolov': return <TolovReport payments={payments} from={from} to={to} />;
      case 'xarajatlar': return <XarajatReport expenses={expenses} from={from} to={to} />;
      case 'kirim': return <KirimReport invoices={invoices} from={from} to={to} />;
      case 'qaytarish': return <QaytarishReport returnsList={returnsList} from={from} to={to} />;
      case 'ombor': return <OmborReport products={products} settings={settings} />;
      case 'mijozlar': return <MijozReport ctx={ctx} from={from} to={to} />;
      case 'taminotchilar': return <TaminotchiReport ctx={ctx} from={from} to={to} />;
      case 'xodimlar': return <XodimReport employees={employees} sales={sales} expenses={expenses} from={from} to={to} />;
      default: return null;
    }
  };

  return (
    <div className="space-y-4 pb-12">
      <PageHeader
        icon={card ? card.icon : BarChart3}
        title={card ? card.title : 'Hisobotlar markazi'}
        subtitle={card ? card.desc : `${ALL_CARDS.length} ta hisobot — har biri faqat o'z ma'lumotini ko'rsatadi`}
        back={card && (
          <button onClick={() => setSelected(null)} className="p-2 hover:bg-slate-100 rounded-xl transition cursor-pointer print:hidden" aria-label="Orqaga">
            <ArrowLeft className="w-5 h-5 text-slate-600" />
          </button>
        )}
      />

      {!selected && GROUPS.map((group) => (
        <div key={group.title} className="space-y-2">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1">{group.title}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {group.cards.map((c) => {
              const Icon = c.icon;
              return (
                <button
                  key={c.id}
                  onClick={() => setSelected(c.id)}
                  className="text-left bg-white border border-slate-200 hover:border-blue-300 p-4 rounded-2xl shadow-sm hover:shadow-md transition cursor-pointer flex items-center gap-3.5 group"
                >
                  <div className={`p-3 rounded-2xl border ${c.color} shrink-0 group-hover:scale-105 transition`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <div className="space-y-0.5 min-w-0 flex-1">
                    <h4 className="font-bold text-slate-800 text-sm group-hover:text-blue-600 transition">{c.title}</h4>
                    <p className="text-[11px] text-slate-400 leading-snug">{c.desc}</p>
                    <p className="text-[11px] font-bold text-slate-600 pt-0.5">{live[c.id]}{!NO_PERIOD.includes(c.id) && c.id !== 'kassa' && c.id !== 'mijozlar' && c.id !== 'taminotchilar' && c.id !== 'xodimlar' ? <span className="font-medium text-slate-400"> · shu oy</span> : null}</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-300 shrink-0" />
                </button>
              );
            })}
          </div>
        </div>
      ))}

      {selected && (
        <>
          {!NO_PERIOD.includes(selected) && (
            <DateRangeBar from={from} to={to} period={period} onPeriod={setPeriod} onChange={(f, t) => { setFrom(f); setTo(t); }} />
          )}
          <PrintHeader shopName={settings.shopName} title={card.title} from={NO_PERIOD.includes(selected) ? '' : from} to={NO_PERIOD.includes(selected) ? '' : to} />
          {!NO_PERIOD.includes(selected) && (
            <div className="text-[11px] text-slate-400 px-1 print:hidden">
              Hisobot davri: <b className="text-slate-600">{from || to ? `${from ? niceDate(from) : 'boshidan'} — ${to ? niceDate(to) : 'bugungacha'}` : 'barcha vaqt'}</b>
            </div>
          )}
          {renderReport()}
        </>
      )}
    </div>
  );
}
