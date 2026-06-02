import React, { useState, useEffect } from 'react';
import { 
  Product, 
  Customer, 
  Supplier, 
  Sale, 
  Expense, 
  Employee, 
  AuditLog, 
  StoreSettings 
} from './types';
import { 
  INITIAL_PRODUCTS, 
  INITIAL_CUSTOMERS, 
  INITIAL_SUPPLIERS, 
  INITIAL_SALES, 
  INITIAL_EXPENSES, 
  INITIAL_EMPLOYEES, 
  INITIAL_AUDIT_LOGS, 
  DEFAULT_SETTINGS 
} from './demoData';

// Subcomponents
import CashRegister from './components/CashRegister';
import InventoryManager from './components/InventoryManager';
import AnalyticsDashboard from './components/AnalyticsDashboard';
import SalesHistory from './components/SalesHistory';
import CustomerManager from './components/CustomerManager';
import SupplierManager from './components/SupplierManager';
import ExpenseManager from './components/ExpenseManager';
import EmployeeManager from './components/EmployeeManager';

// Icons
import { 
  LayoutDashboard, 
  ShoppingCart, 
  Layers, 
  History, 
  Users, 
  Contact, 
  Wallet, 
  UserSquare, 
  Settings, 
  Wifi, 
  WifiOff, 
  Bell, 
  ChevronDown, 
  RefreshCw, 
  CloudLightning, 
  CheckCircle,
  HelpCircle,
  AlertCircle,
  Calendar,
  Menu,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

type ModuleType = 
  | 'pos' 
  | 'inventory' 
  | 'sales_journal' 
  | 'customers' 
  | 'suppliers' 
  | 'analytics' 
  | 'expenses' 
  | 'employees' 
  | 'settings';

export default function App() {
  // Navigation Module
  const [activeModule, setActiveModule] = useState<ModuleType>('pos');

  // Database States powered by LocalStorage persistence
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);

  // Active terminal clerk / Customer assignment
  const [selectedCashier, setSelectedCashier] = useState<Employee | null>(null);
  const [activeCustomer, setActiveCustomer] = useState<Customer | null>(null);

  // Connectivity Sync state machine widgets
  const [online, setOnline] = useState<boolean>(true);
  const [syncQueue, setSyncQueue] = useState<Sale[]>([]);
  const [syncingProgress, setSyncingProgress] = useState(false);
  const [syncPhase, setSyncPhase] = useState<'idle' | 'auth' | 'uploading' | 'finished'>('idle');

  // Top header panels toggles
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileDrawer, setShowProfileDrawer] = useState(false);
  const [showMobileNav, setShowMobileNav] = useState(false);

  // Real-time local timezone clock
  const [currentTime, setCurrentTime] = useState(new Date());

  // Bootstrap data loading cycle
  useEffect(() => {
    // Utility to get/init LocalStorage
    const getOrSetLocalStorage = <T,>(key: string, defaultData: T): T => {
      const existing = localStorage.getItem(key);
      if (existing) {
        try {
          return JSON.parse(existing) as T;
        } catch (e) {
          console.error(`Local cache parse failure for ${key}`);
        }
      }
      localStorage.setItem(key, JSON.stringify(defaultData));
      return defaultData;
    };

    // Load datasets
    const p = getOrSetLocalStorage<Product[]>('ascent_products', INITIAL_PRODUCTS);
    const c = getOrSetLocalStorage<Customer[]>('ascent_customers', INITIAL_CUSTOMERS);
    const s = getOrSetLocalStorage<Supplier[]>('ascent_suppliers', INITIAL_SUPPLIERS);
    const sa = getOrSetLocalStorage<Sale[]>('ascent_sales', INITIAL_SALES);
    const ex = getOrSetLocalStorage<Expense[]>('ascent_expenses', INITIAL_EXPENSES);
    const em = getOrSetLocalStorage<Employee[]>('ascent_employees', INITIAL_EMPLOYEES);
    const au = getOrSetLocalStorage<AuditLog[]>('ascent_audit_logs', INITIAL_AUDIT_LOGS);
    const se = getOrSetLocalStorage<StoreSettings>('ascent_settings', DEFAULT_SETTINGS);

    setProducts(p);
    setCustomers(c);
    setSuppliers(s);
    setSales(sa);
    setExpenses(ex);
    setEmployees(em);
    setAuditLogs(au);
    setSettings(se);

    // Default clerk set to Michael Chen
    const defaultClerk = em.find(e => e.role === 'Manager') || em[0];
    setSelectedCashier(defaultClerk);

    // Clock ticker timer
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // Save to LocalStorage helper
  const updateProductsAndLocalPersist = (newProducts: Product[]) => {
    setProducts(newProducts);
    localStorage.setItem('ascent_products', JSON.stringify(newProducts));
  };

  const updateSalesAndLocalPersist = (newSales: Sale[]) => {
    setSales(newSales);
    localStorage.setItem('ascent_sales', JSON.stringify(newSales));
  };

  const updateCustomersAndLocalPersist = (newCustomers: Customer[]) => {
    setCustomers(newCustomers);
    localStorage.setItem('ascent_customers', JSON.stringify(newCustomers));
  };

  const updateExpensesAndLocalPersist = (newExpenses: Expense[]) => {
    setExpenses(newExpenses);
    localStorage.setItem('ascent_expenses', JSON.stringify(newExpenses));
  };

  const updateEmployeesAndLocalPersist = (newEmployees: Employee[]) => {
    setEmployees(newEmployees);
    localStorage.setItem('ascent_employees', JSON.stringify(newEmployees));
  };

  const updateSuppliersAndLocalPersist = (newSuppliers: Supplier[]) => {
    setSuppliers(newSuppliers);
    localStorage.setItem('ascent_suppliers', JSON.stringify(newSuppliers));
  };

  const appendAuditLog = (action: string, module: string, status: 'Success' | 'Warning' | 'Error' = 'Success') => {
    const freshLog: AuditLog = {
      id: `log-${Date.now()}`,
      timestamp: new Date().toISOString(),
      user: selectedCashier?.name || 'System Auto',
      role: selectedCashier?.role || 'Daemon',
      action,
      module,
      status
    };
    const nextLogs = [freshLog, ...auditLogs];
    setAuditLogs(nextLogs);
    localStorage.setItem('ascent_audit_logs', JSON.stringify(nextLogs));
  };

  // --- ACTIONS & MODULE WORKFLOWS ---

  // 1. Process Sale Checkout
  const handleCheckoutSale = (salePayload: Omit<Sale, 'id' | 'invoiceNumber' | 'date'>) => {
    const randomInv = `INV-2026-${Math.floor(Math.random() * 9000) + 1000}`;
    const freshSale: Sale = {
      ...salePayload,
      id: `sale-${Date.now()}`,
      invoiceNumber: randomInv,
      date: new Date().toISOString(),
      localOnly: !online
    };

    // Deduct stock levels in products state immediately
    const nextProducts = products.map(p => {
      const matchBuy = salePayload.items.find(bi => bi.productId === p.id);
      if (matchBuy) {
        return {
          ...p,
          stock: Math.max(0, p.stock - matchBuy.quantity),
          status: p.stock - matchBuy.quantity === 0 
            ? 'out_of_stock' as const 
            : p.stock - matchBuy.quantity <= p.minStock 
              ? 'low_stock' as const 
              : p.status
        };
      }
      return p;
    });
    updateProductsAndLocalPersist(nextProducts);

    // Accrue loyalty points for assigned client
    if (salePayload.customerId) {
      const nextCustomers = customers.map(c => {
        if (c.id === salePayload.customerId) {
          const addedPoints = Math.floor(salePayload.total * 0.1); // 10% cash back in points
          return {
            ...c,
            loyaltyPoints: c.loyaltyPoints + addedPoints,
            totalSpent: c.totalSpent + salePayload.total
          };
        }
        return c;
      });
      updateCustomersAndLocalPersist(nextCustomers);
    }

    // Inc sales value for Cashier
    if (selectedCashier) {
      const nextClerks = employees.map(e => {
        if (e.id === selectedCashier.id) {
          return {
            ...e,
            salesCount: e.salesCount + 1,
            totalSales: e.totalSales + salePayload.total
          };
        }
        return e;
      });
      updateEmployeesAndLocalPersist(nextClerks);
    }

    if (!online) {
      // Caching Standalone buffer queue
      setSyncQueue(prev => [...prev, freshSale]);
      appendAuditLog(`Offline checkout INV ${randomInv} pooled to sync buffer.`, 'POS/Sales', 'Warning');
    } else {
      // Direct commit
      updateSalesAndLocalPersist([freshSale, ...sales]);
      appendAuditLog(`Settled commercial transaction ${randomInv} ($${salePayload.total.toFixed(2)})`, 'POS/Checkout', 'Success');
    }
  };

  // 2. Issue Invoice Refund
  const handleRefundSale = (id: string) => {
    const saleToRefund = sales.find(s => s.id === id);
    if (!saleToRefund) return;

    // Refund Stock Level Restore loop
    const nextProducts = products.map(p => {
      const matchRefund = saleToRefund.items.find(ri => ri.productId === p.id);
      if (matchRefund) {
        const nextStock = p.stock + matchRefund.quantity;
        return {
          ...p,
          stock: nextStock,
          status: nextStock > p.minStock ? 'active' as const : p.status
        };
      }
      return p;
    });
    updateProductsAndLocalPersist(nextProducts);

    // Flip status to refunded in index
    const nextSales = sales.map(s => {
      if (s.id === id) {
        return { ...s, status: 'Refunded' as const };
      }
      return s;
    });

    updateSalesAndLocalPersist(nextSales);
    appendAuditLog(`Refund approved and fulfilled for receipt: ${saleToRefund.invoiceNumber}`, 'POS/Refunds', 'Warning');
  };

  // 3. Add Inventory item
  const handleAddProduct = (itemData: Omit<Product, 'id'>) => {
    const freshProduct: Product = {
      ...itemData,
      id: `prod-${Date.now()}`
    };
    updateProductsAndLocalPersist([freshProduct, ...products]);
    appendAuditLog(`Enrolled new retail SKU model: ${itemData.name}`, 'Inventory', 'Success');
  };

  // 4. Edit Inventory parameters
  const handleEditProduct = (p: Product) => {
    const nextProducts = products.map(old => old.id === p.id ? p : old);
    updateProductsAndLocalPersist(nextProducts);
    appendAuditLog(`Modified details on parameter: SKU ${p.sku}`, 'Inventory', 'Success');
  };

  // 5. Delete Inventory item
  const handleDeleteProduct = (id: string) => {
    const deletedName = products.find(p => p.id === id)?.name || '';
    const filtered = products.filter(p => p.id !== id);
    updateProductsAndLocalPersist(filtered);
    appendAuditLog(`Product entry deleted permanently: ${deletedName}`, 'Inventory', 'Warning');
  };

  // 6. CRM customer enlist
  const handleAddCustomer = (cPayload: Omit<Customer, 'id' | 'loyaltyPoints' | 'totalSpent'>) => {
    const freshCustomer: Customer = {
      ...cPayload,
      id: `cust-${Date.now().toString().slice(-4)}`,
      loyaltyPoints: 10, // starting bonus
      totalSpent: 0
    };
    updateCustomersAndLocalPersist([freshCustomer, ...customers]);
    appendAuditLog(`Registered customer VIP logs: ${cPayload.name}`, 'CRM/Loyalty', 'Success');
  };

  // 7. Wholesaler partner enlist
  const handleAddSupplier = (sPayload: Omit<Supplier, 'id'>) => {
    const freshSupp: Supplier = {
      ...sPayload,
      id: `supp-${Date.now().toString().slice(-4)}`
    };
    updateSuppliersAndLocalPersist([freshSupp, ...suppliers]);
    appendAuditLog(`Registered procurement supplier: ${sPayload.name}`, 'Procurement', 'Success');
  };

  // 8. Book Costs Ledger
  const handleAddExpense = (ePayload: Omit<Expense, 'id' | 'status'>) => {
    const freshExp: Expense = {
      ...ePayload,
      id: `exp-${Date.now()}`,
      status: 'Approved'
    };
    updateExpensesAndLocalPersist([freshExp, ...expenses]);
    appendAuditLog(`Booked overhead bill ${ePayload.category} ($${ePayload.amount.toFixed(2)})`, 'Finance', 'Success');
  };

  // 9. Clock Manager Shift statuses
  const handleClockAction = (id: string, clockState: 'Clocked In' | 'Clocked Out') => {
    const nextEmps = employees.map(e => {
      if (e.id === id) {
        return {
          ...e,
          status: clockState,
          lastClockIn: clockState === 'Clocked In' ? new Date().toISOString() : e.lastClockIn
        };
      }
      return e;
    });
    updateEmployeesAndLocalPersist(nextEmps);
    
    const empName = employees.find(e => e.id === id)?.name || 'Clerk';
    appendAuditLog(`${empName} finalized shift checkpoint: state changes to ${clockState}`, 'Access Control', 'Success');
  };

  // 10. Manual router sync logic (Offline -> Online Reconnection sequence)
  const triggerSynchronizeQueue = () => {
    if (syncQueue.length === 0) {
      alert('Internal terminal buffer queues are already fully reconciled.');
      return;
    }

    setSyncingProgress(true);
    setSyncPhase('auth');

    // Simulate nice corporate authentication and data reconciliation progress
    setTimeout(() => {
      setSyncPhase('uploading');
      
      setTimeout(() => {
        // Concatenate all offline sales into active index
        const cleanedQueue = syncQueue.map(sq => ({ ...sq, localOnly: false }));
        updateSalesAndLocalPersist([...cleanedQueue, ...sales]);
        
        // Empty queue
        setSyncQueue([]);
        setSyncPhase('finished');

        setTimeout(() => {
          setSyncingProgress(false);
          setSyncPhase('idle');
          appendAuditLog('Successfully synchronized local cashier buffer with master cloud servers.', 'System/Sync', 'Success');
        }, 1200);

      }, 1500);

    }, 1200);
  };

  // Toggle router status
  const handleConnectionToggle = () => {
    const targetState = !online;
    setOnline(targetState);
    if (targetState) {
      appendAuditLog('Network router link recovered. Auto-validate pending queues.', 'System/Status', 'Success');
    } else {
      appendAuditLog('System switched to Offline Localhost fallback. Safe transactions caching engaged.', 'System/Status', 'Warning');
    }
  };

  // Computed alert indicators for top bar
  const totalWarningsCount = products.filter(p => p.stock <= p.minStock).length;

  return (
    <div id="application-container" className="min-h-screen bg-[#F3F4F6] text-[#111827] flex font-sans antialiased">
      
      {/* 1. LEFT SIDEBAR: CORPORATE BRANDING & NAV CHIPS */}
      <aside id="nav-sidebar" className="w-19 flex-col justify-between bg-[#081225] text-gray-300 md:w-64 hidden md:flex shrink-0 border-r border-gray-950/20 shadow-lg">
        
        {/* Brand visual header */}
        <div className="p-5 flex items-center space-x-3 bg-gray-950/30 border-b border-gray-900/50">
          <div className="bg-[#2563EB] h-9 w-9 rounded-xl flex items-center justify-center font-black text-white text-base shadow-lg tracking-wider">
            A
          </div>
          <div className="truncate">
            <span className="font-extrabold text-white text-sm block tracking-widest font-mono">ASCENT</span>
            <span className="text-[9px] uppercase tracking-wider text-blue-400 font-bold block">Enterprise POS</span>
          </div>
        </div>

        {/* Navigation list modules */}
        <nav id="sidebar-nav-container" className="flex-grow p-4 space-y-1 overflow-y-auto">
          {[
            { id: 'pos', label: 'Cash Register', icon: ShoppingCart },
            { id: 'inventory', label: 'Inventory Master', icon: Layers },
            { id: 'sales_journal', label: 'Sales History', icon: History },
            { id: 'customers', label: 'Customers CRM', icon: Users },
            { id: 'suppliers', label: 'Suppliers Portal', icon: Contact },
            { id: 'analytics', label: 'Predictive Analytics', icon: LayoutDashboard },
            { id: 'expenses', label: 'Expense books', icon: Wallet },
            { id: 'employees', label: 'Access & shift roster', icon: UserSquare },
            { id: 'settings', label: 'Store configuration', icon: Settings }
          ].map(module => {
            const Icon = module.icon;
            const isSelected = activeModule === module.id;

            return (
              <button
                key={module.id}
                onClick={() => setActiveModule(module.id as ModuleType)}
                className={`w-full py-2.5 px-3.5 rounded-xl flex items-center gap-3.5 text-xs font-semibold justify-start transition-all cursor-pointer ${
                  isSelected 
                    ? 'bg-[#2563EB] text-white shadow-xs font-bold' 
                    : 'text-gray-450 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon className="h-4.5 w-4.5 shrink-0" />
                <span className="truncate">{module.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Sidebar Bottom Status: Router status, Sync states, manual connectivity switch */}
        <div id="connectivity-banner" className="p-4 bg-gray-950/20 border-t border-gray-900/40 space-y-3">
          
          <div className="p-3 bg-[#0d1b33] rounded-xl border border-gray-800 space-y-2 text-xxs">
            <div className="flex items-center justify-between">
              <span className="text-gray-400">Terminal Node</span>
              <span className="font-bold text-gray-500 font-mono">NY-T101</span>
            </div>

            {/* Offline/Online indicators */}
            <div className="flex items-center justify-between">
              <span className="text-gray-400">Internet Link</span>
              <span className={`font-bold flex items-center gap-1 ${online ? 'text-green-500' : 'text-amber-500'}`}>
                {online ? (
                  <><Wifi className="h-3.5 w-3.5 inline text-green-500" /> ONLINE</>
                ) : (
                  <><WifiOff className="h-3.5 w-3.5 inline text-amber-500" /> STANDALONE</>
                )}
              </span>
            </div>

            {/* Local changes queue counts */}
            {syncQueue.length > 0 && (
              <div className="pt-2 border-t border-gray-850 flex items-center justify-between text-yellow-500 font-bold">
                <span>Standalone Buffer</span>
                <button 
                  onClick={triggerSynchronizeQueue}
                  className="px-2 py-0.5 bg-yellow-500/10 text-yellow-500 border border-yellow-500/20 rounded hover:bg-yellow-500 hover:text-black font-semibold uppercase tracking-wider text-[9px] transition"
                >
                  Sync ({syncQueue.length})
                </button>
              </div>
            )}
          </div>

          {/* Toggle router internet link */}
          <button
            onClick={handleConnectionToggle}
            className={`w-full py-2 font-bold text-[10px] uppercase tracking-wider rounded-xl transition flex items-center justify-center gap-1 cursor-pointer ${
              online 
                ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20 hover:bg-amber-500 hover:text-black' 
                : 'bg-green-600 hover:bg-green-700 text-white shadow-xs'
            }`}
          >
            {online ? 'Simulate Offline Link' : 'Restore Digital Link'}
          </button>
        </div>

      </aside>

      {/* 2. MAIN APPLICATION CONTENT AREA */}
      <div className="flex-grow flex flex-col min-w-0">
        
        {/* TOP RESPONSIVE HEADER BAR */}
        <header id="topbar-header" className="bg-white h-16 border-b border-gray-200 px-6 flex items-center justify-between shrink-0 shadow-xxs">
          
          <div className="flex items-center space-x-3">
            {/* Mobile Nav Drawer button */}
            <button
              id="mobile-drawer-trigger"
              onClick={() => setShowMobileNav(true)}
              className="bg-[#2563EB] hover:bg-blue-700 text-white p-2 rounded-lg md:hidden flex items-center justify-center cursor-pointer transition-colors"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4.5 w-4.5" />
            </button>
            
            <span className="hidden md:inline text-xs font-bold text-gray-400 capitalize bg-gray-50 border border-gray-150 rounded px-2.5 py-1 font-mono">
              Terminal: May 2026 Shift
            </span>

            {/* Time ticking clock */}
            <span className="text-[10px] font-mono font-bold text-gray-500 opacity-80 flex items-center gap-1.5 bg-gray-100 rounded px-2.5 py-1">
              <Calendar className="h-3 w-3 text-sky-600" /> UTC: {currentTime.toISOString().replace('T', ' ').substring(0,19)}
            </span>
          </div>

          <div className="flex items-center space-x-4">
            
            {/* Active Clerk status */}
            {selectedCashier && (
              <div 
                className="flex items-center space-x-2 border border-gray-200 rounded-lg py-1 px-2.5 cursor-pointer hover:bg-gray-50"
                onClick={() => setActiveModule('employees')}
                title="Swop cashier shifts"
              >
                <span className="text-sm">🔑</span>
                <div className="text-left font-sans text-xs">
                  <span className="font-bold text-gray-800 leading-tight block truncate max-w-[120px]">{selectedCashier.name}</span>
                  <span className="text-[9px] text-gray-400 tracking-wider font-semibold block leading-none">{selectedCashier.role} Shift</span>
                </div>
              </div>
            )}

            {/* Warning Alarm notifications trigger */}
            <div className="relative">
              <button 
                onClick={() => setShowNotifications(prev => !prev)}
                className="p-2 border border-gray-200 rounded-lg text-gray-500 hover:text-black hover:bg-gray-100 transition relative"
              >
                <Bell className="h-4.5 w-4.5" />
                {totalWarningsCount > 0 && (
                  <span className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-red-600"></span>
                )}
              </button>

              {/* Warnings Notification Drawer drop */}
              <AnimatePresence>
                {showNotifications && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    className="absolute right-0 mt-2.5 w-80 bg-white border border-gray-300 rounded-xl shadow-xl z-50 p-4 space-y-2.5"
                  >
                    <div className="flex justify-between items-center border-b border-gray-100 pb-1.5">
                      <span className="text-xs font-bold text-gray-900 uppercase tracking-widest flex items-center gap-1"><AlertCircle className="h-3.5 w-3.5 text-red-500" /> Active System Alerts</span>
                      <button onClick={() => setShowNotifications(false)} className="text-xs font-bold text-gray-400 hover:text-black">✕</button>
                    </div>

                    <div className="space-y-1.5 max-h-56 overflow-y-auto pr-0.5 text-xxs leading-snug">
                      {products.filter(p => p.stock <= p.minStock).map(p => (
                        <div key={p.id} className="p-2 bg-amber-50 border border-amber-220 text-amber-800 rounded-lg">
                          Low Stock Alert: <b>{p.name}</b> counts are down to <b>{p.stock} units</b> (minimun set to {p.minStock}).
                        </div>
                      ))}
                      {syncQueue.length > 0 && (
                        <div className="p-2 bg-blue-50 border border-blue-200 text-blue-800 rounded-lg">
                          Local Queue: <b>{syncQueue.length} tickets</b> waiting to compile once network router is toggled online.
                        </div>
                      )}
                      {products.filter(p => p.stock <= p.minStock).length === 0 && syncQueue.length === 0 && (
                        <p className="text-gray-400 py-4 text-center font-medium">All systems green. No alerts active.</p>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

          </div>
        </header>

        {/* CORE CONTAINER MAIN DASHBOARD MODULE GRIDS */}
        <main id="main-scrollable-canvas" className="flex-grow p-6 overflow-y-auto">
          {products.length === 0 ? (
            <div className="py-24 text-center text-gray-400 flex flex-col items-center justify-center">
              <RefreshCw className="h-10 w-10 text-blue-500 animate-spin mb-4" />
              <p className="text-xs font-bold text-gray-700 animate-pulse-slow">Loading financial databases cache ledger...</p>
            </div>
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
                key={activeModule}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="h-full"
              >
                {activeModule === 'pos' && (
                  <CashRegister
                    products={products}
                    customers={customers}
                    activeCustomer={activeCustomer}
                    setActiveCustomer={setActiveCustomer}
                    onCheckout={handleCheckoutSale}
                    online={online}
                    selectedCashier={selectedCashier || { id: 'emp-1', name: 'Alice Walker' }}
                    storeTaxRate={settings.taxRate}
                    currencySymbol={settings.currencySymbol}
                  />
                )}

                {activeModule === 'inventory' && (
                  <InventoryManager
                    products={products}
                    onAddProduct={handleAddProduct}
                    onEditProduct={handleEditProduct}
                    onDeleteProduct={handleDeleteProduct}
                    currencySymbol={settings.currencySymbol}
                  />
                )}

                {activeModule === 'sales_journal' && (
                  <SalesHistory
                    sales={sales}
                    products={products}
                    onRefundSale={handleRefundSale}
                    currencySymbol={settings.currencySymbol}
                  />
                )}

                {activeModule === 'customers' && (
                  <CustomerManager
                    customers={customers}
                    onAddCustomer={handleAddCustomer}
                  />
                )}

                {activeModule === 'suppliers' && (
                  <SupplierManager
                    suppliers={suppliers}
                    onAddSupplier={handleAddSupplier}
                  />
                )}

                {activeModule === 'analytics' && (
                  <AnalyticsDashboard
                    sales={sales}
                    products={products}
                    currencySymbol={settings.currencySymbol}
                  />
                )}

                {activeModule === 'expenses' && (
                  <ExpenseManager
                    expenses={expenses}
                    onAddExpense={handleAddExpense}
                    currencySymbol={settings.currencySymbol}
                  />
                )}

                {activeModule === 'employees' && (
                  <EmployeeManager
                    employees={employees}
                    selectedCashier={selectedCashier || employees[0]}
                    onSetCashier={setSelectedCashier}
                    auditLogs={auditLogs}
                    onClockAction={handleClockAction}
                    currencySymbol={settings.currencySymbol}
                  />
                )}

                {activeModule === 'settings' && (
                  <div className="bg-white p-6 rounded-2xl border border-gray-150 shadow-xs max-w-2xl space-y-6">
                    <div className="border-b border-gray-100 pb-3 flex items-center gap-1.5 text-sm font-bold text-gray-900 uppercase">
                      <Settings className="h-5 w-5" /> Config Store Details
                    </div>

                    <div className="grid grid-cols-2 gap-4 text-xs font-medium">
                      <div>
                        <label className="text-gray-400 block mb-1">Commercial Store Name</label>
                        <input
                          type="text"
                          value={settings.storeName}
                          onChange={e => setSettings({ ...settings, storeName: e.target.value })}
                          className="w-full p-2 border border-gray-300 rounded-lg text-xs"
                        />
                      </div>
                      <div>
                        <label className="text-gray-400 block mb-1">Sales VAT Tax Rate (%)</label>
                        <input
                          type="number"
                          value={settings.taxRate}
                          onChange={e => setSettings({ ...settings, taxRate: parseFloat(e.target.value) || 0 })}
                          className="w-full p-2 border border-gray-300 rounded-lg text-xs"
                        />
                      </div>

                      <div className="col-span-2">
                        <label className="text-gray-400 block mb-1">Corporate Headquarters Address</label>
                        <input
                          type="text"
                          value={settings.storeAddress}
                          onChange={e => setSettings({ ...settings, storeAddress: e.target.value })}
                          className="w-full p-2 border border-gray-300 rounded-lg text-xs"
                        />
                      </div>

                      <div>
                        <label className="text-gray-400 block mb-1">Selected Terminal code Layout</label>
                        <span className="font-mono bg-gray-50 border border-gray-200 text-gray-700 block p-2 rounded-lg font-bold text-center">
                          {settings.currentStoreName}
                        </span>
                      </div>

                      <div>
                        <label className="text-gray-400 block mb-1">Receipt Printing Header width</label>
                        <select
                          value={settings.printerWidthMm}
                          onChange={e => setSettings({ ...settings, printerWidthMm: parseInt(e.target.value) })}
                          className="w-full p-2 border border-gray-300 rounded-lg text-xs font-semibold"
                        >
                          <option value="80"> ESC/POS ribbon - 80mm</option>
                          <option value="58"> Slim format - 58mm</option>
                        </select>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-gray-100 flex justify-end gap-2 text-xs font-bold">
                      <button
                        onClick={() => {
                          localStorage.setItem('ascent_settings', JSON.stringify(settings));
                          alert('Store modifications persisted successfully in master terminal logs.');
                        }}
                        className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg uppercase tracking-wide cursor-pointer flex items-center gap-1 shadow-xs"
                      >
                        Save Configuration
                      </button>
                    </div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          )}
        </main>
      </div>

      {/* SYNC RUNNING DIALOG OVERLAY MODE */}
      <AnimatePresence>
        {syncingProgress && (
          <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white p-6 rounded-2xl max-w-sm w-full border border-gray-200 overflow-hidden shadow-2xl space-y-4 text-center"
            >
              <div className="relative mx-auto h-12 w-12 flex items-center justify-center">
                <RefreshCw className="h-8 w-8 text-blue-600 animate-spin" />
              </div>

              {syncPhase === 'auth' && (
                <div className="space-y-1.5 animate-pulse-slow">
                  <h4 className="text-sm font-bold text-[#081225] uppercase tracking-wide">Validating Node credentials</h4>
                  <p className="text-xs text-gray-400">Synchronizing terminal private keys with server endpoint security layer...</p>
                </div>
              )}

              {syncPhase === 'uploading' && (
                <div className="space-y-1.5">
                  <h4 className="text-sm font-bold text-sky-600 uppercase tracking-wide animate-pulse-slow font-sans">Uploading buffered invoices</h4>
                  <p className="text-xs text-gray-400 font-mono">Pushing {syncQueue.length} sales receipts to server cloud database...</p>
                </div>
              )}

              {syncPhase === 'finished' && (
                <div className="space-y-1.5 text-center flex flex-col items-center">
                  <CheckCircle className="h-10 w-10 text-emerald-600 mb-1" />
                  <h4 className="text-sm font-bold text-emerald-600 uppercase tracking-wide">Validation complete</h4>
                  <p className="text-[11px] text-gray-400">All local queues successfully integrated. Stock lists re-aligned.</p>
                </div>
              )}

            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MOBILE CORNER DRAWER SHEET */}
      <AnimatePresence>
        {showMobileNav && (
          <div className="fixed inset-0 z-50 flex md:hidden" id="mobile-nav-overlay">
            {/* Backdrop slide clickout */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowMobileNav(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-xs"
            />
            {/* Drawer Sliding body layout */}
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 26, stiffness: 220 }}
              className="relative w-72 bg-[#081225] text-gray-300 flex flex-col justify-between shadow-2xl border-r border-gray-950/25"
            >
              {/* Header inside drawer */}
              <div className="p-5 flex items-center justify-between bg-gray-950/30 border-b border-gray-900/50">
                <div className="flex items-center space-x-3">
                  <div className="bg-[#2563EB] h-9 w-9 rounded-xl flex items-center justify-center font-black text-white text-base shadow-lg tracking-wider">
                    A
                  </div>
                  <div>
                    <span className="font-extrabold text-white text-sm block tracking-widest font-mono">ASCENT</span>
                    <span className="text-[9px] uppercase tracking-wider text-blue-400 font-bold block">Enterprise POS</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowMobileNav(false)}
                  className="p-1.5 rounded-lg bg-gray-900/50 hover:bg-gray-800 text-gray-400 hover:text-white cursor-pointer transition-colors"
                  aria-label="Close navigation menu"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Navigation list modules */}
              <nav className="flex-grow p-4 space-y-1.5 overflow-y-auto">
                {[
                  { id: 'pos', label: 'Cash Register', icon: ShoppingCart },
                  { id: 'inventory', label: 'Inventory Master', icon: Layers },
                  { id: 'sales_journal', label: 'Sales History', icon: History },
                  { id: 'customers', label: 'Customers CRM', icon: Users },
                  { id: 'suppliers', label: 'Suppliers Portal', icon: Contact },
                  { id: 'analytics', label: 'Predictive Analytics', icon: LayoutDashboard },
                  { id: 'expenses', label: 'Expense books', icon: Wallet },
                  { id: 'employees', label: 'Access & shift roster', icon: UserSquare },
                  { id: 'settings', label: 'Store configuration', icon: Settings }
                ].map(module => {
                  const Icon = module.icon;
                  const isSelected = activeModule === module.id;

                  return (
                    <button
                      key={module.id}
                      onClick={() => {
                        setActiveModule(module.id as ModuleType);
                        setShowMobileNav(false);
                      }}
                      className={`w-full py-3 px-4 rounded-xl flex items-center gap-3.5 text-sm font-semibold justify-start transition-all cursor-pointer ${
                        isSelected 
                          ? 'bg-[#2563EB] text-white shadow-md font-bold' 
                          : 'text-gray-300 hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      <Icon className="h-5 w-5 shrink-0 animate-pulse-slow" />
                      <span className="truncate">{module.label}</span>
                    </button>
                  );
                })}
              </nav>

              {/* Sidebar Bottom Sync Status */}
              <div className="p-4 bg-gray-950/20 border-t border-gray-900/40 space-y-3">
                <div className="p-3 bg-[#0d1b33] rounded-xl border border-gray-800 space-y-2 text-xxs">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">Terminal Node</span>
                    <span className="font-bold text-gray-500 font-mono">NY-T101</span>
                  </div>

                  {/* Offline/Online indicators */}
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">Internet Link</span>
                    <span className={`font-bold flex items-center gap-1 ${online ? 'text-green-500' : 'text-amber-500'}`}>
                      {online ? (
                        <><Wifi className="h-3.5 w-3.5 inline text-green-500" /> ONLINE</>
                      ) : (
                        <><WifiOff className="h-3.5 w-3.5 inline text-amber-500" /> STANDALONE</>
                      )}
                    </span>
                  </div>

                  {/* Local changes queue counts */}
                  {syncQueue.length > 0 && (
                    <div className="pt-2 border-t border-gray-850 flex items-center justify-between text-yellow-500 font-bold">
                      <span>Standalone Buffer</span>
                      <button 
                        onClick={() => {
                          triggerSynchronizeQueue();
                          setShowMobileNav(false);
                        }}
                        className="px-2 py-0.5 bg-yellow-500/10 text-yellow-500 border border-yellow-500/20 rounded hover:bg-yellow-500 hover:text-black font-semibold uppercase tracking-wider text-[9px] transition"
                      >
                        Sync ({syncQueue.length})
                      </button>
                    </div>
                  )}
                </div>

                {/* Toggle router internet link */}
                <button
                  onClick={() => {
                    handleConnectionToggle();
                    setShowMobileNav(false);
                  }}
                  className={`w-full py-2.5 font-bold text-xs uppercase tracking-wider rounded-xl transition flex items-center justify-center gap-1 cursor-pointer ${
                    online 
                      ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20 hover:bg-amber-500 hover:text-black' 
                      : 'bg-green-600 hover:bg-green-700 text-white shadow-sm'
                  }`}
                >
                  {online ? 'Simulate Offline Link' : 'Restore Digital Link'}
                </button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
