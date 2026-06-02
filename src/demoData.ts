import { Product, Customer, Supplier, Sale, Expense, Employee, AuditLog, StoreSettings } from './types';

// Helper to generate dates relative to current local time (2026-05-26)
const getDateOffset = (days: number, hours: number = 0, mins: number = 0): string => {
  const date = new Date('2026-05-26T10:07:15Z');
  date.setDate(date.getDate() - days);
  date.setHours(date.getHours() - hours);
  date.setMinutes(date.getMinutes() - mins);
  return date.toISOString();
};

export const INITIAL_PRODUCTS: Product[] = [
  // Beverages
  {
    id: 'prod-1',
    name: 'Premium Espresso Whole Beans 1kg',
    sku: 'BEV-ESP-001',
    barcode: '841022100115',
    category: 'Beverages',
    price: 24.99,
    cost: 11.50,
    stock: 45,
    minStock: 10,
    imageUrl: '☕',
    status: 'active',
    description: '100% Arabica artisanal organic espresso pre-roasted whole beans.'
  },
  {
    id: 'prod-2',
    name: 'Matcha Green Tea Powder Kyoto 250g',
    sku: 'BEV-MTC-002',
    barcode: '490130512115',
    category: 'Beverages',
    price: 18.50,
    cost: 8.20,
    stock: 8,
    minStock: 12,
    imageUrl: '🍵',
    status: 'low_stock',
    description: 'Ceremonial grade pure stoneground green tea powder import from Kyoto.'
  },
  {
    id: 'prod-3',
    name: 'Mineral Water Accord Case (24x500ml)',
    sku: 'BEV-WTR-003',
    barcode: '023305122115',
    category: 'Beverages',
    price: 12.99,
    cost: 4.50,
    stock: 60,
    minStock: 15,
    imageUrl: '💧',
    status: 'active',
    description: 'Natural pure spring water bottled at the source with electrolyte minerals.'
  },

  // Electronics & Gadgets
  {
    id: 'prod-4',
    name: 'MagCharge Dual Wireless Pad 15W',
    sku: 'TEC-CHG-101',
    barcode: '880609012351',
    category: 'Electronics',
    price: 59.99,
    cost: 22.00,
    stock: 14,
    minStock: 5,
    imageUrl: '🔌',
    status: 'active',
    description: 'Fast dual coil Qi wireless charging pad and stand for smartphone and watch.'
  },
  {
    id: 'prod-5',
    name: 'AcousticLite Noise Cancelling Earbuds',
    sku: 'TEC-EAR-202',
    barcode: '454873610115',
    category: 'Electronics',
    price: 129.50,
    cost: 55.00,
    stock: 3,
    minStock: 6,
    imageUrl: '🎧',
    status: 'low_stock',
    description: 'Active hybrid ANC bluetooth 5.2 earphones with high fidelity audio drivers.'
  },
  {
    id: 'prod-6',
    name: 'Silicone Matte Protection Sleeve Pro',
    sku: 'TEC-CS-303',
    barcode: '190199120155',
    category: 'Electronics',
    price: 19.99,
    cost: 3.50,
    stock: 0,
    minStock: 8,
    imageUrl: '📱',
    status: 'out_of_stock',
    description: 'Soft micro-weave interior lining impact resistance protective sleeve.'
  },

  // Apparel & Retail
  {
    id: 'prod-7',
    name: 'Signature Cotton Oxford Shirt (Blue/M)',
    sku: 'APP-OXF-001',
    barcode: '735002131234',
    category: 'Apparel',
    price: 45.00,
    cost: 16.50,
    stock: 22,
    minStock: 5,
    imageUrl: '👕',
    status: 'active',
    description: 'Premium brushed cotton classic custom fit oxford collared dress shirt.'
  },
  {
    id: 'prod-8',
    name: 'Heritage Denim Slim Fit Jeans (Raw/32)',
    sku: 'APP-DNM-002',
    barcode: '735002131258',
    category: 'Apparel',
    price: 79.90,
    cost: 28.00,
    stock: 18,
    minStock: 4,
    imageUrl: '👖',
    status: 'active',
    description: 'Heavyweight raw selvedge indigo dyed custom tapered fit jeans.'
  },

  // Pharmacy & Personal Care
  {
    id: 'prod-9',
    name: 'Advanced Hydra-Restore Skin Cream 100ml',
    sku: 'PHM-SKN-201',
    barcode: '315256192115',
    category: 'Pharmacy',
    price: 34.00,
    cost: 14.20,
    stock: 25,
    minStock: 10,
    imageUrl: '🧴',
    status: 'active',
    description: 'Deep dermal cellular hydration nourishment containing pure ceramides.'
  },
  {
    id: 'prod-10',
    name: 'All-Day Immunity Vitamin C 1000mg',
    sku: 'PHM-VIT-302',
    barcode: '033984013148',
    category: 'Pharmacy',
    price: 15.99,
    cost: 6.00,
    stock: 40,
    minStock: 12,
    imageUrl: '💊',
    status: 'active',
    description: 'High Absorption pure Vitamin C with citrus bioflavonoids, 120 capsules.'
  },

  // Groceries & Food
  {
    id: 'prod-11',
    name: 'Artisanal Durum Penne Pasta 500g',
    sku: 'GRO-PEN-010',
    barcode: '800030012115',
    category: 'Groceries',
    price: 3.49,
    cost: 1.10,
    stock: 110,
    minStock: 20,
    imageUrl: '🍝',
    status: 'active',
    description: 'Bronze die extruded Italian semolina wheat pasta with rough texture.'
  },
  {
    id: 'prod-12',
    name: 'Himalayan Organic Extra Virgin Olive Oil',
    sku: 'GRO-OIL-022',
    barcode: '400810012115',
    category: 'Groceries',
    price: 14.50,
    cost: 5.80,
    stock: 7,
    minStock: 10,
    imageUrl: '🍾',
    status: 'low_stock',
    description: 'First cold pressed unfiltered monovarietal extra virgin olive oil.'
  }
];

export const INITIAL_CUSTOMERS: Customer[] = [
  { id: 'cust-1', name: 'Sophia Sterling', email: 'sophia@sterlingretail.com', phone: '+1 (555) 234-5678', loyaltyPoints: 340, totalSpent: 1250.40, tier: 'VIP' },
  { id: 'cust-2', name: 'Alexander Wright', email: 'alex.wright@techsys.io', phone: '+1 (555) 345-6789', loyaltyPoints: 125, totalSpent: 420.50, tier: 'Silver' },
  { id: 'cust-3', name: 'Marcus Vance', email: 'm.vance@freelance.org', phone: '+1 (555) 456-7890', loyaltyPoints: 48, totalSpent: 185.00, tier: 'Bronze' },
  { id: 'cust-4', name: 'Elena Rostova', email: 'elena.rostova@designhouse.com', phone: '+1 (555) 567-8901', loyaltyPoints: 620, totalSpent: 2450.99, tier: 'VIP' },
  { id: 'cust-5', name: 'Devon Carter', email: 'devon@carterbuilt.net', phone: '+1 (555) 678-9012', loyaltyPoints: 195, totalSpent: 780.00, tier: 'Gold' }
];

export const INITIAL_SUPPLIERS: Supplier[] = [
  { id: 'supp-1', name: 'Summit Beverage Distributors', contactPerson: 'John Reynolds', email: 'orders@summitbev.com', phone: '(415) 333-8821', category: 'Beverages', status: 'Active' },
  { id: 'supp-2', name: 'AeroTech Gadgets Inc.', contactPerson: 'May Lin', email: 'supply@aerotech.jp', phone: '(650) 441-9922', category: 'Electronics', status: 'Active' },
  { id: 'supp-3', name: 'Heritage Apparel Supply', contactPerson: 'Robert Tailor', email: 'robert@apparelsupply.co', phone: '(212) 555-0100', category: 'Apparel', status: 'Active' },
  { id: 'supp-4', name: 'PharmaCore Wholesalers', contactPerson: 'Dr. Sarah Patel', email: 'sarah.p@pharmacore.com', phone: '(800) 123-4567', category: 'Pharmacy', status: 'Active' }
];

export const INITIAL_EMPLOYEES: Employee[] = [
  { id: 'emp-1', name: 'Alice Walker', role: 'Admin', email: 'alice@enterprise-pos.com', phone: '+1 (555) 888-0001', status: 'Clocked In', pinCode: '1234', salesCount: 145, totalSales: 4890.50, lastClockIn: getDateOffset(0, 3, 10) },
  { id: 'emp-2', name: 'Michael Chen', role: 'Manager', email: 'michael@enterprise-pos.com', phone: '+1 (555) 888-0002', status: 'Clocked In', pinCode: '2233', salesCount: 220, totalSales: 8930.20, lastClockIn: getDateOffset(0, 4, 15) },
  { id: 'emp-3', name: 'Sarah Jenkins', role: 'Cashier', email: 'sarah@enterprise-pos.com', phone: '+1 (555) 888-0003', status: 'Clocked In', pinCode: '4321', salesCount: 52, totalSales: 1540.80, lastClockIn: getDateOffset(0, 2, 40) },
  { id: 'emp-4', name: 'Marcus Brody', role: 'Cashier', email: 'marcus@enterprise-pos.com', phone: '+1 (555) 888-0004', status: 'Clocked Out', pinCode: '9988', salesCount: 198, totalSales: 6325.40, lastClockIn: getDateOffset(1, 8, 0) }
];

export const INITIAL_EXPENSES: Expense[] = [
  { id: 'exp-1', category: 'Rent', amount: 1500.00, date: getDateOffset(15), description: 'Commercial space leasing - Terminal A', paymentMethod: 'Card', status: 'Approved' },
  { id: 'exp-2', category: 'Utilities', amount: 320.50, date: getDateOffset(10), description: 'Electric power grid & water bill', paymentMethod: 'Card', status: 'Approved' },
  { id: 'exp-3', category: 'Packaging', amount: 125.00, date: getDateOffset(4), description: 'Biodegradable shopping bags bulk order', paymentMethod: 'Cash', status: 'Approved' },
  { id: 'exp-4', category: 'Logistics', amount: 85.00, date: getDateOffset(1), description: 'Urgent courier import - stock items', paymentMethod: 'Cash', status: 'Pending' }
];

export const INITIAL_SALES: Sale[] = [
  {
    id: 'sale-1',
    invoiceNumber: 'INV-2026-001',
    date: getDateOffset(0, 8, 30), // Today 8 and half hours ago
    items: [
      { productId: 'prod-1', name: 'Premium Espresso Whole Beans 1kg', sku: 'BEV-ESP-001', quantity: 2, price: 24.99, discountPercentage: 0, total: 49.98 },
      { productId: 'prod-10', name: 'All-Day Immunity Vitamin C 1000mg', sku: 'PHM-VIT-302', quantity: 1, price: 15.99, discountPercentage: 10, total: 14.39 }
    ],
    subtotal: 65.97,
    tax: 9.65,
    discount: 1.60,
    total: 74.02,
    paymentMethod: 'Cash',
    customerId: 'cust-1',
    customerName: 'Sophia Sterling',
    cashierId: 'emp-3',
    cashierName: 'Sarah Jenkins',
    status: 'Completed'
  },
  {
    id: 'sale-2',
    invoiceNumber: 'INV-2026-002',
    date: getDateOffset(0, 5, 10), // Today 5 hours ago
    items: [
      { productId: 'prod-4', name: 'MagCharge Dual Wireless Pad 15W', sku: 'TEC-CHG-101', quantity: 1, price: 59.99, discountPercentage: 0, total: 59.99 },
      { productId: 'prod-5', name: 'AcousticLite Noise Cancelling Earbuds', sku: 'TEC-EAR-202', quantity: 1, price: 129.50, discountPercentage: 5, total: 123.03 }
    ],
    subtotal: 189.49,
    tax: 27.48,
    discount: 6.47,
    total: 210.50,
    paymentMethod: 'Split',
    paymentBreakdown: { cash: 100, card: 110.50 },
    customerId: 'cust-2',
    customerName: 'Alexander Wright',
    cashierId: 'emp-3',
    cashierName: 'Sarah Jenkins',
    status: 'Completed'
  },
  {
    id: 'sale-3',
    invoiceNumber: 'INV-2026-003',
    date: getDateOffset(1, 3, 0), // Yesterday
    items: [
      { productId: 'prod-7', name: 'Signature Cotton Oxford Shirt (Blue/M)', sku: 'APP-OXF-001', quantity: 1, price: 45.00, discountPercentage: 0, total: 45.00 },
      { productId: 'prod-8', name: 'Heritage Denim Slim Fit Jeans (Raw/32)', sku: 'APP-DNM-002', quantity: 1, price: 79.90, discountPercentage: 0, total: 79.90 },
      { productId: 'prod-3', name: 'Mineral Water Accord Case (24x500ml)', sku: 'BEV-WTR-003', quantity: 1, price: 12.99, discountPercentage: 0, total: 12.99 }
    ],
    subtotal: 137.89,
    tax: 20.68,
    discount: 0.00,
    total: 158.57,
    paymentMethod: 'Card',
    customerId: 'cust-5',
    customerName: 'Devon Carter',
    cashierId: 'emp-1',
    cashierName: 'Alice Walker',
    status: 'Completed'
  },
  {
    id: 'sale-4',
    invoiceNumber: 'INV-2026-004',
    date: getDateOffset(2, 6, 20), // 2 days ago
    items: [
      { productId: 'prod-11', name: 'Artisanal Durum Penne Pasta 500g', sku: 'GRO-PEN-010', quantity: 5, price: 3.49, discountPercentage: 0, total: 17.45 },
      { productId: 'prod-1', name: 'Premium Espresso Whole Beans 1kg', sku: 'BEV-ESP-001', quantity: 1, price: 24.99, discountPercentage: 0, total: 24.99 }
    ],
    subtotal: 42.44,
    tax: 6.37,
    discount: 0.00,
    total: 48.81,
    paymentMethod: 'Mobile Money',
    customerId: 'cust-3',
    customerName: 'Marcus Vance',
    cashierId: 'emp-3',
    cashierName: 'Sarah Jenkins',
    status: 'Completed'
  },
  {
    id: 'sale-5',
    invoiceNumber: 'INV-2026-005',
    date: getDateOffset(3, 1, 15), // 3 days ago
    items: [
      { productId: 'prod-9', name: 'Advanced Hydra-Restore Skin Cream 100ml', sku: 'PHM-SKN-201', quantity: 2, price: 34.00, discountPercentage: 15, total: 57.80 }
    ],
    subtotal: 57.80,
    tax: 8.67,
    discount: 10.20,
    total: 56.27,
    paymentMethod: 'Card',
    customerId: 'cust-4',
    customerName: 'Elena Rostova',
    cashierId: 'emp-2',
    cashierName: 'Michael Chen',
    status: 'Completed'
  },
  {
    id: 'sale-6',
    invoiceNumber: 'INV-2026-006',
    date: getDateOffset(4, 4, 5), // 4 days ago
    items: [
      { productId: 'prod-2', name: 'Matcha Green Tea Powder Kyoto 250g', sku: 'BEV-MTC-002', quantity: 3, price: 18.50, discountPercentage: 0, total: 55.50 }
    ],
    subtotal: 55.50,
    tax: 8.33,
    discount: 0.00,
    total: 63.83,
    paymentMethod: 'Cash',
    cashierId: 'emp-4',
    cashierName: 'Marcus Brody',
    status: 'Refunded'
  }
];

export const INITIAL_AUDIT_LOGS: AuditLog[] = [
  { id: 'log-1', timestamp: getDateOffset(0, 0, 15), user: 'Michael Chen', role: 'Manager', action: 'Initiated Manual Database Sync', module: 'System/Sync', status: 'Success' },
  { id: 'log-2', timestamp: getDateOffset(0, 1, 10), user: 'Sarah Jenkins', role: 'Cashier', action: 'Refund Issued for INV-2026-006', module: 'POS/Sales', status: 'Warning' },
  { id: 'log-3', timestamp: getDateOffset(0, 3, 5), user: 'Alice Walker', role: 'Admin', action: 'Stock level updated: BEV-MTC-002 Kyoto Matcha', module: 'Inventory', status: 'Success' },
  { id: 'log-4', timestamp: getDateOffset(1, 0, 0), user: 'System Agent', role: 'Automated', action: 'Daily Cloud Backup Completed', module: 'System/Backup', status: 'Success' },
  { id: 'log-5', timestamp: getDateOffset(1, 4, 30), user: 'Michael Chen', role: 'Manager', action: 'Price modification: MagCharge Pad ($55.00 -> $59.99)', module: 'Inventory', status: 'Success' }
];

export const DEFAULT_SETTINGS: StoreSettings = {
  storeName: 'Ascent Retail Terminal',
  storeAddress: '725 Financial Boulevard, Suite 100, New York, NY 10005',
  storePhone: '+1 (212) 555-5000',
  currencySymbol: '$',
  currencyCode: 'USD',
  taxRate: 15.0, // 15% VAT
  receiptFooter: 'Thank you for shopping at Ascent Enterprises. System generated invoice.',
  autoBackup: true,
  backupIntervalMinutes: 10,
  printerWidthMm: 80,
  multiStoreMode: false,
  currentStoreName: 'Ascent Manhattan - Terminal 1'
};
