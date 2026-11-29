import React, { useState } from 'react';
import { StatCard, Segmented } from '../components/ui';
import { fmt } from '../utils';
import { HandCoins, Users as UsersIcon } from 'lucide-react';
import { Truck, Plus, Search, Phone, MapPin, Edit2, Trash2, X } from 'lucide-react';

export default function Taminotchilar({ suppliers, setSuppliers }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState(null);
  const [formData, setFormData] = useState({ name: '', phone: '', address: '' });

  const handleOpenModal = (sup = null) => {
    if (sup) {
      setEditingSupplier(sup);
      setFormData({ name: sup.name, phone: sup.phone || '', address: sup.address || '' });
    } else {
      setEditingSupplier(null);
      setFormData({ name: '', phone: '', address: '' });
    }
    setIsModalOpen(true);
  };

  const handleSaveSupplier = (e) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    if (editingSupplier) {
      setSuppliers(suppliers.map(s => 
        s.id === editingSupplier.id 
          ? { ...s, name: formData.name, phone: formData.phone, address: formData.address }
          : s
      ));
    } else {
      const newSup = {
        id: Date.now(),
        name: formData.name,
        phone: formData.phone,
        address: formData.address,
        balance: 0,
        hasOperations: false
      };
      setSuppliers([...suppliers, newSup]);
    }

    setIsModalOpen(false);
  };

  const handleDeleteSupplier = (sup) => {
    if (sup.balance !== 0 || sup.hasOperations) {
      alert("Diqqat! Bu ta'minotchi bilan oldin operatsiya amalga oshirilgan yoki uning balansida qarzdorlik mavjud. Uni o'chirib bo'lmaydi!");
      return;
    }

    if (confirm(`"${sup.name}" ni o'chirishni tasdiqlaysizmi?`)) {
      setSuppliers(suppliers.filter(s => s.id !== sup.id));
    }
  };

  const [debtFilter, setDebtFilter] = useState('all');
  const totalDebt = suppliers.reduce((a, x) => a + Math.max(0, x.balance || 0), 0);
  const debtCount = suppliers.filter(x => x.balance > 0).length;
  const filteredSuppliers = suppliers.filter(x => debtFilter === 'all' || x.balance > 0).filter(s => 
    s.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    (s.phone && s.phone.includes(searchQuery))
  );

  return (
    <div className="space-y-4">
      
      <div className="flex items-center justify-between bg-white border border-slate-200 p-4 rounded-2xl shadow-sm">
        <div>
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <Truck className="w-5 h-5 text-blue-600" />
            Ta'minotchilar Bazasi
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">Jami ta'minotchilar: <span className="font-bold text-slate-700">{suppliers.length} ta</span></p>
        </div>

        <button
          onClick={() => handleOpenModal()}
          className="bg-blue-600 hover:bg-blue-700 text-white px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-md shadow-blue-500/20 transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Yangi ta'minotchi
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <StatCard label="Umumiy qarzimiz" value={fmt(totalDebt)} suffix="UZS" icon={HandCoins} tone="red" />
        <StatCard label="Qarzimiz bor" value={fmt(debtCount)} suffix="ta" icon={UsersIcon} tone="amber" hint={`Jami ${suppliers.length} tadan`} />
      </div>

      <div className="relative">
        <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
        <input 
          type="text"
          placeholder="Ta'minotchi nomi yoki telefon raqami bo'yicha qidirish..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500 shadow-sm transition"
        />
      </div>

      <Segmented value={debtFilter} onChange={setDebtFilter} options={[{ id: 'all', label: 'Hammasi', count: suppliers.length }, { id: 'debt', label: 'Qarzdorlar', count: debtCount }]} />

      <div className="space-y-2.5">
        {filteredSuppliers.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-slate-400 text-sm">
            Hech qanday ta'minotchi topilmadi.
          </div>
        ) : (
          filteredSuppliers.map((sup) => (
            <div key={sup.id} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex items-center justify-between gap-3">
              
              <div className="flex-1 min-w-0 space-y-1.5">
                <h3 className="font-bold text-slate-800 text-base truncate">{sup.name}</h3>
                
                <div className="flex flex-col items-start gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`text-xs font-semibold ${sup.balance > 0 ? 'text-rose-600' : sup.balance < 0 ? 'text-emerald-600' : 'text-slate-500'}`}>
                      Qarzimiz: {sup.balance ? `${Number(sup.balance).toLocaleString()} UZS` : "0 UZS"}
                    </span>

                    {sup.address && (
                      <span className="text-[10px] bg-slate-100 text-slate-500 px-2 py-0.5 rounded-md flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        {sup.address}
                      </span>
                    )}
                  </div>
                  
                  {sup.phone && (
                    <a 
                      href={`tel:${sup.phone}`}
                      className="inline-flex items-center gap-1.5 bg-blue-50 text-blue-600 hover:bg-blue-100 px-2.5 py-1 rounded-lg text-xs font-medium transition cursor-pointer"
                      title="Qo'ng'iroq qilish"
                    >
                      <Phone className="w-3 h-3" />
                      {sup.phone}
                    </a>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1 bg-slate-50 p-1 rounded-xl border border-slate-100 shrink-0 self-start">
                <button
                  onClick={() => handleOpenModal(sup)}
                  className="p-1.5 text-slate-600 hover:text-blue-600 hover:bg-white rounded-lg transition cursor-pointer"
                  title="Tahrirlash"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDeleteSupplier(sup)}
                  className="p-1.5 text-slate-600 hover:text-rose-600 hover:bg-white rounded-lg transition cursor-pointer"
                  title="O'chirish"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

            </div>
          ))
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-800 text-lg">
                {editingSupplier ? "Ta'minotchi ma'lumotlarini tahrirlash" : "Yangi ta'minotchi qo'shish"}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="p-1 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSupplier} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Ta'minotchi Nomi / MCHJ</label>
                <input 
                  type="text"
                  required
                  placeholder="Masalan: Grand Qurilish MCHJ"
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Telefon Raqami</label>
                <input 
                  type="text"
                  placeholder="+998 90 123 45 67"
                  value={formData.phone}
                  onChange={(e) => setFormData({...formData, phone: e.target.value})}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Manzili (Ixtiyoriy)</label>
                <input 
                  type="text"
                  placeholder="Masalan: Toshkent sh."
                  value={formData.address}
                  onChange={(e) => setFormData({...formData, address: e.target.value})}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer">Bekor qilish</button>
                <button type="submit" className="px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-500/20 cursor-pointer">Saqlash</button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}