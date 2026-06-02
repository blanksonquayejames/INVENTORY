import React, { useState } from 'react';
import { Supplier } from '../types';
import { Layers, Search, Phone, Mail, User, Plus, Check } from 'lucide-react';

interface SupplierProps {
  suppliers: Supplier[];
  onAddSupplier: (s: Omit<Supplier, 'id'>) => void;
}

export default function SupplierManager({ suppliers, onAddSupplier }: SupplierProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [sName, setSName] = useState('');
  const [sContact, setSContact] = useState('');
  const [sEmail, setSEmail] = useState('');
  const [sPhone, setSPhone] = useState('');
  const [sCat, setSCat] = useState('Beverages');

  const filtered = suppliers.filter(s => 
    s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.contactPerson.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sName) return;
    onAddSupplier({
      name: sName,
      contactPerson: sContact || 'Representative Person',
      email: sEmail || 'supply@portal.com',
      phone: sPhone || '(800) 000-0000',
      category: sCat,
      status: 'Active'
    });
    setSName('');
    setSContact('');
    setSEmail('');
    setSPhone('');
    setSCat('Beverages');
  };

  return (
    <div id="supplier-management" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      
      {/* 8 Columns List */}
      <div className="lg:col-span-8 space-y-4">
        
        {/* Search */}
        <div className="bg-white p-4 rounded-xl border border-gray-150 shadow-xs flex items-center justify-between">
          <div className="relative flex-grow max-w-xl">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search wholesale operators profiles..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-hidden text-gray-800"
            />
          </div>
        </div>

        {/* Suppliers cards list */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map(s => (
            <div key={s.id} className="p-4 bg-white rounded-xl border border-gray-150 flex flex-col justify-between hover:border-gray-300">
              <div>
                <div className="flex justify-between items-start mb-2 pb-2 border-b border-gray-50">
                  <div>
                    <h4 className="font-bold text-gray-950 text-sm">{s.name}</h4>
                    <span className="px-2 py-0.5 mt-1 bg-blue-50 text-blue-700 rounded-md text-[9px] font-extrabold uppercase inline-block">
                      {s.category} Operator
                    </span>
                  </div>
                  <span className="px-1.5 py-0.5 bg-green-50 text-green-700 rounded-md text-[9px] font-bold uppercase border border-green-205">
                    {s.status}
                  </span>
                </div>

                <div className="space-y-1.5 text-xs text-gray-500 font-sans mt-3">
                  <div className="flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5 text-gray-400" />
                    <span>Contact: {s.contactPerson}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5 text-gray-400" />
                    <span>{s.email}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-gray-400" />
                    <span>{s.phone}</span>
                  </div>
                </div>
              </div>

              {/* Action logs mock */}
              <div className="mt-4 pt-3 border-t border-gray-100 flex justify-between items-center text-[10px] text-gray-400">
                <span>Account record active</span>
                <span className="text-blue-600 font-bold hover:underline cursor-pointer">Order stock</span>
              </div>
            </div>
          ))}
        </div>

      </div>

      {/* 4 columns Add supplier Form */}
      <div className="lg:col-span-4">
        <div className="bg-white p-5 rounded-xl border border-gray-155 shadow-xs h-fit space-y-4">
          <div className="flex items-center gap-1 text-sm font-bold text-gray-900 border-b border-gray-100 pb-2 uppercase text-center justify-center">
            <Layers className="h-4 w-4" /> Add Wholesale Operator
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Company / Agency Name *</label>
              <input
                required
                type="text"
                placeholder="e.g. Apex Beverages Group..."
                value={sName}
                onChange={e => setSName(e.target.value)}
                className="mt-1 w-full p-2 bg-gray-50 border border-gray-300 rounded-lg text-xs leading-5 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Key Contact Person</label>
              <input
                type="text"
                placeholder="e.g. Timothy Cooper..."
                value={sContact}
                onChange={e => setSContact(e.target.value)}
                className="mt-1 w-full p-2 bg-gray-50 border border-gray-300 rounded-lg text-xs leading-5 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Sales phone</label>
              <input
                type="text"
                placeholder="e.g. (800) 123-5555"
                value={sPhone}
                onChange={e => setSPhone(e.target.value)}
                className="mt-1 w-full p-2 bg-gray-50 border border-gray-300 rounded-lg text-xs leading-5 focus:outline-hidden font-mono"
              />
            </div>

            <div>
              <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Key Category Supplied</label>
              <select
                value={sCat}
                onChange={e => setSCat(e.target.value)}
                className="mt-1 w-full p-2 bg-gray-50 border border-gray-300 rounded-lg text-xs font-semibold text-gray-600 focus:outline-hidden"
              >
                <option value="Beverages">Beverages</option>
                <option value="Electronics">Electronics</option>
                <option value="Pharmacy">Pharmacy</option>
                <option value="Apparel">Apparel</option>
                <option value="Groceries">Groceries</option>
              </select>
            </div>

            <button
              type="submit"
              className="mt-4 w-full py-2.5 bg-[#081225] text-white hover:bg-gray-900 font-extrabold text-xs uppercase tracking-wider rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Check className="h-4 w-4" /> Enroll Wholesale record
            </button>
          </form>
        </div>
      </div>

    </div>
  );
}
