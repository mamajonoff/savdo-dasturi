import React, { useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithEmailAndPassword } from 'firebase/auth';
import { Store, Mail, Lock, Loader2 } from 'lucide-react';
import { auth, isFirebaseConfigured } from '../firebase';

const ERRORS = {
  'auth/invalid-credential': "Email yoki parol noto'g'ri",
  'auth/invalid-email': "Email noto'g'ri formatda",
  'auth/user-disabled': "Bu foydalanuvchi bloklangan",
  'auth/too-many-requests': "Juda ko'p urinish. Birozdan keyin qayta urinib ko'ring",
  'auth/network-request-failed': "Internetga ulanib bo'lmadi",
};

/**
 * Firebase sozlangan bo'lsa — kirish (email/parol) so'raydi va faqat shundan keyin
 * dasturni ochadi. Sozlanmagan bo'lsa — to'g'ridan-to'g'ri localStorage rejimida ishlaydi.
 * children — (user) => JSX
 */
export default function AuthGate({ children }) {
  const [user, setUser] = useState(undefined); // undefined = tekshirilmoqda
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!auth) return undefined;
    return onAuthStateChanged(auth, (u) => setUser(u));
  }, []);

  if (!isFirebaseConfigured) return children(null);
  if (user) return children(user);

  if (user === undefined) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="w-6 h-6 text-blue-600 animate-spin" />
      </div>
    );
  }

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      setError(ERRORS[err.code] || "Kirishda xatolik yuz berdi");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
      <form onSubmit={submit} className="w-full max-w-sm bg-white border border-slate-200 rounded-2xl shadow-sm p-6 space-y-4">
        <div className="flex flex-col items-center gap-2">
          <div className="w-12 h-12 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-500/30">
            <Store className="w-6 h-6" />
          </div>
          <h1 className="text-lg font-bold text-slate-800">Savdo dasturiga kirish</h1>
        </div>

        <div className="relative">
          <Mail className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
          <input
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500"
          />
        </div>
        <div className="relative">
          <Lock className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
          <input
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Parol"
            className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500"
          />
        </div>

        {error && <p className="text-xs text-rose-600 font-medium">{error}</p>}

        <button
          type="submit"
          disabled={busy}
          className="w-full py-2.5 rounded-xl text-sm font-semibold bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white cursor-pointer"
        >
          {busy ? 'Kirilmoqda...' : 'Kirish'}
        </button>
      </form>
    </div>
  );
}
