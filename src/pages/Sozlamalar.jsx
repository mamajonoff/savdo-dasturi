import React, { useState } from 'react';
import { Settings, Shield, Store, Check, Download, Upload, PackageX, Database, Wallet } from 'lucide-react';
import { todayStr } from '../utils';

export default function Sozlamalar({ settings, setSettings }) {
  const [shopName, setShopName] = useState(settings.shopName || "Mening Do'konim");
  const [showCostPrice, setShowCostPrice] = useState(settings.showCostPrice ?? true);
  const [defaultPriceType, setDefaultPriceType] = useState(settings.defaultPriceType || 'chakana');
  const [password, setPassword] = useState(settings.password || '');
  const [openingCash, setOpeningCash] = useState(settings.openingCash ?? 0);
  const [lowStockLimit, setLowStockLimit] = useState(settings.lowStockLimit ?? 10);
  const [savedMsg, setSavedMsg] = useState(false);

  const handleSave = (e) => {
    e.preventDefault();
    const newSettings = {
      ...settings,
      shopName,
      showCostPrice,
      defaultPriceType,
      password,
      openingCash: Number(openingCash) || 0,
      lowStockLimit: Math.max(0, Number(lowStockLimit) || 0)
    };
    setSettings(newSettings);
    localStorage.setItem('app_settings', JSON.stringify(newSettings));
    setSavedMsg(true);
    setTimeout(() => setSavedMsg(false), 2000);
  };

  return (
    <div className="space-y-4 max-w-xl mx-auto pb-10">
      
      <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-sm">
        <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
          <Settings className="w-5 h-5 text-blue-600" />
          Dastur Sozlamalari
        </h2>
        <p className="text-xs text-slate-400 mt-0.5">Do'koningiz va savdo qoidalarini shu yerdan moslang</p>
      </div>

      <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-5">
        
        {/* Do'kon nomi */}
        <div className="space-y-1.5">
          <label className="text-[11px] font-bold text-slate-500 tracking-wider flex items-center gap-1.5 uppercase">
            <Store className="w-4 h-4 text-blue-600" />
            Do'kon (Biznes) Nomi
          </label>
          <input 
            type="text"
            value={shopName}
            onChange={(e) => setShopName(e.target.value)}
            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500 font-bold text-slate-800"
          />
        </div>

        {/* Xavfsizlik paroli */}
        <div className="space-y-1.5 bg-slate-50/70 p-3.5 rounded-xl border border-slate-200/80">
          <label className="text-[11px] font-bold text-slate-500 tracking-wider flex items-center gap-1.5 uppercase">
            <Shield className="w-4 h-4 text-blue-600" />
            Xavfsizlik Paroli (O'chirish va Tahrirlash uchun)
          </label>
          <input 
            type="password"
            placeholder="Parol kiriting (masalan: 1234)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500 font-bold text-slate-800"
          />
          <span className="text-[10px] text-slate-400 block mt-1">Agar parol bo'sh qoldirilsa, o'chirish va tahrirlash parolsiz ishlaydi.</span>
        </div>

        {/* Tannarxni ko'rsatish (Switch dizayni) */}
        <div className="flex items-center justify-between bg-slate-50/70 p-3.5 rounded-xl border border-slate-200/80">
          <div>
            <span className="text-xs font-bold text-slate-800 block">Sotuvda tannarx ko'rinsinmi?</span>
            <span className="text-[11px] text-slate-400">Sotuv vaqtida mahsulot tannarxini ko'rsatish/yashirish</span>
          </div>
          <button
            type="button"
            onClick={() => setShowCostPrice(!showCostPrice)}
            className={`w-12 h-6 flex items-center rounded-full p-1 transition-colors duration-300 cursor-pointer ${
              showCostPrice ? 'bg-blue-600' : 'bg-slate-300'
            }`}
          >
            <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-300 ${
              showCostPrice ? 'translate-x-6' : 'translate-x-0'
            }`} />
          </button>
        </div>

        {/* Boshlang'ich kassa */}
        <div className="space-y-1.5 bg-slate-50/70 p-3.5 rounded-xl border border-slate-200/80">
          <label className="text-[11px] font-bold text-slate-500 tracking-wider flex items-center gap-1.5 uppercase">
            <Wallet className="w-4 h-4 text-blue-600" />
            Boshlang'ich kassa qoldig'i (UZS)
          </label>
          <input
            type="number"
            placeholder="0"
            value={openingCash}
            onChange={(e) => setOpeningCash(e.target.value)}
            className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500 font-bold text-slate-800"
          />
          <span className="text-[10px] text-slate-400 block">Dasturdan foydalanishni boshlagan paytda kassada bo'lgan pul. Kassa qoldig'i shundan hisoblanadi (xarajat birinchi bo'lsa qoldiq manfiy chiqmasligi uchun).</span>
        </div>

        {/* Kam qolgan tovar chegarasi */}
        <div className="space-y-1.5 bg-slate-50/70 p-3.5 rounded-xl border border-slate-200/80">
          <label className="text-[11px] font-bold text-slate-500 tracking-wider flex items-center gap-1.5 uppercase">
            <PackageX className="w-4 h-4 text-blue-600" />
            Tovar "kam qoldi" deb hisoblanadigan miqdor
          </label>
          <input
            type="number"
            min="0"
            value={lowStockLimit}
            onChange={(e) => setLowStockLimit(e.target.value)}
            className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500 font-bold text-slate-800"
          />
          <span className="text-[10px] text-slate-400 block">Shu miqdor yoki undan kam qolgan tovarlar Bosh sahifa, Ombor va hisobotlarda ogohlantiriladi.</span>
        </div>

        {/* Asosiy narx turi (Chakana / Optom) */}
        <div className="space-y-2">
          <label className="text-[11px] font-bold text-slate-500 tracking-wider uppercase block">
            Sotuv bo'limida asosiy narx turi
          </label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setDefaultPriceType('chakana')}
              className={`py-2.5 px-4 rounded-xl text-xs font-semibold border flex items-center justify-center gap-2 transition cursor-pointer ${
                defaultPriceType === 'chakana'
                  ? 'bg-blue-50 border-blue-500 text-blue-600 shadow-sm'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {defaultPriceType === 'chakana' && <Check className="w-4 h-4 text-blue-600" />}
              Chakana narx
            </button>

            <button
              type="button"
              onClick={() => setDefaultPriceType('optom')}
              className={`py-2.5 px-4 rounded-xl text-xs font-semibold border flex items-center justify-center gap-2 transition cursor-pointer ${
                defaultPriceType === 'optom'
                  ? 'bg-blue-50 border-blue-500 text-blue-600 shadow-sm'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {defaultPriceType === 'optom' && <Check className="w-4 h-4 text-blue-600" />}
              Optom narx
            </button>
          </div>
        </div>

        <div className="pt-2 flex items-center justify-between border-t border-slate-100">
          {savedMsg ? (
            <span className="text-xs text-emerald-600 font-semibold flex items-center gap-1">
              <Check className="w-4 h-4" /> Sozlamalar saqlandi!
            </span>
          ) : (
            <span className="text-xs text-emerald-600 font-medium flex items-center gap-1">
              ✓ Sozlamalar avtomatik saqlanmoqda
            </span>
          )}

          <button
            type="submit"
            className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl text-xs font-semibold shadow-md shadow-blue-500/20 transition cursor-pointer flex items-center gap-1.5"
          >
            <Check className="w-4 h-4" />
            Saqlash
          </button>
        </div>

      </form>

      <BackupCard />
    </div>
  );
}

const BACKUP_KEYS = ['app_settings', 'app_employees', 'app_products', 'app_customers', 'app_suppliers', 'app_expense_types', 'app_expenses', 'app_payments', 'app_returns', 'app_sales', 'app_invoices'];

function BackupCard() {
  const [msg, setMsg] = useState('');

  const exportData = () => {
    const data = {};
    BACKUP_KEYS.forEach((k) => {
      const v = localStorage.getItem(k);
      if (v !== null) data[k] = JSON.parse(v);
    });
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `savdo_zaxira_${todayStr()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    setMsg('Zaxira nusxa yuklab olindi');
  };

  const importData = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = JSON.parse(evt.target.result);
        const keys = Object.keys(data).filter((k) => BACKUP_KEYS.includes(k));
        if (keys.length === 0) throw new Error('bad');
        if (!window.confirm("Joriy ma'lumotlar zaxiradagi ma'lumotlar bilan almashtiriladi. Davom etasizmi?")) return;
        keys.forEach((k) => localStorage.setItem(k, JSON.stringify(data[k])));
        window.location.reload();
      } catch {
        setMsg("Fayl noto'g'ri formatda!");
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
      <h3 className="text-[11px] font-bold text-slate-500 tracking-wider flex items-center gap-1.5 uppercase">
        <Database className="w-4 h-4 text-blue-600" />
        Ma'lumotlar zaxirasi
      </h3>
      <p className="text-xs text-slate-500 leading-relaxed">
        Barcha ma'lumotlar shu brauzerda saqlanadi. Brauzer tozalansa yoki boshqa qurilmaga o'tsangiz yo'qolishi mumkin — vaqti-vaqti bilan zaxira nusxa oling.
      </p>
      <div className="grid grid-cols-2 gap-3">
        <button onClick={exportData} className="py-2.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer">
          <Download className="w-4 h-4" />Yuklab olish
        </button>
        <label className="py-2.5 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer">
          <Upload className="w-4 h-4" />Tiklash
          <input type="file" accept="application/json,.json" onChange={importData} className="hidden" />
        </label>
      </div>
      {msg && <p className="text-xs font-semibold text-slate-600">{msg}</p>}
    </div>
  );
}