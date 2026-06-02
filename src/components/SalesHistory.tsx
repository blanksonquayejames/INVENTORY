import React, { useState } from 'react';
import { Sale, Product } from '../types';
import { Search, RotateCcw, Printer, FileText, Filter, Calendar, CreditCard, ChevronRight, User } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface SalesHistoryProps {
  sales: Sale[];
  products: Product[];
  onRefundSale: (id: string) => void;
  currencySymbol: string;
}

export default function SalesHistory({
  sales,
  products,
  onRefundSale,
  currencySymbol
}: SalesHistoryProps) {
  // Filters state
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPayment, setSelectedPayment] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  
  // Selected Sale for detail side overlay
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null);

  // Filtered sales
  const filteredSales = sales.filter(s => {
    const code = searchTerm.toLowerCase();
    const matchSearch = s.invoiceNumber.toLowerCase().includes(code) ||
                        (s.customerName && s.customerName.toLowerCase().includes(code)) ||
                        s.cashierName.toLowerCase().includes(code);
    
    const matchPayment = selectedPayment === 'All' || s.paymentMethod === selectedPayment;
    const matchStatus = selectedStatus === 'All' || s.status === selectedStatus;

    return matchSearch && matchPayment && matchStatus;
  });

  return (
    <div id="sales-history-module" className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full max-h-[85vh]">
      
      {/* LEFT COLUMN: Search & List (7/12 cols) */}
      <div className="lg:col-span-7 flex flex-col space-y-4 h-full overflow-hidden">
        
        {/* Filters Top Header panel */}
        <div className="bg-white p-4 rounded-xl border border-gray-150 shadow-xs flex flex-col sm:flex-row gap-3 items-center justify-between">
          <div className="relative flex-grow w-full">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search invoices by customer name, cashier name or code..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-hidden focus:ring-2 focus:ring-blue-600 text-gray-800"
            />
          </div>

          <div className="flex gap-2 w-full sm:w-auto">
            <select
              value={selectedPayment}
              onChange={e => setSelectedPayment(e.target.value)}
              className="px-3 py-2 bg-white border border-gray-300 rounded-lg text-xs font-semibold text-gray-700"
            >
              <option value="All">All Payments</option>
              <option value="Cash">Cash</option>
              <option value="Card">Card</option>
              <option value="Mobile Money">Mobile Money</option>
              <option value="Split">Split</option>
            </select>

            <select
              value={selectedStatus}
              onChange={e => setSelectedStatus(e.target.value)}
              className="px-3 py-2 bg-white border border-gray-300 rounded-lg text-xs font-semibold text-gray-700"
            >
              <option value="All">All Statuses</option>
              <option value="Completed">Completed</option>
              <option value="Refunded">Refunded</option>
            </select>
          </div>
        </div>

        {/* Sales Timeline list container */}
        <div className="flex-grow overflow-y-auto pr-1 space-y-3">
          {filteredSales.length === 0 ? (
            <div className="bg-white py-16 text-center text-gray-400 rounded-xl border border-gray-150 flex flex-col items-center justify-center p-6">
              <span className="text-4xl mb-2">📜</span>
              <p className="text-xs font-semibold text-gray-700">No transactions match active filter configurations.</p>
            </div>
          ) : (
            filteredSales.map(sale => {
              const isRefunded = sale.status === 'Refunded';
              const isSelected = selectedSale?.id === sale.id;

              return (
                <div
                  key={sale.id}
                  onClick={() => setSelectedSale(sale)}
                  className={`p-4 rounded-xl border transition-all cursor-pointer bg-white flex items-center justify-between hover:shadow-xs hover:border-gray-300 ${
                    isSelected ? 'border-blue-500 ring-1 ring-blue-500' : 'border-gray-200'
                  }`}
                >
                  <div className="flex items-center space-x-3.5 min-w-0 pr-4">
                    <div className={`p-2.5 rounded-lg ${
                      isRefunded ? 'bg-red-50 text-red-600' : 'bg-gray-100 text-gray-700'
                    }`}>
                      <FileText className="h-5 w-5" />
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center space-x-2">
                        <span className="font-mono font-bold text-gray-900 text-sm">{sale.invoiceNumber}</span>
                        {sale.localOnly && (
                          <span className="bg-yellow-100 text-yellow-800 text-[8px] px-1 rounded-sm font-bold animate-pulse-slow">OFFLINE QUEUE</span>
                        )}
                      </div>
                      
                      <div className="flex items-center gap-1.5 text-[10px] text-gray-400 font-sans mt-0.5 truncate">
                        <span className="font-semibold text-gray-500">{new Date(sale.date).toLocaleString()}</span>
                        <span>•</span>
                        <span>Cashier: {sale.cashierName}</span>
                      </div>

                      {sale.customerName && (
                        <div className="flex items-center gap-1 mt-1 text-[10px] text-blue-600 font-medium font-sans">
                          <User className="h-3 w-3" />
                          <span>Customer: {sale.customerName}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="text-right flex items-center space-x-3 whitespace-nowrap">
                    <div>
                      <span className={`text-[#081225] font-mono font-extrabold text-sm block ${isRefunded ? 'line-through text-gray-400' : ''}`}>
                        {currencySymbol}{sale.total.toFixed(2)}
                      </span>
                      <span className={`px-2 py-0.5 rounded-md text-[9px] font-extrabold uppercase mt-1 inline-block ${
                        isRefunded 
                          ? 'bg-red-50 text-red-650 border border-red-200' 
                          : 'bg-green-50 text-green-700 border border-green-200'
                      }`}>
                        {sale.status}
                      </span>
                    </div>
                    <ChevronRight className="h-4 w-4 text-gray-300" />
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* RIGHT COLUMN: Detail Inspector & Receipts Reprint (5/12 cols) */}
      <div className="lg:col-span-5 h-full max-h-[85vh] flex flex-col">
        {selectedSale ? (
          <div className="bg-white p-5 rounded-xl border border-gray-150 shadow-sm flex flex-col justify-between h-full overflow-hidden">
            <div className="overflow-y-auto space-y-4">
              
              {/* Overlay header */}
              <div className="flex justify-between items-start border-b border-gray-100 pb-3">
                <div>
                  <h4 className="text-sm font-bold text-gray-900 flex items-center gap-1.5">
                    Invoice Details Panel
                  </h4>
                  <span className="text-[10px] text-gray-400 font-mono">Invoice Number: {selectedSale.invoiceNumber}</span>
                </div>
                <button 
                  onClick={() => setSelectedSale(null)}
                  className="text-xs font-bold text-gray-400 hover:text-black hover:bg-gray-100 px-1.5 py-0.5 rounded-md"
                >
                  ✕ Close
                </button>
              </div>

              {/* Status banner */}
              {selectedSale.status === 'Refunded' ? (
                <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded-xl text-xs flex items-center gap-2">
                  <RotateCcw className="h-4 w-4" />
                  <span>This transaction has been refunded. Inventory logs restored.</span>
                </div>
              ) : (
                <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
                  <Printer className="h-4 w-4" />
                  <span>Transaction complete. Settled via {selectedSale.paymentMethod}.</span>
                </div>
              )}

              {/* Scrollable Mini Receipt list of items */}
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Billed Items</span>
                {selectedSale.items.map((item, idx) => (
                  <div key={idx} className="p-2.5 bg-gray-50 border border-gray-100 rounded-lg flex justify-between items-center text-xs">
                    <div>
                      <h5 className="font-semibold text-gray-800">{item.name}</h5>
                      <span className="text-[10px] text-gray-400 font-mono font-normal">Qty: {item.quantity} x {currencySymbol}{item.price.toFixed(2)}</span>
                    </div>

                    <div className="text-right">
                      <span className="font-mono font-bold text-gray-900">{currencySymbol}{item.total.toFixed(2)}</span>
                      {item.discountPercentage > 0 && (
                        <span className="text-[9px] text-red-500 block">-{item.discountPercentage}% applied</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Pricing breakdown summary */}
              <div className="space-y-1.5 border-t border-b border-gray-150 py-3 text-xs leading-relaxed font-sans">
                <div className="flex justify-between items-center text-gray-500">
                  <span>Gross Subtotal</span>
                  <span className="font-mono">{currencySymbol}{selectedSale.subtotal.toFixed(2)}</span>
                </div>
                {selectedSale.discount > 0 && (
                  <div className="flex justify-between items-center text-red-500">
                    <span>Invoice Level Discount</span>
                    <span className="font-mono">-{currencySymbol}{selectedSale.discount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between items-center text-gray-500">
                  <span>Sales Tax</span>
                  <span className="font-mono">{currencySymbol}{selectedSale.tax.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center font-extrabold text-[#081225] pt-1">
                  <span>FINAL TOTAL INVOICE</span>
                  <span className="font-mono text-base">{currencySymbol}{selectedSale.total.toFixed(2)}</span>
                </div>
              </div>

              {/* Splitting Details */}
              {selectedSale.paymentMethod === 'Split' && selectedSale.paymentBreakdown && (
                <div className="p-3 bg-gray-50 rounded-lg border border-gray-150 space-y-1 text-xs">
                  <span className="text-[10px] font-bold text-gray-400 uppercase block tracking-wider">Settlement split detail:</span>
                  <div className="grid grid-cols-3 gap-2 font-mono text-[10px]">
                    <div>Cash: {currencySymbol}{selectedSale.paymentBreakdown.cash?.toFixed(2) || '0.00'}</div>
                    <div>Card: {currencySymbol}{selectedSale.paymentBreakdown.card?.toFixed(2) || '0.00'}</div>
                    <div>M-Money: {currencySymbol}{selectedSale.paymentBreakdown.mobileMoney?.toFixed(2) || '0.00'}</div>
                  </div>
                </div>
              )}

            </div>

            {/* Print/Refund Action Bar */}
            <div className="space-y-2 pt-4 border-t border-gray-150">
              
              <button
                onClick={() => {
                  alert(`Invoice reprint instructions sent for INV ${selectedSale.invoiceNumber}`);
                }}
                className="w-full py-2.5 bg-gray-100 hover:bg-gray-200 font-bold text-xs uppercase tracking-wider rounded-xl text-gray-800 transition flex items-center justify-center gap-1.5 border cursor-pointer"
              >
                <Printer className="h-4 w-4" /> Reprint Thermal Receipt
              </button>

              {selectedSale.status === 'Completed' && (
                <button
                  type="button"
                  onClick={() => {
                    if (confirm(`Executing refund of INV ${selectedSale.invoiceNumber}. This will restore items back into the live inventory stocks. Proceed?`)) {
                      onRefundSale(selectedSale.id);
                      // Update current view object inside panel
                      setSelectedSale(prev => prev ? { ...prev, status: 'Refunded' } : null);
                    }
                  }}
                  className="w-full py-2.5 bg-red-50 hover:bg-red-100 border border-red-200 font-bold text-xs uppercase tracking-wider rounded-xl text-red-650 transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" /> Trigger Immediate Refund
                </button>
              )}

            </div>
          </div>
        ) : (
          <div className="bg-white p-6 rounded-xl border border-gray-150 shadow-xs flex-grow flex flex-col items-center justify-center text-center text-gray-400">
            <span className="text-3xl mb-1.5">📑</span>
            <p className="text-xs font-semibold text-gray-600">Select transaction on left list</p>
            <p className="text-[10px] text-gray-400 mt-1">Review active basket logs, issue refunds, or reprint thermal bills.</p>
          </div>
        )}
      </div>

    </div>
  );
}
