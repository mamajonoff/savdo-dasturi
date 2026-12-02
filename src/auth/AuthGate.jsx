import React, { useEffect, useState } from 'react';
import {
  onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword,
  sendPasswordResetEmail, signInWithPopup, GoogleAuthProvider, updateProfile, signOut as fbSignOut,
} from 'firebase/auth';
import { Store, Mail, Lock, Loader2, LogIn, UserPlus, AlertCircle, CheckCircle2 } from 'lucide-react';
import { auth, isCloudEnabled } from '../firebase';
import { AuthContext } from './AuthContext';

const ERRORS = {
  'auth/invalid-credential': "Email yoki parol noto'g'ri",
  'auth/invalid-email': "Email noto'g'ri kiritilgan",
  'auth/user-not-found': 'Bunday foydalanuvchi topilmadi',
  'auth/wrong-password': "Parol noto'g'ri",
  'auth/email-already-in-use': "Bu email allaqachon ro'yxatdan o'tgan",
  'auth/weak-password': "Parol juda oddiy (kamida 6 ta belgi)",
  'auth/too-many-requests': "Juda ko'p urinish. Birozdan keyin qayta urinib ko'ring",
  'auth/network-request-failed': 'Internet bilan aloqa yo\'q',
  'auth/operation-not-allowed': "Bu kirish usuli yoqilmagan (Firebase Console → Authentication)",
  'auth/popup-closed-by-user': '',
  'auth/cancelled-popup-request': '',
  'auth/unauthorized-domain': "Bu sayt manzili Firebase'da ruxsat etilmagan (Authentication → Settings → Authorized domains)",
};

function Splash({ text = 'Yuklanmoqda...' }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-3 text-slate-400 bg-slate-50">
      <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      <span className="text-sm">{text}</span>
    </div>
  );
}

function AuthScreen() {
  const [mode, setMode] = useState('login'); // login | register | reset
  const [shop, setShop] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const fail = (e) => setError(ERRORS[e.code] ?? `Xatolik: ${e.code || e.message}`);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setBusy(true);
    try {
      if (mode === 'login') {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      } else if (mode === 'register') {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        if (shop.trim()) await updateProfile(cred.user, { displayName: shop.trim() });
      } else {
        await sendPasswordResetEmail(auth, email.trim());
        setInfo("Parolni tiklash havolasi emailingizga yuborildi");
      }
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const google = async () => {
    setError('');
    setBusy(true);
    try {
      await signInWithPopup(auth, new GoogleAuthProvider());
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const input = 'w-full pl-10 pr-3 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500';

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="text-center text-white mb-6">
          <div className="w-14 h-14 rounded-2xl bg-white/20 flex items-center justify-center mx-auto mb-3"><Store className="w-7 h-7" /></div>
          <h1 className="text-2xl font-extrabold">Savdo dasturi</h1>
          <p className="text-blue-100 text-sm mt-1">Do'koningiz hisobini oson yuriting</p>
        </div>

        <form onSubmit={submit} className="bg-white rounded-3xl shadow-2xl p-6 space-y-4">
          <h2 className="font-bold text-slate-800 text-lg">
            {mode === 'login' ? 'Kirish' : mode === 'register' ? "Ro'yxatdan o'tish" : 'Parolni tiklash'}
          </h2>

          {mode === 'register' && (
            <div className="relative">
              <Store className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-400" />
              <input type="text" placeholder="Do'kon nomi" value={shop} onChange={(e) => setShop(e.target.value)} className={input} />
            </div>
          )}

          <div className="relative">
            <Mail className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-400" />
            <input type="email" required autoComplete="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className={input} />
          </div>

          {mode !== 'reset' && (
            <div className="relative">
              <Lock className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-400" />
              <input type="password" required minLength={6} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} placeholder="Parol (kamida 6 ta belgi)" value={password} onChange={(e) => setPassword(e.target.value)} className={input} />
            </div>
          )}

          {error && <p className="text-xs text-rose-600 font-medium flex items-start gap-1.5"><AlertCircle className="w-4 h-4 shrink-0" />{error}</p>}
          {info && <p className="text-xs text-emerald-600 font-medium flex items-start gap-1.5"><CheckCircle2 className="w-4 h-4 shrink-0" />{info}</p>}

          <button type="submit" disabled={busy} className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-blue-500/30">
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : mode === 'register' ? <UserPlus className="w-4 h-4" /> : <LogIn className="w-4 h-4" />}
            {mode === 'login' ? 'Kirish' : mode === 'register' ? "Ro'yxatdan o'tish" : 'Havola yuborish'}
          </button>

          {mode !== 'reset' && (
            <button type="button" onClick={google} disabled={busy} className="w-full py-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer">
              <svg className="w-4 h-4" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z"/><path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 010-9.4l-7.9-6.1a24 24 0 000 21.6l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.9 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg>
              Google orqali kirish
            </button>
          )}

          <div className="text-center text-xs text-slate-500 space-y-1.5 pt-1">
            {mode === 'login' && (
              <>
                <button type="button" onClick={() => { setMode('register'); setError(''); }} className="text-blue-600 font-semibold cursor-pointer">Hisobingiz yo'qmi? Ro'yxatdan o'ting</button>
                <br />
                <button type="button" onClick={() => { setMode('reset'); setError(''); }} className="text-slate-400 hover:text-slate-600 cursor-pointer">Parolni unutdingizmi?</button>
              </>
            )}
            {mode !== 'login' && (
              <button type="button" onClick={() => { setMode('login'); setError(''); setInfo(''); }} className="text-blue-600 font-semibold cursor-pointer">← Kirish sahifasiga qaytish</button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

function CloudGate({ children }) {
  const [user, setUser] = useState(undefined); // undefined = hali tekshirilmoqda

  useEffect(() => onAuthStateChanged(auth, (u) => setUser(u)), []);

  if (user === undefined) return <Splash />;
  if (!user) return <AuthScreen />;

  return (
    <AuthContext.Provider value={{ user, cloud: true, signOut: () => fbSignOut(auth) }}>
      {/* key: boshqa hisobga o'tilganda hamma holat nol'dan boshlanadi */}
      <React.Fragment key={user.uid}>{children}</React.Fragment>
    </AuthContext.Provider>
  );
}

export default function AuthGate({ children }) {
  if (!isCloudEnabled) {
    return <AuthContext.Provider value={{ user: null, cloud: false, signOut: () => {} }}>{children}</AuthContext.Provider>;
  }
  return <CloudGate>{children}</CloudGate>;
}

export { Splash };
