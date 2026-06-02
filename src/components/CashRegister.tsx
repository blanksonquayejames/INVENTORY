import React, { useState, useRef, useEffect } from 'react';
import { Product, CartItem, Customer, Sale, PaymentMethod, PaymentBreakdown } from '../types';
import { Search, ShoppingCart, Tag, UserPlus, CreditCard, DollarSign, Smartphone, Check, Trash2, Plus, Minus, Keyboard, Wifi, WifiOff, FileDown, Mail, Send } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { jsPDF } from 'jspdf';

interface CashRegisterProps {
  products: Product[];
  customers: Customer[];
  activeCustomer: Customer | null;
  setActiveCustomer: (customer: Customer | null) => void;
  onCheckout: (saleData: Omit<Sale, 'id' | 'invoiceNumber' | 'date'>) => void;
  online: boolean;
  selectedCashier: { id: string; name: string };
  storeTaxRate: number;
  currencySymbol: string;
}

export default function CashRegister({
  products,
  customers,
  activeCustomer,
  setActiveCustomer,
  onCheckout,
  online,
  selectedCashier,
  storeTaxRate,
  currencySymbol
}: CashRegisterProps) {
  // State
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash');
  const [cashReceived, setCashReceived] = useState<string>('');
  const [cashierDiscount, setCashierDiscount] = useState<number>(0); // Flat discount on whole cart
  const [lastCheckoutSale, setLastCheckoutSale] = useState<Sale | null>(null);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [barcodeQuery, setBarcodeQuery] = useState('');
  const [showShortcutLegend, setShowShortcutLegend] = useState(false);
  const [emailInput, setEmailInput] = useState('');
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [emailSentStatus, setEmailSentStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [receiptStyle, setReceiptStyle] = useState<'thermal' | 'corporate'>('thermal');
  const [aiSuggestion, setAiSuggestion] = useState<{ id: string; name: string; explanation: string } | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);

  // Split payment state
  const [splitCash, setSplitCash] = useState<string>('');
  const [splitCard, setSplitCard] = useState<string>('');
  const [splitMobile, setSplitMobile] = useState<string>('');

  const barcodeInputRef = useRef<HTMLInputElement>(null);

  // Categories
  const categories = ['All', ...new Set(products.map(p => p.category))];

  // Filtered Products
  const filteredProducts = products.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          product.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          product.barcode.includes(searchTerm);
    const matchesCategory = selectedCategory === 'All' || product.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  // Calculate totals
  const cartSubtotal = cart.reduce((sum, item) => {
    const itemTotal = item.product.price * item.quantity;
    const discountAmt = itemTotal * (item.discountPercentage / 100);
    return sum + (itemTotal - discountAmt);
  }, 0);

  const cartDiscount = cashierDiscount;
  const taxableAmount = Math.max(0, cartSubtotal - cartDiscount);
  const taxAmount = taxableAmount * (storeTaxRate / 100);
  const cartTotal = taxableAmount + taxAmount;

  // Change computation for Cash payment
  const numericCashReceived = parseFloat(cashReceived) || 0;
  const cashChange = numericCashReceived > cartTotal ? numericCashReceived - cartTotal : 0;

  // Effect to load AI suggestions based on cart items
  useEffect(() => {
    if (cart.length === 0) {
      setAiSuggestion(null);
      return;
    }
    
    const triggerAiCrossSell = async () => {
      setLoadingAi(true);
      try {
        const res = await fetch('/api/ai/suggest', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            cartItems: cart,
            availableProducts: products.filter(p => p.stock > 0 && !cart.some(ci => ci.product.id === p.id))
          })
        });
        const data = await res.json();
        if (data.success) {
          const matchedProd = products.find(p => p.id === data.suggestedProductId);
          if (matchedProd) {
            setAiSuggestion({
              id: matchedProd.id,
              name: matchedProd.name,
              explanation: data.explanation
            });
          }
        }
      } catch (err) {
        console.warn('AI suggestions offline fallback triggered.');
      } finally {
        setLoadingAi(false);
      }
    };

    const delayDebounce = setTimeout(() => {
      triggerAiCrossSell();
    }, 600);

    return () => clearTimeout(delayDebounce);
  }, [cart, products]);

  // Handle Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F2') {
        e.preventDefault();
        // Focus barcode barcode simulator
        barcodeInputRef.current?.focus();
      } else if (e.key === 'F4') {
        e.preventDefault();
        setShowShortcutLegend(prev => !prev);
      } else if (e.key === 'F8') {
        e.preventDefault();
        // Open cash checkout directly if cart not empty
        if (cart.length > 0) {
          setPaymentMethod('Cash');
        }
      } else if (e.key === 'F9') {
        e.preventDefault();
        if (cart.length > 0) {
          setPaymentMethod('Card');
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [cart]);

  // Add Item to Cart
  const addToCart = (product: Product) => {
    if (product.stock <= 0) return;
    
    setCart(prev => {
      const existing = prev.find(item => item.product.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) return prev; // Limit to stock
        return prev.map(item => 
          item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { product, quantity: 1, discountPercentage: 0 }];
    });
  };

  // Adjust item quantity
  const updateQuantity = (productId: string, delta: number) => {
    setCart(prev => {
      return prev.map(item => {
        if (item.product.id === productId) {
          const newQ = item.quantity + delta;
          if (newQ <= 0) return null;
          if (newQ > item.product.stock) return item; // limit to stock
          return { ...item, quantity: newQ };
        }
        return item;
      }).filter(Boolean) as CartItem[];
    });
  };

  // Adjust item discount
  const updateItemDiscount = (productId: string, pct: number) => {
    setCart(prev => prev.map(item => 
      item.product.id === productId ? { ...item, discountPercentage: pct } : item
    ));
  };

  // Remove from cart
  const removeFromCart = (productId: string) => {
    setCart(prev => prev.filter(item => item.product.id !== productId));
  };

  // Simulating barcode scanned enter
  const handleBarcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!barcodeQuery) return;
    
    const product = products.find(p => p.barcode === barcodeQuery || p.sku.toLowerCase() === barcodeQuery.toLowerCase());
    if (product) {
      addToCart(product);
      setBarcodeQuery('');
    } else {
      alert(`SKU/Barcode "${barcodeQuery}" not matched in terminal inventory database.`);
    }
  };

  // Checkout Execution
  const handleProcessCheckout = () => {
    if (cart.length === 0) return;

    // Build breakdown for Split Payment
    let breakdownToSave: PaymentBreakdown | undefined = undefined;
    if (paymentMethod === 'Split') {
      const cashPart = parseFloat(splitCash) || 0;
      const cardPart = parseFloat(splitCard) || 0;
      const mmPart = parseFloat(splitMobile) || 0;
      const sum = cashPart + cardPart + mmPart;
      
      if (Math.abs(sum - cartTotal) > 0.05) {
        alert(`Split Payment Error: Combined parts ($${sum.toFixed(2)}) must exactly match the cart total ($${cartTotal.toFixed(2)}).`);
        return;
      }
      breakdownToSave = { cash: cashPart, card: cardPart, mobileMoney: mmPart };
    }

    if (paymentMethod === 'Cash') {
      const rc = parseFloat(cashReceived) || 0;
      if (rc < cartTotal) {
        alert('Insufficient cash payment specified.');
        return;
      }
    }

    const payload = {
      items: cart.map(item => ({
        productId: item.product.id,
        name: item.product.name,
        sku: item.product.sku,
        quantity: item.quantity,
        price: item.product.price,
        discountPercentage: item.discountPercentage,
        total: (item.product.price * item.quantity) * (1 - item.discountPercentage / 100)
      })),
      subtotal: cartSubtotal,
      tax: taxAmount,
      discount: cartDiscount,
      total: cartTotal,
      paymentMethod,
      paymentBreakdown: breakdownToSave,
      customerId: activeCustomer?.id,
      customerName: activeCustomer?.name,
      cashierId: selectedCashier.id,
      cashierName: selectedCashier.name,
      status: 'Completed' as const,
      localOnly: !online
    };

    // Create a mock local receipt object with instant ID
    const randomInvoiceNum = `INV-2026-${Math.floor(Math.random() * 9000) + 1000}`;
    const mockFullInvoice: Sale = {
      ...payload,
      id: `sale-${Math.floor(Math.random() * 100000)}`,
      invoiceNumber: randomInvoiceNum,
      date: new Date().toISOString()
    };

    onCheckout(payload);
    
    // Set for printing / modal review
    setLastCheckoutSale(mockFullInvoice);
    setEmailInput(activeCustomer?.email || '');
    setEmailSentStatus('idle');
    setShowReceiptModal(true);

    // Reset register
    setCart([]);
    setCashReceived('');
    setCashierDiscount(0);
    setSplitCash('');
    setSplitCard('');
    setSplitMobile('');
  };

  // Download Receipt as PDF
  const handleDownloadPdf = () => {
    if (!lastCheckoutSale) return;

    if (receiptStyle === 'corporate') {
      // Dimensions of standard A5 landscape/portrait or standard A5 (148 x 210 mm)
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a5'
      });

      // Corporate style layout
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.setTextColor(15, 23, 42); // slate-900

      doc.text('ASCENT ENTERPRISES', 15, 18);
      
      // Invoice indicator/badge
      doc.setFontSize(8);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(29, 78, 216); // blue-700
      doc.text('OFFICIAL INVOICE', 133, 15, { align: 'right' });
      doc.setDrawColor(219, 234, 254);
      doc.setFillColor(239, 246, 255);
      doc.rect(98, 11, 35, 6, 'FD'); // background fill for badge

      // Subtitle
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139); // slate-500
      doc.text('Corporate Headquarters', 15, 23);
      doc.text('725 Financial Boulevard, New York, NY', 15, 27);
      doc.text('Tel: +1 (212) 555-5000', 15, 31);

      // Horizontal bar
      doc.setDrawColor(241, 245, 249); // slate-100
      doc.setLineWidth(0.4);
      doc.line(15, 35, 133, 35);

      // Metadata section
      doc.setFillColor(248, 250, 252); // slate-50
      doc.setDrawColor(226, 232, 240); // slate-200
      doc.rect(15, 39, 118, 24, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(71, 85, 105); // slate-600
      doc.text('BILLING METADATA', 20, 44);
      doc.text('CLIENT & CASHIER', 75, 44);

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(15, 23, 42);
      doc.text(`Invoice Ref: ${lastCheckoutSale.invoiceNumber}`, 20, 49);
      doc.text(`Date & Time: ${new Date(lastCheckoutSale.date).toLocaleString()}`, 20, 54);
      doc.text(`Status: Completed`, 20, 59);

      doc.text(`Client: ${lastCheckoutSale.customerName || 'General Walk-In'}`, 75, 49);
      doc.text(`Cashier: ${lastCheckoutSale.cashierName} (ID: ${lastCheckoutSale.cashierId})`, 75, 54);
      doc.text(`Payment: ${lastCheckoutSale.paymentMethod}`, 75, 59);

      // Tabular items header
      let y = 71;
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(100, 116, 139);
      doc.text('NOMINAL ITEM & SKU', 15, y);
      doc.text('QTY', 85, y, { align: 'center' });
      doc.text('EXT PRICE', 133, y, { align: 'right' });

      doc.setDrawColor(203, 213, 225); // slate-300
      doc.setLineWidth(0.3);
      doc.line(15, y + 2, 133, y + 2);

      // Items print loop
      y += 7;
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(15, 23, 42);
      lastCheckoutSale.items.forEach(item => {
        if (y > 175) return; // Prevent sheet spill for small A5 pages
        
        let displayName = item.name;
        if (displayName.length > 32) {
          displayName = displayName.substring(0, 29) + '...';
        }
        
        // Item Name
        doc.setFont('helvetica', 'bold');
        doc.text(displayName, 15, y);
        
        // SKU Subtext
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7);
        doc.setTextColor(148, 163, 184);
        doc.text(item.sku, 15, y + 3.5);
        
        // Qty / Total
        doc.setFontSize(8);
        doc.setTextColor(15, 23, 42);
        doc.text(String(item.quantity), 85, y, { align: 'center' });
        doc.text(`${currencySymbol}${item.total.toFixed(2)}`, 133, y, { align: 'right' });
        
        y += 8.5;
      });

      // Total summation section
      y -= 3.5;
      doc.setDrawColor(226, 232, 240);
      doc.line(75, y, 133, y);
      
      y += 5;
      doc.setFontSize(8);
      doc.setTextColor(71, 85, 105);
      doc.text('Subtotal', 75, y);
      doc.text(`${currencySymbol}${lastCheckoutSale.subtotal.toFixed(2)}`, 133, y, { align: 'right' });

      if (lastCheckoutSale.discount > 0) {
        y += 4.5;
        doc.setTextColor(220, 38, 38); // rose-600
        doc.text('Flat Discount', 75, y);
        doc.text(`-${currencySymbol}${lastCheckoutSale.discount.toFixed(2)}`, 133, y, { align: 'right' });
        doc.setTextColor(71, 85, 105);
      }

      y += 4.5;
      doc.text(`Tax (${storeTaxRate}%)`, 75, y);
      doc.text(`${currencySymbol}${lastCheckoutSale.tax.toFixed(2)}`, 133, y, { align: 'right' });

      y += 2.5;
      doc.setDrawColor(203, 213, 225);
      doc.line(75, y, 133, y);

      y += 5.5;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(15, 23, 42);
      doc.text('TOTAL INVOICE DUE', 75, y);
      doc.text(`${currencySymbol}${lastCheckoutSale.total.toFixed(2)}`, 133, y, { align: 'right' });

      // Footer
      doc.setDrawColor(241, 245, 249);
      doc.line(15, 192, 133, 192);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.setTextColor(100, 116, 139);
      doc.text('THANK YOU FOR YOUR PATRONAGE', 74, 196, { align: 'center' });
      doc.setFont('helvetica', 'normal');
      doc.text('Ascent Enterprises validation success. Electronic billing certified.', 74, 200, { align: 'center' });

      doc.save(`Invoice_${lastCheckoutSale.invoiceNumber}.pdf`);
    } else {
      // Dimensions of standard A6 width receipt (105mm width)
      const baseHeight = 115;
      const itemsHeight = lastCheckoutSale.items.length * 6;
      const paymentOffset = lastCheckoutSale.paymentMethod === 'Split' ? 12 : 0;
      const customerOffset = lastCheckoutSale.customerName ? 6 : 0;
      const pdfHeight = Math.max(160, baseHeight + itemsHeight + paymentOffset + customerOffset);

      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: [105, pdfHeight]
      });

      // Set font style
      doc.setFont('courier', 'bold');
      doc.setFontSize(14);
      doc.setTextColor(8, 18, 37); // navyColor
      
      // Header Info
      doc.text('ASCENT TERMINALS', 52.5, 15, { align: 'center' });
      
      doc.setFont('courier', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139); // Slate gray
      doc.text('725 Financial Boulevard, New York, NY', 52.5, 20, { align: 'center' });
      doc.text('Tel: +1 (212) 555-5000', 52.5, 24, { align: 'center' });
      
      doc.setDrawColor(200, 200, 200);
      doc.setLineWidth(0.2);
      doc.line(10, 28, 95, 28);
      
      // Metadata lines
      doc.setTextColor(51, 51, 51); // Dark Gray
      let y = 34;
      doc.text(`INVOICE: ${lastCheckoutSale.invoiceNumber}`, 10, y);
      y += 5;
      doc.text(`DATE/TIME: ${new Date(lastCheckoutSale.date).toLocaleString()}`, 10, y);
      y += 5;
      doc.text(`CASHIER: ${lastCheckoutSale.cashierName} (ID: ${lastCheckoutSale.cashierId})`, 10, y);
      if (lastCheckoutSale.customerName) {
        y += 5;
        doc.text(`CUSTOMER: ${lastCheckoutSale.customerName}`, 10, y);
      }
      y += 5;
      doc.text(`STATUS: COMPLETED`, 10, y);
      
      y += 4;
      doc.line(10, y, 95, y);
      
      // Table Header
      y += 5;
      doc.setFont('courier', 'bold');
      doc.setTextColor(8, 18, 37); // navyColor
      doc.text('ITEM', 10, y);
      doc.text('QTY', 60, y, { align: 'center' });
      doc.text('TOTAL', 95, y, { align: 'right' });
      
      y += 3;
      doc.line(10, y, 95, y);
      
      // Items
      y += 5;
      doc.setFont('courier', 'normal');
      doc.setTextColor(51, 51, 51);
      lastCheckoutSale.items.forEach(item => {
        let displayName = item.name;
        if (displayName.length > 25) {
          displayName = displayName.substring(0, 22) + '...';
        }
        doc.text(displayName, 10, y);
        doc.text(String(item.quantity), 60, y, { align: 'center' });
        doc.text(`${currencySymbol}${item.total.toFixed(2)}`, 95, y, { align: 'right' });
        y += 5.5;
      });
      
      y -= 1.5;
      doc.line(10, y, 95, y);
      
      // Totals Segment
      y += 5;
      doc.text('SUBTOTAL', 10, y);
      doc.text(`${currencySymbol}${lastCheckoutSale.subtotal.toFixed(2)}`, 95, y, { align: 'right' });
      
      if (lastCheckoutSale.discount > 0) {
        y += 5;
        doc.setTextColor(239, 68, 68); // Soft Red for discounts
        doc.text('DISCOUNT', 10, y);
        doc.text(`-${currencySymbol}${lastCheckoutSale.discount.toFixed(2)}`, 95, y, { align: 'right' });
        doc.setTextColor(51, 51, 51);
      }
      
      y += 5;
      doc.text(`SALES TAX (${storeTaxRate}%)`, 10, y);
      doc.text(`${currencySymbol}${lastCheckoutSale.tax.toFixed(2)}`, 95, y, { align: 'right' });
      
      y += 4;
      doc.line(10, y, 95, y);
      
      y += 6;
      doc.setFont('courier', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(8, 18, 37); // navy color
      doc.text('TOTAL PAID', 10, y);
      doc.text(`${currencySymbol}${lastCheckoutSale.total.toFixed(2)}`, 95, y, { align: 'right' });
      
      // Settlement Detail
      y += 7;
      doc.setFont('courier', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(115, 115, 115); // soft gray
      doc.text(`Settlement pathway: ${lastCheckoutSale.paymentMethod}`, 52.5, y, { align: 'center' });
      if (lastCheckoutSale.paymentMethod === 'Split' && lastCheckoutSale.paymentBreakdown) {
        y += 4;
        doc.text(`(Cash: ${currencySymbol}${lastCheckoutSale.paymentBreakdown.cash?.toFixed(2) || '0.00'} | Card: ${currencySymbol}${lastCheckoutSale.paymentBreakdown.card?.toFixed(2) || '0.00'} | M-Money: ${currencySymbol}${lastCheckoutSale.paymentBreakdown.mobileMoney?.toFixed(2) || '0.00'})`, 52.5, y, { align: 'center' });
      }
      
      // Barcode Mock Design
      y += 8;
      doc.setTextColor(30, 41, 59);
      doc.text('||||| | ||||| | ||| | ||| || ||', 52.5, y, { align: 'center' });
      y += 4;
      doc.setFontSize(7);
      doc.setTextColor(148, 163, 184);
      doc.text(lastCheckoutSale.invoiceNumber, 52.5, y, { align: 'center' });
      
      // Thank you text
      y += 6;
      doc.setFont('courier', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text('Thank you for shopping at Ascent Enterprises.', 52.5, y, { align: 'center' });
      y += 4;
      doc.setFont('courier', 'normal');
      doc.text('System generated invoice.', 52.5, y, { align: 'center' });
      
      // Trigger PDF download
      doc.save(`Receipt_${lastCheckoutSale.invoiceNumber}.pdf`);
    }
  };

  // Simulated Email Dispatch for PDF Receipt
  const handleEmailReceipt = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!emailInput || !emailInput.trim().includes('@')) {
      alert('Please provide a valid recipient email address.');
      return;
    }

    setIsSendingEmail(true);
    setEmailSentStatus('idle');

    setTimeout(() => {
      setIsSendingEmail(false);
      setEmailSentStatus('success');
    }, 1200);
  };

  return (
    <div id="register-module" className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full max-h-[85vh]">
      
      {/* LEFT: Product Selection & Filters - 7/12 cols */}
      <div className="lg:col-span-7 flex flex-col space-y-4 h-full overflow-hidden">
        
        {/* Top bar with quick inputs */}
        <div id="register-header" className="bg-white p-4 rounded-xl shadow-xs border border-gray-150 flex flex-col md:flex-row gap-3 items-center">
          
          {/* Live search */}
          <div className="relative w-full md:flex-grow">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
            <input
              id="product-live-search"
              type="text"
              placeholder="Search by product name, SKU or brand..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-hidden focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-800"
            />
          </div>

          {/* Barcode scanner simulator */}
          <form onSubmit={handleBarcodeSubmit} className="relative w-full md:w-56">
            <input
              ref={barcodeInputRef}
              type="text"
              placeholder="F2: Barcode / SKU Scan..."
              value={barcodeQuery}
              onChange={e => setBarcodeQuery(e.target.value)}
              className="w-full pl-4 pr-10 py-2 border border-blue-200 bg-blue-50/50 rounded-lg text-sm font-mono focus:outline-hidden focus:ring-2 focus:ring-blue-600 focus:bg-white text-gray-800 text-center"
            />
            <button type="submit" className="absolute right-2 top-2 text-blue-600 hover:text-blue-800">
              <Keyboard className="h-5 w-5" />
            </button>
          </form>

          {/* Shortcut trigger */}
          <button 
            type="button"
            onClick={() => setShowShortcutLegend(prev => !prev)}
            className="p-2 border border-gray-200 hover:bg-gray-100 rounded-lg text-gray-500 transition-colors"
            title="Clshier Shortcuts"
          >
            <Keyboard className="h-4 w-4" />
          </button>
        </div>

        {/* Category carousel */}
        <div id="categories-tabs" className="flex space-x-2 overflow-x-auto pb-1 scrollbar-none" style={{ scrollbarWidth: 'none' }}>
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                selectedCategory === cat 
                  ? 'bg-[#081225] text-white shadow-xs' 
                  : 'bg-white text-gray-600 hover:bg-gray-150 border border-gray-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* AI Recommendations Area */}
        {aiSuggestion && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }} 
            animate={{ opacity: 1, y: 0 }}
            className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start gap-3 shadow-xs"
          >
            <span className="text-xl">💡</span>
            <div className="flex-grow">
              <span className="text-xs font-bold text-emerald-800 uppercase tracking-wide">AI Recommendation for current basket</span>
              <p className="text-xs text-emerald-700 leading-snug mt-0.5">{aiSuggestion.explanation}</p>
            </div>
            <button 
              onClick={() => {
                const p = products.find(prod => prod.id === aiSuggestion.id);
                if (p) addToCart(p);
              }}
              className="px-2.5 py-1 bg-emerald-600 text-white hover:bg-emerald-700 font-medium text-[11px] rounded-md transition-colors whitespace-nowrap"
            >
              + Add {products.find(p => p.id === aiSuggestion.id)?.price ? `${currencySymbol}${products.find(p => p.id === aiSuggestion.id)?.price}` : ''}
            </button>
          </motion.div>
        )}

        {/* Products Grid */}
        <div id="products-register-grid" className="flex-grow overflow-y-auto pr-1">
          {filteredProducts.length === 0 ? (
            <div className="bg-white rounded-xl shadow-xs border border-gray-150 py-16 text-center text-gray-500 flex flex-col items-center justify-center p-6">
              <span className="text-4xl mb-3">🔍</span>
              <p className="text-base font-semibold text-gray-700">No items matched your query</p>
              <p className="text-xs text-gray-400 mt-1">Try checking categories, SKU barcode values, or clear filters.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredProducts.map(product => {
                const isOutOfStock = product.stock <= 0;
                const isLowStock = product.stock > 0 && product.stock <= product.minStock;
                
                return (
                  <motion.div
                    key={product.id}
                    layoutId={`register-item-${product.id}`}
                    onClick={() => !isOutOfStock && addToCart(product)}
                    className={`bg-white rounded-xl shadow-xs border transition-all flex flex-col justify-between overflow-hidden relative cursor-pointer group ${
                      isOutOfStock 
                        ? 'opacity-65 cursor-not-allowed border-gray-200' 
                        : 'border-gray-200 hover:border-blue-400 hover:shadow-md'
                    }`}
                  >
                    {/* Visual indicators */}
                    <div className="absolute top-2 left-2 z-10">
                      {isOutOfStock ? (
                        <span className="px-2 py-0.5 bg-red-600 text-white rounded-md text-[9px] font-extrabold uppercase tracking-wider">OUT OF STOCK</span>
                      ) : isLowStock ? (
                        <span className="px-2 py-0.5 bg-amber-500 text-white rounded-md text-[9px] font-extrabold uppercase tracking-wider">ONLY {product.stock} LEFT</span>
                      ) : null}
                    </div>

                    {/* Stock tracker */}
                    <div className="absolute top-2 right-2 text-[10px] font-mono text-gray-400 bg-gray-50 px-1.5 py-0.5 rounded-sm">
                      Qty: {product.stock}
                    </div>

                    {/* Image / Icon container */}
                    <div className="h-28 bg-gray-50 flex items-center justify-center text-4xl group-hover:scale-110 transition-transform">
                      {product.imageUrl}
                    </div>

                    {/* Details content */}
                    <div className="p-3.5 bg-white flex-grow flex flex-col justify-between border-t border-gray-100">
                      <div>
                        <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider font-sans">{product.category}</span>
                        <h4 className="text-xs font-semibold text-gray-800 line-clamp-2 mt-0.5 h-8">{product.name}</h4>
                        <span className="text-[10px] font-mono text-gray-400 uppercase mt-1 block">SKU: {product.sku}</span>
                      </div>
                      
                      <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-gray-100">
                        <span className="text-sm font-black text-slate-950">{currencySymbol}{product.price.toFixed(2)}</span>
                        <button
                          type="button"
                          disabled={isOutOfStock}
                          onClick={(e) => {
                            e.stopPropagation();
                            addToCart(product);
                          }}
                          aria-label={`Add ${product.name} to basket`}
                          className={`px-3 py-1.5 rounded-lg text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1 cursor-pointer active:scale-95 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-blue-600 ${
                            isOutOfStock
                              ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200'
                              : 'bg-blue-600 hover:bg-blue-700 hover:scale-105 text-white shadow-xs focus:ring-2 focus:ring-blue-500'
                          }`}
                        >
                          <span>+</span> Add
                        </button>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* RIGHT: Cart & Checkout Panel - 5/12 cols side-by-side on desktop */}
      <div id="checkout-panel" className="lg:col-span-5 bg-white rounded-2xl border border-gray-200 shadow-lg flex flex-col justify-between overflow-hidden h-full min-h-0 max-h-[85vh]" aria-label="Terminal Checkout Cart">
        
        {/* Panel Header */}
        <div className="p-4 border-b border-gray-150 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-blue-600 text-white rounded-lg shadow-sm">
              <ShoppingCart className="h-4.5 w-4.5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm md:text-base leading-none">Terminal Basket</h3>
              <p className="text-[10px] text-gray-500 font-medium mt-0.5">Active Register Session</p>
            </div>
            <span className="bg-[#081225] text-white text-xs font-bold px-2.5 py-0.5 rounded-full font-mono shadow-xs ml-1.5" aria-label={`${cart.reduce((sum, item) => sum + item.quantity, 0)} items in cart`}>
              {cart.reduce((sum, item) => sum + item.quantity, 0)}
            </span>
          </div>

          <button 
            type="button"
            onClick={() => setCart([])}
            disabled={cart.length === 0}
            aria-label="Clear all items in basket"
            className="text-xs text-gray-400 hover:text-red-600 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-red-500 font-bold flex items-center gap-1 py-1 px-2 rounded-lg hover:bg-red-50 transition-all disabled:opacity-40 disabled:hover:bg-transparent disabled:cursor-not-allowed cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" /> Clear All
          </button>
        </div>

        {/* Unified Scrollable Checkout Area */}
        <div className="flex-grow overflow-y-auto min-h-0 flex flex-col bg-slate-50/30" id="checkout-scroll-area">

          {/* Customer Select Toolbar */}
          <div className="px-4 py-2.5 bg-slate-100/80 border-b border-gray-200 flex flex-col sm:flex-row gap-3 justify-between items-center shrink-0">
            <div className="flex items-center space-x-2.5 w-full">
              <UserPlus className="h-4 w-4 text-slate-500 flex-shrink-0" />
              <div className="relative flex-grow">
                <select
                  id="customer-crm-selector"
                  aria-label="Link customer profile to invoice"
                  value={activeCustomer?.id || ''}
                  onChange={e => {
                    const selected = customers.find(c => c.id === e.target.value);
                    setActiveCustomer(selected || null);
                  }}
                  className="w-full bg-transparent border border-gray-300 focus:border-blue-500 rounded-lg py-1.5 pl-3 pr-8 text-xs text-slate-800 font-semibold focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 bg-white transition-all appearance-none cursor-pointer"
                >
                  <option value="">Walk-in Customer (General Account)</option>
                  {customers.map(c => (
                    <option key={c.id} value={c.id}>{c.name} ({c.tier} Tier • {c.loyaltyPoints} Pts)</option>
                  ))}
                </select>
                <div className="absolute right-2.5 top-2.5 pointer-events-none border-l-4 border-r-4 border-t-4 border-transparent border-t-slate-500 w-0 h-0"></div>
              </div>
            </div>
            {activeCustomer && (
              <span className="px-2.5 py-1 bg-amber-100 text-amber-800 text-[9px] font-extrabold rounded-md uppercase tracking-wider whitespace-nowrap shadow-xs">
                {activeCustomer.tier} Tier Multiplier
              </span>
            )}
          </div>

          {/* Cart Items List */}
          <div className="p-4 space-y-4 bg-slate-100/40 border-b border-gray-200">
          {cart.length === 0 ? (
            <div className="py-24 text-center text-gray-400 flex flex-col items-center justify-center space-y-2">
              <div className="p-4 bg-slate-100 text-slate-300 rounded-full">
                <ShoppingCart className="h-8 w-8 stroke-1" />
              </div>
              <p className="text-xs font-bold text-slate-700">Empty Terminal Basket</p>
              <p className="text-[10px] text-gray-400 max-w-[200px] leading-relaxed mx-auto">Ready to ring up a new order. Select items on the grid or scan a barcode.</p>
            </div>
          ) : (
            <AnimatePresence>
              {cart.map(item => {
                const discAmt = (item.product.price * item.quantity) * (item.discountPercentage / 100);
                const lineTotal = (item.product.price * item.quantity) - discAmt;
                
                return (
                  <motion.div
                    key={item.product.id}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, x: -10 }}
                    className="p-4 bg-white hover:bg-slate-50/50 border border-gray-200 rounded-2xl flex items-center gap-4 justify-between relative group shadow-xs hover:shadow-md transition-all hover:border-slate-300"
                  >
                    {/* Item Avatar / Graphic visual */}
                    <div className="text-3xl bg-slate-50 p-3 rounded-2xl border border-gray-150 flex-shrink-0 w-14 h-14 flex items-center justify-center shadow-xs">
                      {item.product.imageUrl}
                    </div>
 
                    {/* Details and quantity controls */}
                    <div className="flex-grow min-w-0 space-y-2">
                      <div>
                        <h5 className="text-sm font-extrabold text-slate-900 truncate leading-snug">{item.product.name}</h5>
                        <span className="text-[9px] font-mono text-slate-400 font-bold tracking-wider uppercase mt-1 block">SKU: {item.product.sku}</span>
                      </div>
                      
                      {/* Qty Adjustment Wrapper & Touch Targets */}
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <div className="flex items-center bg-slate-100 border border-slate-200 rounded-xl p-0.5 overflow-hidden">
                          {/* Decrease Qty */}
                          <button 
                            type="button"
                            onClick={() => updateQuantity(item.product.id, -1)}
                            className="p-2 text-slate-600 hover:text-black hover:bg-white rounded-lg transition-all focus:outline-hidden focus-visible:ring-1 focus-visible:ring-blue-500 cursor-pointer"
                            aria-label={`Decrease quantity of ${item.product.name}`}
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          
                          {/* Qty Value Text */}
                          <span className="text-xs font-mono font-black text-slate-950 w-8 text-center" aria-live="polite">
                            {item.quantity}
                          </span>
 
                          {/* Increase Qty */}
                          <button 
                            type="button"
                            onClick={() => updateQuantity(item.product.id, 1)}
                            className="p-2 text-slate-600 hover:text-black hover:bg-white rounded-lg transition-all focus:outline-hidden focus-visible:ring-1 focus-visible:ring-blue-500 cursor-pointer"
                            aria-label={`Increase quantity of ${item.product.name}`}
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
 
                        {/* Line Item Discount pill selector */}
                        <div className="flex items-center gap-1.5 pl-2 border-l border-gray-200">
                          <Tag className="h-3 w-3 text-slate-400" />
                          <select 
                            aria-label={`Select discount percentage for ${item.product.name}`}
                            value={item.discountPercentage}
                            onChange={e => updateItemDiscount(item.product.id, parseInt(e.target.value))}
                            className="text-[9px] font-mono font-bold bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg py-1 px-2 text-slate-700 focus:outline-hidden focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-all cursor-pointer"
                          >
                            <option value="0">0% Discount</option>
                            <option value="5">5% Off</option>
                            <option value="10">10% Off</option>
                            <option value="15">15% Off</option>
                            <option value="20">20% Off</option>
                          </select>
                        </div>
                      </div>
                    </div>
 
                    {/* Pricing, Strikethroughs & Delete Section */}
                    <div className="text-right flex flex-col justify-between items-end h-full min-w-[75px] self-stretch py-0.5">
                      {/* Delete button (Always visible for accessibility, turns high contrast on hover/focus) */}
                      <button 
                        type="button"
                        onClick={() => removeFromCart(item.product.id)}
                        className="text-slate-400 hover:text-red-600 hover:bg-red-50 p-2 rounded-xl transition-all focus:outline-hidden focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-red-500 cursor-pointer"
                        aria-label={`Remove ${item.product.name} from basket`}
                        title={`Remove ${item.product.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                      
                      <div className="mt-auto">
                        {item.discountPercentage > 0 && (
                          <span className="text-[10px] text-red-500 line-through block font-mono font-semibold">
                            {currencySymbol}{(item.product.price * item.quantity).toFixed(2)}
                          </span>
                        )}
                        <span className="text-sm font-black text-slate-950 font-mono tracking-tight">
                          {currencySymbol}{lineTotal.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          )}
        </div>

        {/* Calculation & Pricing Tally */}
        <div className="p-4 bg-slate-50 border-t border-gray-200 space-y-2.5">
          
          {/* Subtotal */}
          <div className="flex justify-between items-center text-xs text-slate-600 font-medium">
            <span>Basket Subtotal</span>
            <span className="font-mono text-slate-900 font-semibold">{currencySymbol}{cartSubtotal.toFixed(2)}</span>
          </div>

          {/* Whole Discount Input */}
          <div className="flex justify-between items-center text-xs text-slate-600 font-medium">
            <label htmlFor="flat-invoice-discount" className="flex items-center gap-1.5">
              <Tag className="h-3.5 w-3.5 text-slate-400" /> 
              <span>Flat Invoice Discount ({currencySymbol})</span>
            </label>
            <div className="relative">
              <span className="absolute left-2.5 top-1.5 font-mono text-xs text-slate-400">{currencySymbol}</span>
              <input
                id="flat-invoice-discount"
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
                value={cashierDiscount || ''}
                onChange={e => setCashierDiscount(Math.max(0, parseFloat(e.target.value) || 0))}
                className="w-24 text-right bg-white border border-gray-300 rounded-lg font-mono text-xs pl-6 pr-2.5 py-1 text-slate-800 font-bold focus:outline-hidden focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-shadow"
              />
            </div>
          </div>

          {/* Tax Tally */}
          <div className="flex justify-between items-center text-xs text-slate-600 font-medium">
            <span>Sales Tax ({storeTaxRate}%)</span>
            <span className="font-mono text-slate-900 font-semibold">{currencySymbol}{taxAmount.toFixed(2)}</span>
          </div>

          <hr className="border-gray-200/80 my-1" />

          {/* Final Large Total */}
          <div className="flex justify-between items-center py-1">
            <div>
              <span className="text-xs font-bold text-slate-800 block uppercase tracking-wider">GRAND TOTAL DUE</span>
              <span className="text-[10px] text-gray-400 font-sans">Includes all customer rewards modifiers</span>
            </div>
            <span className="text-xl md:text-2xl font-mono font-extrabold text-blue-600 tracking-tight">
              {currencySymbol}{cartTotal.toFixed(2)}
            </span>
          </div>
        </div>

        {/* Payment Selection & Checkout controls */}
        <div className="p-4 bg-white border-t border-b border-gray-200">
          <span className="text-xs font-extrabold text-slate-500 block uppercase tracking-wider mb-2.5">Select Settlement Pathway</span>
          
          {/* Pathway Tabs */}
          <div className="grid grid-cols-4 gap-2" role="tablist">
            {[
              { id: 'Cash', label: 'Cash', icon: DollarSign },
              { id: 'Card', label: 'Card', icon: CreditCard },
              { id: 'Mobile Money', label: 'M-Money', icon: Smartphone },
              { id: 'Split', label: 'Split Pay', icon: UserPlus }
            ].map(tab => {
              const Icon = tab.icon;
              const isSelected = paymentMethod === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPaymentMethod(tab.id as PaymentMethod)}
                  aria-selected={isSelected}
                  role="tab"
                  className={`py-2.5 px-1.5 rounded-xl flex flex-col items-center justify-center gap-1.5 transition-all outline-hidden border cursor-pointer ${
                    isSelected 
                      ? 'bg-[#081225] border-[#081225] text-white font-bold shadow-md' 
                      : 'bg-white border-gray-200 text-slate-600 hover:bg-slate-50 hover:border-gray-300 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1'
                  }`}
                >
                  <Icon className="h-4.5 w-4.5" />
                  <span className="text-[10px] font-sans tracking-tight">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Dynamic Forms associated with payment modes */}
          <div className="mt-3">
            {paymentMethod === 'Cash' && (
              <div className="flex gap-4 items-center bg-slate-50 p-3 rounded-xl border border-gray-200 shadow-inner">
                <div className="flex-grow">
                  <label htmlFor="cash-received-input" className="text-[10px] text-slate-500 font-extrabold tracking-wider uppercase block">Cash Received</label>
                  <div className="relative mt-1">
                    <span className="absolute left-2.5 top-1.5 text-xs text-slate-400 font-mono font-bold">{currencySymbol}</span>
                    <input
                      id="cash-received-input"
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      value={cashReceived}
                      onChange={e => setCashReceived(e.target.value)}
                      className="w-full pl-6 pr-2.5 py-1.5 bg-white border border-gray-300 rounded-lg text-xs font-mono font-bold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div className="w-1/2 border-l border-gray-200 pl-4">
                  <span className="text-[10px] text-slate-500 font-extrabold tracking-wider uppercase block">Change Back</span>
                  <p className="text-base font-mono font-extrabold text-emerald-600 mt-1">
                    {currencySymbol}{cashChange.toFixed(2)}
                  </p>
                </div>
              </div>
            )}

            {paymentMethod === 'Split' && (
              <div className="bg-slate-50 p-3 rounded-xl border border-gray-200 space-y-2.5 shadow-inner">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-slate-500 font-extrabold uppercase tracking-wide">Enter Splits</span>
                  <span className="text-[10px] font-mono font-bold text-blue-600">Sum must = {currencySymbol}{cartTotal.toFixed(2)}</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label htmlFor="split-cash-input" className="text-[9px] text-slate-500 font-extrabold block uppercase mb-1">Cash Amount</label>
                    <input
                      id="split-cash-input"
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      value={splitCash}
                      onChange={e => setSplitCash(e.target.value)}
                      className="w-full px-2 py-1.5 bg-white border border-gray-300 rounded-lg text-xs font-mono font-bold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label htmlFor="split-card-input" className="text-[9px] text-slate-500 font-extrabold block uppercase mb-1">Card Amount</label>
                    <input
                      id="split-card-input"
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      value={splitCard}
                      onChange={e => setSplitCard(e.target.value)}
                      className="w-full px-2 py-1.5 bg-white border border-gray-300 rounded-lg text-xs font-mono font-bold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label htmlFor="split-mobile-input" className="text-[9px] text-slate-500 font-extrabold block uppercase mb-1">M-Money Amount</label>
                    <input
                      id="split-mobile-input"
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      value={splitMobile}
                      onChange={e => setSplitMobile(e.target.value)}
                      className="w-full px-2 py-1.5 bg-white border border-gray-300 rounded-lg text-xs font-mono font-bold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>
            )}

            {paymentMethod === 'Card' && (
              <div className="text-center py-3 px-2 bg-blue-50/50 border border-blue-200 rounded-xl text-xs text-blue-800 flex items-center justify-center gap-2">
                <span className="h-2 w-2 rounded-full bg-blue-600 animate-ping"></span>
                <span className="font-semibold">Smart Card Terminal online. Insert / tap customer chip card...</span>
              </div>
            )}

            {paymentMethod === 'Mobile Money' && (
              <div className="text-center py-3 px-2 bg-amber-50/80 border border-amber-200 rounded-xl text-xs text-amber-800 flex items-center justify-center gap-2">
                <span className="h-2 w-2 rounded-full bg-amber-600 animate-ping"></span>
                <span className="font-semibold">Integrated USSD QR push active. Waiting on pin confirmation...</span>
              </div>
            )}
          </div>
        </div>

        </div>

        {/* Primary Checkout Button */}
        <div className="p-4 bg-slate-50 border-t border-gray-200 flex gap-2">
          <button
            type="button"
            disabled={cart.length === 0}
            onClick={handleProcessCheckout}
            className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-black text-sm uppercase tracking-wider rounded-xl flex items-center justify-center gap-2 shadow-sm focus:outline-hidden focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-blue-600 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer hover:shadow-md"
          >
            <Check className="h-5 w-5 stroke-3" /> RING UP & SETTLE INVOICE
          </button>
        </div>

      </div>

      {/* SHORTCUT LEGEND MODAL */}
      {showShortcutLegend && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-[#081225] text-white p-6 rounded-2xl max-w-sm w-full border border-gray-700 shadow-xl">
            <h4 className="text-sm font-bold uppercase tracking-wider mb-4 border-b border-gray-800 pb-2">Terminal Keyboard Hotkeys</h4>
            <ul className="space-y-3 font-mono text-xs">
              <li className="flex justify-between border-b border-gray-900 pb-1.5"><span className="text-blue-400 font-bold">[F2]</span> <span>Focus Barcode Scan Entry</span></li>
              <li className="flex justify-between border-b border-gray-900 pb-1.5"><span className="text-blue-400 font-bold">[F4]</span> <span>Toggle this shortcuts menu</span></li>
              <li className="flex justify-between border-b border-gray-900 pb-1.5"><span className="text-blue-400 font-bold">[F8]</span> <span>Set checkout method to CASH</span></li>
              <li className="flex justify-between border-b border-gray-900 pb-1.5"><span className="text-blue-400 font-bold">[F9]</span> <span>Set checkout method to CARD</span></li>
            </ul>
            <button 
              onClick={() => setShowShortcutLegend(false)}
              className="mt-6 w-full py-2 bg-gray-800 hover:bg-gray-700 transition-colors uppercase tracking-widest text-[10px] font-bold rounded-lg"
            >
              Close Menu
            </button>
          </div>
        </div>
      )}

      {/* POS RECEIPT PREVIEW POPUP */}
      {showReceiptModal && lastCheckoutSale && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4 overflow-y-auto">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white text-gray-800 p-6 rounded-2xl max-w-md w-full border border-gray-300 shadow-2xl space-y-4"
          >
            
            {/* Header control */}
            <div className="flex justify-between items-center border-b border-gray-150 pb-2">
              <span className="text-xs font-bold font-sans text-gray-500 uppercase tracking-widest">Printable Receipt Preview</span>
              <button 
                onClick={() => setShowReceiptModal(false)}
                className="text-xs font-bold text-gray-400 hover:text-black"
              >
                ✕ Close
              </button>
            </div>

            {/* Offline sync note */}
            {!online && (
              <div className="p-2.5 bg-yellow-50 border border-yellow-200 text-yellow-800 text-[11px] rounded-lg flex items-center gap-2">
                <WifiOff className="h-4 w-4" />
                <span>Device is **Offline**. Receipt cached and queued for sync validation.</span>
              </div>
            )}

            {/* Receipt Template Selection Tabs */}
            <div className="bg-slate-100 p-1 rounded-xl grid grid-cols-2 gap-1 border border-slate-200 shadow-inner">
              <button
                type="button"
                onClick={() => setReceiptStyle('thermal')}
                className={`py-2 text-xs font-extrabold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  receiptStyle === 'thermal'
                    ? 'bg-[#081225] text-white shadow-sm'
                    : 'bg-transparent text-slate-600 hover:text-slate-800 hover:bg-slate-200/50'
                }`}
              >
                <span>🧾</span> Thermal (80mm)
              </button>
              <button
                type="button"
                onClick={() => setReceiptStyle('corporate')}
                className={`py-2 text-xs font-extrabold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  receiptStyle === 'corporate'
                    ? 'bg-[#081225] text-white shadow-sm'
                    : 'bg-transparent text-slate-600 hover:text-slate-800 hover:bg-slate-200/50'
                }`}
              >
                <span>🏢</span> Corporate A5
              </button>
            </div>

            {/* Receipt Wrapper (Dynamic Layouts depending on selected look-and-feel template) */}
            {receiptStyle === 'corporate' ? (
              /* Corporate Invoice Mode */
              <div id="invoice-sheet" className="p-5 bg-white border border-slate-200 rounded-xl text-xs leading-relaxed font-sans shadow-xs space-y-4 text-slate-800">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-extrabold text-sm text-slate-950 tracking-tight">ASCENT ENTERPRISES</h3>
                    <p className="text-[10px] text-slate-500 font-medium mt-0.5">Corporate Headquarters</p>
                    <p className="text-[9px] text-slate-400">725 Financial Boulevard, NY</p>
                  </div>
                  <div className="text-right">
                    <span className="px-2 py-0.5 bg-blue-50 text-blue-800 text-[8px] font-extrabold rounded-sm uppercase tracking-wider block border border-blue-200">INVOICE SHEET</span>
                    <p className="text-[8px] font-mono text-slate-450 mt-1">REF: {lastCheckoutSale.invoiceNumber.substring(lastCheckoutSale.invoiceNumber.indexOf('-') + 1)}</p>
                  </div>
                </div>

                <div className="border-t border-slate-100 my-1"></div>

                <div className="grid grid-cols-2 gap-3 text-[10px] bg-slate-50 p-2.5 border border-slate-150 rounded-lg">
                  <div className="space-y-0.5">
                    <p className="font-extrabold text-slate-900 text-[9px] uppercase tracking-wide">Invoice Info</p>
                    <p className="text-[9px] text-slate-600"><span className="text-slate-400">Ref:</span> {lastCheckoutSale.invoiceNumber}</p>
                    <p className="text-[9px] text-slate-600"><span className="text-slate-400">Date:</span> {new Date(lastCheckoutSale.date).toLocaleDateString()}</p>
                  </div>
                  <div className="space-y-0.5">
                    <p className="font-extrabold text-slate-900 text-[9px] uppercase tracking-wide">Client Details</p>
                    <p className="text-[9px] text-slate-600"><span className="text-slate-400">Client:</span> {lastCheckoutSale.customerName || 'General Walk-In'}</p>
                    <p className="text-[9px] text-slate-600"><span className="text-slate-400">Type:</span> {lastCheckoutSale.paymentMethod}</p>
                  </div>
                </div>

                {/* Items layout */}
                <div className="space-y-1.5">
                  <div className="grid grid-cols-12 font-extrabold text-slate-400 tracking-wider text-[8px] uppercase border-b border-slate-100 pb-1">
                    <span className="col-span-7">Item Description</span>
                    <span className="col-span-2 text-center">Qty</span>
                    <span className="col-span-3 text-right">Ext Price</span>
                  </div>
                  <div className="space-y-1 max-h-[140px] overflow-y-auto pr-1">
                    {lastCheckoutSale.items.map((item, idx) => (
                      <div key={idx} className="grid grid-cols-12 text-[10px] py-0.5 border-b border-slate-50">
                        <div className="col-span-7 truncate pr-1">
                          <p className="font-bold text-slate-800 leading-tight">{item.name}</p>
                          <span className="text-[8px] text-slate-400 font-mono">{item.sku}</span>
                        </div>
                        <span className="col-span-2 text-center self-center text-slate-600 font-medium">{item.quantity}</span>
                        <span className="col-span-3 text-right self-center font-bold text-slate-900">{currencySymbol}{item.total.toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Totals table summary */}
                <div className="flex justify-end pt-1">
                  <div className="w-2/3 space-y-0.5 text-[10px] border-t border-slate-100 pt-2">
                    <div className="flex justify-between text-slate-500"><span>Subtotal</span> <span className="font-mono text-slate-800">{currencySymbol}{lastCheckoutSale.subtotal.toFixed(2)}</span></div>
                    {lastCheckoutSale.discount > 0 && (
                      <div className="flex justify-between text-rose-600"><span>Flat Discount</span> <span className="font-mono">-{currencySymbol}{lastCheckoutSale.discount.toFixed(2)}</span></div>
                    )}
                    <div className="flex justify-between text-slate-500"><span>Sales Tax ({storeTaxRate}%)</span> <span className="font-mono text-slate-800">{currencySymbol}{lastCheckoutSale.tax.toFixed(2)}</span></div>
                    <div className="flex justify-between font-black text-xs text-slate-950 pt-1.5 border-t border-slate-200 mt-1">
                      <span>Total Invoice Due</span> <span className="font-mono text-blue-600">{currencySymbol}{lastCheckoutSale.total.toFixed(2)}</span>
                    </div>
                  </div>
                </div>

                <div className="text-center text-[8px] text-slate-400 pt-1.5 border-t border-slate-100 flex flex-col items-center gap-0.5">
                  <p className="font-extrabold text-slate-500">THANK YOU FOR YOUR PATRONAGE</p>
                  <p>Certified by Ascent Enterprises Financial Network.</p>
                </div>
              </div>
            ) : (
              /* Original Thermal Sheet */
              <div id="invoice-sheet" className="p-4 bg-gray-50 border border-dashed border-gray-300 rounded-lg text-xs leading-relaxed font-mono">
                <div className="text-center space-y-1 mb-4">
                  <h3 className="font-extrabold text-base tracking-tight text-gray-900 uppercase">Ascent Terminals</h3>
                  <p className="text-[10px] text-gray-500">725 Financial Boulevard, New York, NY</p>
                  <p className="text-[10px] text-gray-500">Tel: +1 (212) 555-5000</p>
                  <div className="border-t border-gray-200 my-2"></div>
                </div>

                <div className="space-y-1 text-[11px]">
                  <div className="flex justify-between"><span>INVOICE:</span> <span className="font-bold text-gray-900">{lastCheckoutSale.invoiceNumber}</span></div>
                  <div className="flex justify-between"><span>DATE/TIME:</span> <span>{new Date(lastCheckoutSale.date).toLocaleString()}</span></div>
                  <div className="flex justify-between"><span>CASHIER:</span> <span>{lastCheckoutSale.cashierName} (ID: {lastCheckoutSale.cashierId})</span></div>
                  {lastCheckoutSale.customerName && (
                    <div className="flex justify-between"><span>CUSTOMER:</span> <span>{lastCheckoutSale.customerName}</span></div>
                  )}
                  <div className="flex justify-between"><span>STATUS:</span> <span className="text-emerald-700 bg-emerald-50 px-1 font-bold">COMPLETED</span></div>
                </div>

                {/* Items Table */}
                <div className="border-t border-b border-gray-200 border-dashed my-3 py-2 space-y-1">
                  <div className="grid grid-cols-12 font-bold text-gray-900 pb-1 mb-1 border-b border-gray-100 text-[10px]">
                    <span className="col-span-6">ITEM</span>
                    <span className="col-span-2 text-center">QTY</span>
                    <span className="col-span-4 text-right">TOTAL</span>
                  </div>
                  {lastCheckoutSale.items.map((item, idx) => (
                    <div key={idx} className="grid grid-cols-12 text-[10px]">
                      <span className="col-span-6 truncate pr-1">{item.name}</span>
                      <span className="col-span-2 text-center">{item.quantity}</span>
                      <span className="col-span-4 text-right font-bold">{currencySymbol}{item.total.toFixed(2)}</span>
                    </div>
                  ))}
                </div>

                {/* Totals */}
                <div className="space-y-1 pt-1 text-[11px]">
                  <div className="flex justify-between"><span>SUBTOTAL</span> <span>{currencySymbol}{lastCheckoutSale.subtotal.toFixed(2)}</span></div>
                  {lastCheckoutSale.discount > 0 && (
                    <div className="flex justify-between text-red-500"><span>DISCOUNT</span> <span>-{currencySymbol}{lastCheckoutSale.discount.toFixed(2)}</span></div>
                  )}
                  <div className="flex justify-between"><span>SALES TAX ({storeTaxRate}%)</span> <span>{currencySymbol}{lastCheckoutSale.tax.toFixed(2)}</span></div>
                  <div className="flex justify-between font-bold text-sm text-gray-900 pt-1 border-t border-gray-200">
                    <span>TOTAL PAID</span> <span>{currencySymbol}{lastCheckoutSale.total.toFixed(2)}</span>
                  </div>
                </div>

                {/* Payment Details */}
                <div className="mt-3 pt-2 border-t border-gray-200 text-[10px] text-gray-500 text-center">
                  <p>Settlement pathway: <span className="font-bold text-gray-700">{lastCheckoutSale.paymentMethod}</span></p>
                  {lastCheckoutSale.paymentMethod === 'Split' && lastCheckoutSale.paymentBreakdown && (
                    <p className="mt-0.5">
                      (Cash: {currencySymbol}{lastCheckoutSale.paymentBreakdown.cash?.toFixed(2) || '0.00'} | 
                       Card: {currencySymbol}{lastCheckoutSale.paymentBreakdown.card?.toFixed(2) || '0.00'} | 
                       M-Money: {currencySymbol}{lastCheckoutSale.paymentBreakdown.mobileMoney?.toFixed(2) || '0.00'})
                    </p>
                  )}
                </div>

                {/* Barcode Mock */}
                <div className="mt-5 text-center flex flex-col items-center justify-center space-y-1">
                  <div className="bg-gray-800 h-9 w-44 tracking-widest flex items-center justify-center text-white/90 text-xs font-mono font-normal">
                    ||||| | ||||| | ||| | ||| || ||
                  </div>
                  <span className="text-[9px] text-gray-400 font-mono">{lastCheckoutSale.invoiceNumber}</span>
                </div>

                <div className="text-center font-bold text-[9px] text-gray-400 mt-4 leading-normal">
                  Thank you for shopping at Ascent Enterprises.<br />
                  System generated invoice.
                </div>
              </div>
            )}

            {/* Email Electronic Receipt Section */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
              <label className="block font-bold text-gray-700 uppercase tracking-wider text-[10px] flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-blue-600" /> Email Electronic Receipt
              </label>
              <form onSubmit={handleEmailReceipt} className="flex gap-2">
                <input
                  type="email"
                  required
                  placeholder="customer@domain.com"
                  value={emailInput}
                  onChange={e => {
                    setEmailInput(e.target.value);
                    if (emailSentStatus === 'success') {
                      setEmailSentStatus('idle');
                    }
                  }}
                  disabled={isSendingEmail}
                  className="flex-grow px-2.5 py-1.5 bg-white border border-gray-300 rounded-lg text-xs focus:ring-1 focus:ring-blue-500 focus:outline-hidden text-gray-800 disabled:bg-gray-100 disabled:text-gray-400"
                />
                <button
                  type="submit"
                  disabled={isSendingEmail || !emailInput}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold font-mono tracking-wide transition flex items-center justify-center gap-1.5 cursor-pointer ${
                    emailSentStatus === 'success'
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      : 'bg-[#081225] hover:bg-[#122240] text-white disabled:opacity-50 disabled:cursor-not-allowed'
                  }`}
                >
                  {isSendingEmail ? (
                    <>
                      <span className="animate-spin text-sm">⌛</span> Sending...
                    </>
                  ) : emailSentStatus === 'success' ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-white" /> Sent!
                    </>
                  ) : (
                    <>
                      <Send className="h-3.5 w-3.5" /> Dispatch
                    </>
                  )}
                </button>
              </form>
              {emailSentStatus === 'success' && (
                <div className="text-[10px] text-emerald-700 font-medium animate-pulse flex items-center gap-1">
                  <span>✓</span> Receipt PDF successfully compiled and dispatched to <strong className="underline">{emailInput}</strong>.
                </div>
              )}
            </div>

            {/* Print / Download / Done actions */}
            <div className="space-y-2.5 pt-2">
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    alert('Command sent to default ESC/POS thermal receipt compiler (80mm width).');
                  }}
                  className="py-2.5 bg-gray-100 hover:bg-gray-200 font-bold text-xs uppercase tracking-wider rounded-xl text-gray-700 border border-gray-200 transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span className="text-sm">⎙</span> Print Receipt
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  className="py-2.5 bg-emerald-50 hover:bg-emerald-100 font-bold text-xs uppercase tracking-wider rounded-xl text-emerald-700 border border-emerald-200 transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <FileDown className="h-3.5 w-3.5" /> Download PDF
                </button>
              </div>
              <button
                type="button"
                onClick={() => setShowReceiptModal(false)}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 font-bold text-xs uppercase tracking-wider text-white rounded-xl transition cursor-pointer text-center flex items-center justify-center"
              >
                Okay, Done
              </button>
            </div>
            
          </motion.div>
        </div>
      )}

    </div>
  );
}
