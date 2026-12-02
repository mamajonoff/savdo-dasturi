/**
 * Firebase sozlamalari.
 *
 * Firebase Console → Project settings (⚙) → General → "Your apps" → Web app →
 * "SDK setup and configuration" → Config bo'limidagi qiymatlarni shu yerga qo'ying.
 *
 * Bu qiymatlar maxfiy EMAS (Firebase web konfiguratsiyasi ochiq bo'lishi uchun mo'ljallangan);
 * ma'lumotlarni firestore.rules qoidalari himoya qiladi.
 *
 * apiKey "YOUR_" bilan boshlansa, dastur eski (faqat brauzerda saqlaydigan) rejimda ishlaydi.
 */
export const firebaseConfig = {
  apiKey: 'YOUR_API_KEY',
  authDomain: 'YOUR_PROJECT_ID.firebaseapp.com',
  projectId: 'YOUR_PROJECT_ID',
  storageBucket: 'YOUR_PROJECT_ID.firebasestorage.app',
  messagingSenderId: 'YOUR_SENDER_ID',
  appId: 'YOUR_APP_ID',
};
