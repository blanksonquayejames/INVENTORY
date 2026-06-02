import React, { useState } from 'react';
import { Employee, AuditLog } from '../types';
import { Shield, Clock, Plus, Key, Lock, ArrowUpRight, Check, History, LogIn, LogOut } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface EmployeeProps {
  employees: Employee[];
  selectedCashier: Employee;
  onSetCashier: (emp: Employee) => void;
  auditLogs: AuditLog[];
  onClockAction: (id: string, clockState: 'Clocked In' | 'Clocked Out') => void;
  currencySymbol: string;
}

export default function EmployeeManager({
  employees,
  selectedCashier,
  onSetCashier,
  auditLogs,
  onClockAction,
  currencySymbol
}: EmployeeProps) {
  const [pinInput, setPinInput] = useState('');
  const [pinTargetEmp, setPinTargetEmp] = useState<Employee | null>(null);
  const [pinError, setPinError] = useState(false);

  // Authenticate PIN access
  const handlePinAuthSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinTargetEmp) return;

    if (pinInput === pinTargetEmp.pinCode) {
      onSetCashier(pinTargetEmp);
      setPinInput('');
      setPinTargetEmp(null);
      setPinError(false);
      alert(`Shift successfully set to ${pinTargetEmp.name} (${pinTargetEmp.role}). Login Auth Complete.`);
    } else {
      setPinError(true);
      setPinInput('');
      setTimeout(() => setPinError(false), 800);
    }
  };

  return (
    <div id="employee-module" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      
      {/* LEFT: Core roster & shift summaries (8/12 cols) */}
      <div className="lg:col-span-8 space-y-6">
        
        {/* Active Cashier Clerk Callout banner */}
        <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <span className="text-3xl bg-blue-100 p-2 rounded-lg">🔑</span>
            <div>
              <span className="text-[10px] text-blue-600 uppercase font-black tracking-widest block">Active Terminal Clerk</span>
              <h4 className="font-extrabold text-[#081225] text-base">{selectedCashier.name}</h4>
              <p className="text-[10px] text-blue-500 font-sans mt-0.5">Role Authorization Level: <b>{selectedCashier.role}</b></p>
            </div>
          </div>

          <div className="text-right">
            <span className="text-[9px] text-blue-400 block uppercase font-bold tracking-wider">Tickets Processed</span>
            <span className="text-lg font-mono font-extrabold text-blue-700 block">{selectedCashier.salesCount} invoices</span>
          </div>
        </div>

        {/* Staff roster grid */}
        <div className="space-y-3">
          <span className="text-xs font-bold text-gray-400 uppercase tracking-wider block">Co-operator roster profiles</span>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {employees.map(emp => {
              const isActive = selectedCashier.id === emp.id;
              const isClockedIn = emp.status === 'Clocked In';

              return (
                <div 
                  key={emp.id} 
                  className={`p-4 bg-white border rounded-xl relative flex flex-col justify-between transition-all ${
                    isActive 
                      ? 'border-blue-500 shadow-xs ring-1 ring-blue-500' 
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div>
                    {/* Role badge */}
                    <span className="absolute top-4 right-4 px-2 py-0.5 rounded-md text-[8px] font-extrabold uppercase bg-gray-100 text-gray-700">
                      {emp.role}
                    </span>

                    <div className="flex items-center space-x-3 mb-3 border-b border-gray-50 pb-2.5">
                      <span className="text-2xl bg-gray-50 p-2 rounded-lg">👤</span>
                      <div>
                        <h4 className="font-bold text-gray-900 text-sm">{emp.name}</h4>
                        <span className="text-[10px] text-gray-400 block uppercase">PIN code: {emp.pinCode}</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[10px] mt-2 mb-2 leading-relaxed">
                      <div>
                        <span className="text-gray-400 block">System Register Count:</span>
                        <span className="font-bold text-gray-700">{emp.salesCount} tickets</span>
                      </div>
                      <div>
                        <span className="text-gray-400 block">Total Sales value:</span>
                        <span className="font-semibold text-gray-800 font-mono">{currencySymbol}{emp.totalSales.toFixed(0)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Actions toolbar */}
                  <div className="pt-3 border-t border-gray-100 flex justify-between items-center mt-3">
                    <button
                      type="button"
                      onClick={() => onClockAction(emp.id, isClockedIn ? 'Clocked Out' : 'Clocked In')}
                      className={`px-3 py-1.5 rounded-lg font-bold text-[10px] uppercase flex items-center gap-1 transition-colors ${
                        isClockedIn 
                          ? 'bg-red-50 text-red-600 hover:bg-red-100' 
                          : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                      }`}
                    >
                      {isClockedIn ? (
                        <><LogOut className="h-3 w-3" /> Shift logout (Clock Out)</>
                      ) : (
                        <><LogIn className="h-3 w-3" /> Shift login (Clock In)</>
                      )}
                    </button>

                    {!isActive && (
                      <button
                        onClick={() => setPinTargetEmp(emp)}
                        className="px-3 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-bold text-[10px] uppercase flex items-center gap-1"
                      >
                        <Key className="h-3 w-3" /> Login Shift
                      </button>
                    )}

                    {isActive && (
                      <span className="px-2.5 py-1 bg-blue-50 text-blue-700 text-[9px] font-bold uppercase rounded-md tracking-wider border border-blue-105 select-none animate-pulse-slow">
                        Active Cashier
                      </span>
                    )}

                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>

      {/* RIGHT: Shift Log Audit (4/12 cols) */}
      <div className="lg:col-span-4 h-full">
        <div className="bg-white p-5 rounded-xl border border-gray-150 shadow-xs space-y-4">
          <div className="border-b border-gray-100 pb-2 flex items-center gap-1.5 text-xs font-bold text-gray-900 uppercase">
            <History className="h-4 w-4" /> System Audit Trail logs
          </div>

          <div id="shift-logs-container" className="space-y-3 overflow-y-auto max-h-96 pr-0.5">
            {auditLogs.slice(0, 7).map(log => (
              <div key={log.id} className="p-2.5 bg-gray-50 border border-gray-100 rounded-lg text-xxs space-y-1">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-gray-800 uppercase tracking-wider">{log.module}</span>
                  <span className="text-[9px] text-gray-450 font-mono">{new Date(log.timestamp).toLocaleTimeString()}</span>
                </div>
                <p className="text-gray-600 font-sans mt-0.5 leading-snug">{log.action}</p>
                <div className="flex justify-between items-center text-[9px] text-gray-400">
                  <span>Authorized: {log.user} ({log.role})</span>
                  <span className={`px-1.5 py-0.5 rounded-sm font-semibold uppercase ${
                    log.status === 'Success' ? 'text-green-700 bg-green-50' : 'text-amber-700 bg-amber-50'
                  }`}>{log.status}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* SECURE Shift PIN SWITCH MODAL OVERLAY */}
      <AnimatePresence>
        {pinTargetEmp && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white text-gray-800 p-6 rounded-2xl max-w-sm w-full border border-gray-200 shadow-2xl space-y-4"
            >
              <div className="text-center space-y-1.5">
                <div className="mx-auto h-12 w-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Lock className="h-6 w-6" />
                </div>
                <h4 className="text-base font-bold text-gray-900 tracking-tight">Clerk Access Authentication</h4>
                <p className="text-xs text-gray-400">Enter access PIN code for <b>{pinTargetEmp.name}</b></p>
                <p className="text-[10px] font-mono text-gray-400 mt-0.5 opacity-55">Roster Tip (Demo Mode): {pinTargetEmp.pinCode}</p>
              </div>

              <form onSubmit={handlePinAuthSubmit} className="space-y-4">
                <input
                  required
                  type="password"
                  placeholder="••••"
                  maxLength={4}
                  value={pinInput}
                  onChange={e => setPinInput(e.target.value.replace(/\D/g, ''))}
                  className={`w-full tracking-widest text-center text-lg font-bold p-2.5 bg-gray-50 border rounded-xl focus:outline-hidden text-gray-800 ${
                    pinError ? 'border-red-500 bg-red-105 animate-shake' : 'border-gray-200'
                  }`}
                />

                {pinError && (
                  <p className="text-center text-[10px] text-red-500 font-bold max-w-sm">Incorrect Pin. Try authentication again.</p>
                )}

                <div className="grid grid-cols-2 gap-3 pt-2 text-center text-xs">
                  <button
                    type="button"
                    onClick={() => { setPinTargetEmp(null); setPinInput(''); }}
                    className="py-2 border border-gray-300 hover:bg-gray-50 rounded-xl transition"
                  >
                    Cancel Action
                  </button>
                  <button
                    type="submit"
                    className="py-2 bg-blue-600 hover:bg-blue-700 text-white font-extrabold uppercase rounded-xl transition shadow-xs flex items-center justify-center gap-1 cursor-pointer"
                  >
                    Verify Passcode
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
