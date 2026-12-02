import React, { useState } from 'react';
import { CloudUpload } from 'lucide-react';
import { Modal } from '../components/ui';

const KEYS = [
  'app_settings', 'app_employees', 'app_products', 'app_customers', 'app_suppliers',
  'app_expense_types', 'app_expenses', 'app_payments', 'app_returns', 'app_sales', 'app_invoices',
];

const readLocal = () => {
  const data = {};
  KEYS.forEach((k) => {
    try {
      const raw = localStorage.getItem(k);
      if (raw !== null) data[k] = JSON.parse(raw);
    } catch {
      /* buzilgan yozuvni o'tkazib yuboramiz */
    }
  });
  return data;
};

const countItems = (d) => ['app_products', 'app_customers', 'app_suppliers', 'app_sales', 'app_invoices', 'app_payments', 'app_expenses']
  .reduce((a, k) => a + (Array.isArray(d[k]) ? d[k].length : 0), 0);

/**
 * Yangi bulut hisobi bo'sh bo'lsa va shu qurilmada eski (brauzerda saqlangan)
 * ma'lumotlar bo'lsa — ularni bulutga ko'chirishni taklif qiladi.
 */
export default function MigrationPrompt({ cloud, uid, empty, backup }) {
  const flag = `migration_done_${uid}`;
  const [done, setDone] = useState(() => {
    try { return localStorage.getItem(flag) === '1'; } catch { return true; }
  });
  const [local] = useState(readLocal);

  if (!cloud || !uid || done || !empty || countItems(local) === 0) return null;

  const finish = () => {
    try { localStorage.setItem(flag, '1'); } catch { /* ignore */ }
    setDone(true);
  };

  return (
    <Modal
      open
      onClose={finish}
      title="Eski ma'lumotlar topildi"
      maxWidth="max-w-sm"
      footer={(
        <div className="flex justify-end gap-2">
          <button onClick={finish} className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer">Yangidan boshlash</button>
          <button
            onClick={() => { backup.restore(local); finish(); }}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-1.5 cursor-pointer"
          >
            <CloudUpload className="w-4 h-4" />Bulutga ko'chirish
          </button>
        </div>
      )}
    >
      <p className="text-sm text-slate-600 leading-relaxed">
        Shu brauzerda oldin saqlangan <b>{countItems(local)}</b> ta yozuv (tovar, mijoz, savdo va boshqalar) bor.
        Ularni yangi bulut hisobingizga ko'chiramizmi? Shundan keyin ular istalgan qurilmadan ko'rinadi.
      </p>
    </Modal>
  );
}
