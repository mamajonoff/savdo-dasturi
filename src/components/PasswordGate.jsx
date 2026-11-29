import React, { useState, useCallback } from 'react';
import { Lock } from 'lucide-react';
import { Modal } from './ui';

/**
 * Parol bilan himoyalangan amallar uchun.
 * gate(callback) — parol o'rnatilgan bo'lsa so'raydi, aks holda darhol bajaradi.
 */
export function usePasswordGate(settings) {
  const [pending, setPending] = useState(null);
  const [value, setValue] = useState('');
  const [error, setError] = useState(false);

  const gate = useCallback((cb) => {
    const pass = settings?.password;
    if (pass && pass.trim() !== '') {
      setValue('');
      setError(false);
      setPending(() => cb);
    } else {
      cb();
    }
  }, [settings?.password]);

  const submit = (e) => {
    e.preventDefault();
    if (value === settings.password) {
      const cb = pending;
      setPending(null);
      cb();
    } else {
      setError(true);
    }
  };

  const modal = (
    <Modal open={!!pending} onClose={() => setPending(null)} title="Parolni kiriting" subtitle="Bu amal parol bilan himoyalangan" maxWidth="max-w-sm">
      <form onSubmit={submit} className="space-y-3">
        <div className="relative">
          <Lock className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
          <input
            autoFocus
            type="password"
            value={value}
            onChange={(e) => { setValue(e.target.value); setError(false); }}
            placeholder="Parol"
            className={`w-full pl-9 pr-3 py-2.5 bg-slate-50 border rounded-xl text-sm focus:outline-none ${error ? 'border-rose-400' : 'border-slate-200 focus:border-blue-500'}`}
          />
        </div>
        {error && <p className="text-xs text-rose-600 font-medium">Parol noto'g'ri!</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={() => setPending(null)} className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer">Bekor qilish</button>
          <button type="submit" className="px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer">Tasdiqlash</button>
        </div>
      </form>
    </Modal>
  );

  return { gate, modal };
}
