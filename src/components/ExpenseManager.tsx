import React, { useState } from 'react';
import { Expense } from '../types';
import { Wallet, Search, Plus, Check, DollarSign } from 'lucide-react';

interface ExpenseProps {
  expenses: Expense[];
  onAddExpense: (e: Omit<Expense, 'id' | 'status'>) => void;
  currencySymbol: string;
}

export default function ExpenseManager({ expenses, onAddExpense, currencySymbol }: ExpenseProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [eCategory, setECategory] = useState('Utilities');
  const [eAmount, setEAmount] = useState('');
  const [eDesc, setEDesc] = useState('');
  const [ePMethod, setEPMethod] = useState('Card');

  const filtered = expenses.filter(e => 
    e.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
    e.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!eAmount) return;
    onAddExpense({
      category: eCategory,
      amount: parseFloat(eAmount) || 0,
      date: new Date().toISOString(),
      description: eDesc || `Logged operational expense: ${eCategory}`,
      paymentMethod: ePMethod
    });
    setEAmount('');
    setEDesc('');
    setEPMethod('Card');
  };

  const totalExpenseVal = expenses.reduce((sum, e) => sum + e.amount, 0);

  return (
    <div id="expense-ledger" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      
      {/* 8 columns ledger (table / log list) */}
      <div className="lg:col-span-8 space-y-4">
        
        {/* Tracker stats summary bar */}
        <div className="bg-white p-4 rounded-xl border border-gray-150 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[9px] text-gray-400 font-bold uppercase tracking-widest block">Total Logged Overhead Ledger</span>
            <span className="text-xl font-mono font-extrabold text-red-600 mt-1 block">-{currencySymbol}{totalExpenseVal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
          </div>

          <div className="relative w-72">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-gray-400" />
            <input
              type="text"
              placeholder="Filter ledger costs by text..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 border border-gray-300 rounded-lg text-xs"
            />
          </div>
        </div>

        {/* Ledger logs */}
        <div className="bg-white rounded-xl border border-gray-150 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left font-sans text-xs">
              <thead>
                <tr className="bg-gray-50 text-gray-500 text-[10px] uppercase font-bold tracking-wider border-b border-gray-100">
                  <th className="p-3">Category</th>
                  <th className="p-3">Description</th>
                  <th className="p-3">Date</th>
                  <th className="p-3">settlement</th>
                  <th className="p-3 text-right">Amount</th>
                  <th className="p-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map(e => (
                  <tr key={e.id} className="hover:bg-gray-50 transition-colors">
                    <td className="p-3 font-semibold text-gray-900">{e.category}</td>
                    <td className="p-3 text-gray-500 max-w-sm truncate">{e.description}</td>
                    <td className="p-3 text-gray-400">{new Date(e.date).toLocaleDateString()}</td>
                    <td className="p-3 text-gray-400 font-medium font-sans">{e.paymentMethod}</td>
                    <td className="p-3 text-right font-mono font-extrabold text-red-600">
                      -{currencySymbol}{e.amount.toFixed(2)}
                    </td>
                    <td className="p-3 text-center">
                      <span className={`px-2 py-0.5 rounded-md text-[9px] font-bold uppercase ${
                        e.status === 'Approved' ? 'bg-emerald-50 text-emerald-700' : 'bg-yellow-50 text-yellow-800'
                      }`}>
                        {e.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </div>

      {/* 4 columns add expense Form */}
      <div className="lg:col-span-4">
        <div className="bg-white p-5 rounded-xl border border-gray-150 shadow-xs space-y-4">
          <div className="flex items-center gap-1.5 text-sm font-bold text-gray-900 border-b border-gray-100 pb-2 uppercase text-center justify-center">
            <Wallet className="h-4 w-4" /> Book Operational Costs
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wide block">Cost Category</label>
              <select
                value={eCategory}
                onChange={e => setECategory(e.target.value)}
                className="mt-1 w-full p-2 bg-gray-50 border border-gray-300 rounded-lg text-xs font-semibold text-gray-800 focus:outline-hidden"
              >
                <option value="Rent">Rent / Lease Space</option>
                <option value="Utilities">Utilities Grid</option>
                <option value="Packaging">Commercial packaging Bags</option>
                <option value="Logistics">Courier courier / Delivery</option>
                <option value="Salaries">Employee Petty Salaries</option>
                <option value="Other">Other Miscellaneous</option>
              </select>
            </div>

            <div>
              <label className="text-[10px] text-[#111827] font-bold uppercase tracking-wide block">Expense Amount ($) *</label>
              <div className="relative mt-1">
                <span className="absolute left-2.5 top-1.5 text-xs text-gray-400 font-mono">{currencySymbol}</span>
                <input
                  required
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={eAmount}
                  onChange={e => setEAmount(e.target.value)}
                  className="w-full pl-6 pr-2 py-2 bg-gray-50 border border-gray-300 rounded-lg text-xs font-mono text-red-600 font-bold"
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wide block">Overhead settlement Pathway</label>
              <select
                value={ePMethod}
                onChange={e => setEPMethod(e.target.value)}
                className="mt-1 w-full p-2 bg-gray-50 border border-gray-300 rounded-lg text-xs text-gray-700 font-semibold"
              >
                <option value="Card">Business Card Account</option>
                <option value="Cash">Cash Drawer</option>
                <option value="Wire Transfer">Corporate wire transfer</option>
              </select>
            </div>

            <div>
              <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wide block">Brief descriptive reason</label>
              <textarea
                rows={2}
                placeholder="Details of the booking..."
                value={eDesc}
                onChange={e => setEDesc(e.target.value)}
                className="mt-1 w-full p-2 bg-gray-50 border border-gray-300 rounded-lg text-xs"
              />
            </div>

            <button
              type="submit"
              className="mt-4 w-full py-2.5 bg-red-620 hover:bg-red-700 bg-red-600 text-white font-extrabold text-xs uppercase tracking-wider rounded-lg transition flex items-center justify-center gap-1 cursor-pointer"
            >
              <Check className="h-4 w-4" /> Book Expense Entry
            </button>
          </form>
        </div>
      </div>

    </div>
  );
}
