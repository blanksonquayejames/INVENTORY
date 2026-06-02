import React, { useState } from 'react';
import { Customer } from '../types';
import { User, Plus, Search, Mail, Phone, Award, Sparkles, Check } from 'lucide-react';
import { motion } from 'motion/react';

interface CustomerProps {
  customers: Customer[];
  onAddCustomer: (customer: Omit<Customer, 'id' | 'loyaltyPoints' | 'totalSpent'>) => void;
}

export default function CustomerManager({ customers, onAddCustomer }: CustomerProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [cName, setCName] = useState('');
  const [cEmail, setCEmail] = useState('');
  const [cPhone, setCPhone] = useState('');
  const [cTier, setCTier] = useState<'Bronze' | 'Silver' | 'Gold' | 'VIP'>('Bronze');

  const filtered = customers.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.phone.includes(searchTerm)
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cName) return;
    onAddCustomer({
      name: cName,
      email: cEmail || `${cName.toLowerCase().replace(/\s/g, '')}@example-retail.com`,
      phone: cPhone || '+1 (555) 000-0000',
      tier: cTier
    });
    setCName('');
    setCEmail('');
    setCPhone('');
    setCTier('Bronze');
    setShowAddForm(false);
  };

  return (
    <div id="customer-crm-module" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      
      {/* List CRM (7/12 cols) */}
      <div className="lg:col-span-8 space-y-4">
        
        {/* CRM search */}
        <div className="bg-white p-4 rounded-xl border border-gray-150 shadow-xs flex flex-col sm:flex-row gap-3 items-center justify-between">
          <div className="relative flex-grow w-full">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search customers log by name, email, or loyalty multiplier tier..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-hidden focus:ring-2 focus:ring-blue-600 text-gray-800"
            />
          </div>

          <button
            onClick={() => setShowAddForm(prev => !prev)}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold uppercase tracking-wider rounded-lg flex items-center gap-1 transition shadow-xs cursor-pointer"
          >
            <Plus className="h-4 w-4" /> Enrole Customer
          </button>
        </div>

        {/* CRM grid cards elements */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.length === 0 ? (
            <div className="bg-white col-span-2 py-16 text-center text-gray-400 rounded-xl border border-gray-150">
              <span className="text-3xl mb-1.5 block">👥</span>
              No customized profiles logged in database buffer.
            </div>
          ) : (
            filtered.map(c => {
              const tierColors = {
                Bronze: 'bg-amber-400/10 text-amber-800 border-amber-200',
                Silver: 'bg-slate-300/20 text-slate-700 border-slate-300',
                Gold: 'bg-yellow-405/10 text-yellow-800 border-yellow-300',
                VIP: 'bg-purple-100 text-purple-800 border-purple-200 ring-1 ring-purple-400'
              };

              return (
                <div key={c.id} className="p-4 bg-white rounded-xl border border-gray-200 hover:border-gray-300 hover:shadow-2xs transition-all relative">
                  
                  {/* TIER BADGE */}
                  <span className={`absolute top-4 right-4 px-2 py-0.5 rounded-md text-[9px] font-extrabold uppercase border ${tierColors[c.tier]}`}>
                    {c.tier} Client
                  </span>

                  <div className="flex items-center space-x-3 border-b border-gray-100 pb-3 mb-3">
                    <span className="text-3xl bg-gray-50 p-2 rounded-lg">👤</span>
                    <div>
                      <h4 className="font-bold text-gray-900 text-sm leading-tight">{c.name}</h4>
                      <p className="text-[10px] text-gray-400 mt-0.5">Account ID: {c.id}</p>
                    </div>
                  </div>

                  <div className="space-y-2 text-xs text-gray-500">
                    <div className="flex items-center gap-1.5 font-sans">
                      <Mail className="h-3.5 w-3.5 text-gray-400" />
                      <span>{c.email}</span>
                    </div>
                    <div className="flex items-center gap-1.5 font-sans">
                      <Phone className="h-3.5 w-3.5 text-gray-400" />
                      <span>{c.phone}</span>
                    </div>

                    {/* CRM point markers */}
                    <div className="pt-2 border-t border-gray-50 grid grid-cols-2 gap-2 mt-2 leading-relaxed">
                      <div>
                        <span className="text-[9px] text-gray-400 uppercase tracking-widest font-bold block">Loyalty Points</span>
                        <div className="flex items-center gap-1 mt-0.5 font-bold text-gray-900">
                          <Sparkles className="h-3.5 w-3.5 text-yellow-500" />
                          <span>{c.loyaltyPoints} pts</span>
                        </div>
                      </div>

                      <div>
                        <span className="text-[9px] text-gray-400 uppercase tracking-widest font-bold block">Gross Spendings</span>
                        <span className="text-xs font-mono font-extrabold text-blue-600 mt-0.5 block">${c.totalSpent.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>

                </div>
              );
            })
          )}
        </div>

      </div>

      {/* CRM ADD FORM (4/12 cols) */}
      <div className="lg:col-span-4">
        <div className="bg-white p-5 rounded-xl border border-gray-150 shadow-xs h-fit space-y-4">
          <div className="border-b border-gray-100 pb-2 flex items-center gap-1 text-sm font-bold text-gray-900 uppercase">
            <User className="h-4 w-4" /> Client Profiling Portal
          </div>
          
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wide block">Customer Full Name *</label>
              <input
                required
                type="text"
                placeholder="e.g. Sophia Sterling..."
                value={cName}
                onChange={e => setCName(e.target.value)}
                className="mt-1 w-full p-2 bg-gray-50 border border-gray-300 rounded-lg text-xs leading-5 focus:outline-hidden text-gray-800"
              />
            </div>

            <div>
              <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wide block">Email Address</label>
              <input
                type="email"
                placeholder="e.g. sophia@example.com"
                value={cEmail}
                onChange={e => setCEmail(e.target.value)}
                className="mt-1 w-full p-2 bg-gray-50 border border-gray-300 rounded-lg text-xs leading-5 focus:outline-hidden text-gray-800"
              />
            </div>

            <div>
              <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wide block">Phone / Tel</label>
              <input
                type="text"
                placeholder="e.g. +1 (555) 123-4567"
                value={cPhone}
                onChange={e => setCPhone(e.target.value)}
                className="mt-1 w-full p-2 bg-gray-50 border border-gray-300 rounded-lg text-xs leading-5 focus:outline-hidden text-gray-800 font-mono"
              />
            </div>

            <div>
              <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wide block">CRM Loyalty Class Tier</label>
              <select
                value={cTier}
                onChange={e => setCTier(e.target.value as any)}
                className="mt-1 w-full p-2 bg-gray-50 border border-gray-300 rounded-lg text-xs font-semibold text-gray-700 focus:outline-hidden"
              >
                <option value="Bronze">Bronze (Base class)</option>
                <option value="Silver">Silver (+5% markup multi-tickets)</option>
                <option value="Gold">Gold (+10% points acceleration)</option>
                <option value="VIP">VIP Elite Multiplier</option>
              </select>
            </div>

            <button
              type="submit"
              className="mt-4 w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs uppercase tracking-wider rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Check className="h-4 w-4" /> Enroll Client CRM Record
            </button>
          </form>

        </div>
      </div>

    </div>
  );
}
