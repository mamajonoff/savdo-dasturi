import React, { useState, useEffect } from 'react';
import {
  Menu, X, User, LogOut, PackagePlus, ShoppingCart,
  CreditCard, BarChart3, TrendingDown, RotateCcw,
  Boxes, Users, Truck, UserCheck, Settings, Home as HomeIcon, Store, Cloud, CloudOff
} from 'lucide-react';

import Home from './pages/Home';
import Ombor from './pages/Ombor';
import Mijozlar from './pages/Mijozlar';
import Taminotchilar from './pages/Taminotchilar';
import Xodimlar from './pages/Xodimlar';
import Kirim from './pages/Kirim';
import Xarajatlar from './pages/Xarajatlar';
import Tolov from './pages/Tolov';
import TovarQaytarish from './pages/TovarQaytarish';
import Savdo from './pages/Savdo';
import Hisobotlar from './pages/Hisobotlar';
import Sozlamalar from './pages/Sozlamalar';
import { useLocalStorage } from './hooks';
import { useList, useDoc } from './store';
import { useAuth } from './auth/AuthContext';
import { Splash } from './auth/AuthGate';
import MigrationPrompt from './auth/MigrationPrompt';

const NAV_GROUPS = [
  {
    title: 'Asosiy',
    items: [
      { id: 'home', label: 'Bosh sahifa', icon: HomeIcon },
      { id: 'savdo', label: 'Savdo', icon: ShoppingCart },
      { id: 'kirim', label: 'Kirim', icon: PackagePlus },
      { id: 'tolov', label: "To'lov", icon: CreditCard },
      { id: 'xarajatlar', label: 'Xarajatlar', icon: TrendingDown },
      { id: 'qaytarish', label: 'Tovar qaytarish', icon: RotateCcw },
    ],
  },
  {
    title: "Ma'lumotlar",
    items: [
      { id: 'ombor', label: 'Ombor', icon: Boxes },
      { id: 'mijozlar', label: 'Mijozlar', icon: Users },
      { id: 'taminotchilar', label: "Ta'minotchilar", icon: Truck },
      { id: 'xodimlar', label: 'Xodimlar', icon: UserCheck },
    ],
  },
  {
    title: 'Tahlil',
    items: [
      { id: 'hisobotlar', label: 'Hisobotlar', icon: BarChart3 },
      { id: 'sozlamalar', label: 'Sozlamalar', icon: Settings },
    ],
  },
];

const BOTTOM_TABS = [
  { id: 'home', label: 'Bosh', icon: HomeIcon },
  { id: 'savdo', label: 'Savdo', icon: ShoppingCart },
  { id: 'kirim', label: 'Kirim', icon: PackagePlus },
  { id: 'tolov', label: "To'lov", icon: CreditCard },
  { id: 'hisobotlar', label: 'Hisobot', icon: BarChart3 },
];

export default function App() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useLocalStorage('app_active_tab', 'home');

  const { user, cloud, signOut } = useAuth();

  const [settings, setSettings, rSettings] = useDoc('settings', 'app_settings', {
    shopName: user?.displayName || "Mening Do'konim", showCostPrice: true, defaultPriceType: 'chakana',
    password: '', lowStockLimit: 10, openingCash: 0,
  });
  const [employees, setEmployees, r1] = useList('employees', 'app_employees');
  const [products, setProducts, r2] = useList('products', 'app_products');
  const [customers, setCustomers, r3] = useList('customers', 'app_customers');
  const [suppliers, setSuppliers, r4] = useList('suppliers', 'app_suppliers');
  const [expenseTypes, setExpenseTypes, r5] = useList('expenseTypes', 'app_expense_types');
  const [expenses, setExpenses, r6] = useList('expenses', 'app_expenses', 'desc');
  const [payments, setPayments, r7] = useList('payments', 'app_payments', 'desc');
  const [returnsList, setReturnsList, r8] = useList('returns', 'app_returns', 'desc');
  const [sales, setSales, r9] = useList('sales', 'app_sales', 'desc');
  const [invoices, setInvoices, r10] = useList('invoices', 'app_invoices', 'desc');
  const ready = rSettings && r1 && r2 && r3 && r4 && r5 && r6 && r7 && r8 && r9 && r10;

  // Zaxira nusxa uchun: barcha ma'lumotlar bir joyda
  const setters = {
    app_employees: setEmployees, app_products: setProducts, app_customers: setCustomers,
    app_suppliers: setSuppliers, app_expense_types: setExpenseTypes, app_expenses: setExpenses,
    app_payments: setPayments, app_returns: setReturnsList, app_sales: setSales, app_invoices: setInvoices,
  };
  const backup = {
    data: {
      app_settings: settings, app_employees: employees, app_products: products, app_customers: customers,
      app_suppliers: suppliers, app_expense_types: expenseTypes, app_expenses: expenses,
      app_payments: payments, app_returns: returnsList, app_sales: sales, app_invoices: invoices,
    },
    restore: (data) => {
      Object.entries(data).forEach(([k, v]) => {
        if (k === 'app_settings') setSettings(v);
        else if (setters[k] && Array.isArray(v)) setters[k](v);
      });
    },
  };

  const [isOnline, setIsOnline] = useState(navigator.onLine);
  useEffect(() => {
    const on = () => setIsOnline(true);
    const off = () => setIsOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [activeTab]);

  const go = (id) => {
    setActiveTab(id);
    setIsSidebarOpen(false);
    setIsUserMenuOpen(false);
  };

  const handleLogout = () => {
    setIsUserMenuOpen(false);
    if (cloud) signOut();
    else alert("Bulut rejimi yoqilmagan: dastur faqat shu brauzerda ishlaydi.");
  };

  const shopName = settings.shopName || "Mening Do'konim";

  if (!ready) return <Splash text="Ma'lumotlar yuklanmoqda..." />;

  const renderNav = () => (
    <nav className="flex-1 overflow-y-auto p-3 space-y-4">
      {NAV_GROUPS.map((group) => (
        <div key={group.title} className="space-y-1">
          <div className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">{group.title}</div>
          {group.items.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => go(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium text-sm transition cursor-pointer ${
                  isActive ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="w-[18px] h-[18px]" />
                {item.label}
              </button>
            );
          })}
        </div>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans">
      {/* Desktop yon menyu */}
      <aside className="hidden lg:flex fixed top-0 left-0 bottom-0 w-64 bg-white border-r border-slate-200 flex-col z-30 print:hidden">
        <div className="p-4 border-b border-slate-100 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-500/30">
            <Store className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="font-bold text-slate-800 truncate">{shopName}</div>
            <div className="text-[11px] text-slate-400">Savdo boshqaruv tizimi</div>
          </div>
        </div>
        {renderNav()}
      </aside>

      <div className="lg:pl-64 flex flex-col min-h-screen pb-20 lg:pb-6">
        <header className="bg-white/90 backdrop-blur border-b border-slate-200 sticky top-0 z-30 px-4 py-3 flex items-center justify-between shadow-sm print:hidden">
          <button onClick={() => setIsSidebarOpen(true)} className="lg:hidden p-2 rounded-lg hover:bg-slate-100 transition text-slate-600 cursor-pointer" aria-label="Menyu">
            <Menu className="w-6 h-6" />
          </button>

          <button onClick={() => go('home')} className="text-lg font-bold tracking-tight text-blue-600 hover:opacity-90 cursor-pointer truncate max-w-[220px] lg:max-w-none">
            {shopName}
          </button>

          <div className="relative">
            <button onClick={() => setIsUserMenuOpen(!isUserMenuOpen)} className="w-9 h-9 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-medium border border-blue-200 hover:bg-blue-200 transition cursor-pointer">
              <User className="w-5 h-5" />
            </button>

            {isUserMenuOpen && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setIsUserMenuOpen(false)} />
                <div className="absolute right-0 mt-2 w-60 bg-white border border-slate-200 rounded-xl shadow-xl py-1 z-40">
                  <div className="px-4 py-2 border-b border-slate-100">
                    <div className="text-xs font-bold text-slate-800 truncate">{user?.email || 'Mahalliy rejim'}</div>
                    <div className={`text-[11px] flex items-center gap-1 mt-0.5 ${cloud ? (isOnline ? 'text-emerald-600' : 'text-amber-600') : 'text-slate-400'}`}>
                      {cloud ? (isOnline ? <Cloud className="w-3 h-3" /> : <CloudOff className="w-3 h-3" />) : <CloudOff className="w-3 h-3" />}
                      {cloud ? (isOnline ? 'Bulutga saqlanmoqda' : "Oflayn — internet qaytganda yuboriladi") : 'Faqat shu brauzerda saqlanadi'}
                    </div>
                  </div>
                  <button onClick={() => go('sozlamalar')} className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2 transition font-medium cursor-pointer">
                    <Settings className="w-4 h-4" />
                    Sozlamalar
                  </button>
                  <button onClick={handleLogout} className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2 transition font-medium cursor-pointer">
                    <LogOut className="w-4 h-4" />
                    Hisobdan chiqish
                  </button>
                </div>
              </>
            )}
          </div>
        </header>

        {/* Mobil yon menyu */}
        {isSidebarOpen && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40 lg:hidden" onClick={() => setIsSidebarOpen(false)} />
        )}
        <aside className={`lg:hidden fixed top-0 left-0 bottom-0 w-72 bg-white z-50 shadow-2xl transform transition-transform duration-300 ease-in-out flex flex-col ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <span className="font-bold text-slate-800 text-lg">Bo'limlar</span>
            <button onClick={() => setIsSidebarOpen(false)} className="p-1 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer">
              <X className="w-6 h-6" />
            </button>
          </div>
          {renderNav()}
        </aside>

        <MigrationPrompt cloud={cloud} uid={user?.uid} empty={!products.length && !customers.length && !sales.length && !suppliers.length && !invoices.length && !expenses.length} backup={backup} />

        <main className="flex-1 p-4 max-w-5xl mx-auto w-full">
          {activeTab === 'home' && <Home settings={settings} sales={sales} payments={payments} expenses={expenses} returnsList={returnsList} invoices={invoices} products={products} customers={customers} suppliers={suppliers} goto={go} />}
          {activeTab === 'kirim' && <Kirim products={products} setProducts={setProducts} suppliers={suppliers} setSuppliers={setSuppliers} invoices={invoices} setInvoices={setInvoices} settings={settings} />}
          {activeTab === 'savdo' && <Savdo sales={sales} setSales={setSales} products={products} setProducts={setProducts} customers={customers} setCustomers={setCustomers} settings={settings} />}
          {activeTab === 'tolov' && <Tolov payments={payments} setPayments={setPayments} customers={customers} setCustomers={setCustomers} suppliers={suppliers} setSuppliers={setSuppliers} settings={settings} />}
          {activeTab === 'xarajatlar' && <Xarajatlar expenses={expenses} setExpenses={setExpenses} expenseTypes={expenseTypes} setExpenseTypes={setExpenseTypes} settings={settings} />}
          {activeTab === 'qaytarish' && <TovarQaytarish returnsList={returnsList} setReturnsList={setReturnsList} customers={customers} setCustomers={setCustomers} suppliers={suppliers} setSuppliers={setSuppliers} products={products} setProducts={setProducts} settings={settings} />}
          {activeTab === 'hisobotlar' && <Hisobotlar products={products} sales={sales} payments={payments} expenses={expenses} returnsList={returnsList} invoices={invoices} customers={customers} suppliers={suppliers} employees={employees} settings={settings} />}
          {activeTab === 'ombor' && <Ombor products={products} setProducts={setProducts} settings={settings} />}
          {activeTab === 'mijozlar' && <Mijozlar customers={customers} setCustomers={setCustomers} settings={settings} />}
          {activeTab === 'taminotchilar' && <Taminotchilar suppliers={suppliers} setSuppliers={setSuppliers} settings={settings} />}
          {activeTab === 'xodimlar' && <Xodimlar employees={employees} setEmployees={setEmployees} settings={settings} />}
          {activeTab === 'sozlamalar' && <Sozlamalar settings={settings} setSettings={setSettings} backup={backup} />}
        </main>

        <footer className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 z-30 px-2 py-1 shadow-[0_-4px_16px_rgba(15,23,42,0.06)] print:hidden">
          <div className="max-w-md mx-auto grid grid-cols-5 gap-1">
            {BOTTOM_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => go(tab.id)}
                  className={`flex flex-col items-center py-2 px-1 rounded-xl transition cursor-pointer ${
                    isActive ? 'text-blue-600 bg-blue-50' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Icon className="w-5 h-5 mb-0.5" />
                  <span className="text-[11px] font-medium">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </footer>
      </div>
    </div>
  );
}
