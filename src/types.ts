/**
 * Enterprise POS & Inventory System TypeScript Types
 */

export type ProductStatus = 'active' | 'low_stock' | 'out_of_stock';

export interface Product {
  id: string;
  name: string;
  sku: string;
  barcode: string;
  category: string;
  price: number;
  cost: number;
  stock: number;
  minStock: number;
  imageUrl: string;
  status: ProductStatus;
  supplierId?: string;
  description?: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
  discountPercentage: number; // 0 to 100
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  loyaltyPoints: number;
  totalSpent: number;
  tier: 'Bronze' | 'Silver' | 'Gold' | 'VIP';
}

export interface Supplier {
  id: string;
  name: string;
  contactPerson: string;
  email: string;
  phone: string;
  category: string;
  status: 'Active' | 'Inactive';
}

export type PaymentMethod = 'Cash' | 'Card' | 'Mobile Money' | 'Split';

export interface PaymentBreakdown {
  cash?: number;
  card?: number;
  mobileMoney?: number;
}

export interface Sale {
  id: string;
  invoiceNumber: string;
  date: string; // ISO String
  items: {
    productId: string;
    name: string;
    sku: string;
    quantity: number;
    price: number;
    discountPercentage: number;
    total: number;
  }[];
  subtotal: number;
  tax: number;
  discount: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentBreakdown?: PaymentBreakdown;
  customerId?: string;
  customerName?: string;
  cashierId: string;
  cashierName: string;
  status: 'Completed' | 'Refunded';
  localOnly?: boolean; // Set to true if has not been synced to server yet
}

export interface Expense {
  id: string;
  category: string;
  amount: number;
  date: string;
  description: string;
  paymentMethod: string;
  status: 'Approved' | 'Pending';
}

export interface Employee {
  id: string;
  name: string;
  role: 'Admin' | 'Manager' | 'Cashier';
  email: string;
  phone: string;
  status: 'Active' | 'Clocked In' | 'Clocked Out';
  pinCode: string;
  salesCount: number;
  totalSales: number;
  lastClockIn?: string;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  user: string;
  role: string;
  action: string;
  module: string;
  status: 'Success' | 'Warning' | 'Error';
}

export interface StoreSettings {
  storeName: string;
  storeAddress: string;
  storePhone: string;
  currencySymbol: string;
  currencyCode: string;
  taxRate: number; // e.g. 15 for 15%
  receiptFooter: string;
  autoBackup: boolean;
  backupIntervalMinutes: number;
  printerWidthMm: number;
  multiStoreMode: boolean;
  currentStoreName: string;
}
