import React, { useState } from 'react';
import { Product, ProductStatus } from '../types';
import { Search, Plus, Trash2, Edit3, ArrowUpDown, RefreshCw, AlertTriangle, FileUp, FileDown, Layers, DollarSign, Eye, Save } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface InventoryManagerProps {
  products: Product[];
  onAddProduct: (product: Omit<Product, 'id'>) => void;
  onEditProduct: (product: Product) => void;
  onDeleteProduct: (id: string) => void;
  currencySymbol: string;
}

export default function InventoryManager({
  products,
  onAddProduct,
  onEditProduct,
  onDeleteProduct,
  currencySymbol
}: InventoryManagerProps) {
  // Filters & Sorting state
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [stockStatusFilter, setStockStatusFilter] = useState<'All' | 'Low' | 'Out of Stock' | 'Good'>('All');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Sorting
  const [sortField, setSortField] = useState<keyof Product>('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  // Form Modals state
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Form Fields
  const [pName, setPName] = useState('');
  const [pSku, setPSku] = useState('');
  const [pBarcode, setPBarcode] = useState('');
  const [pCategory, setPCategory] = useState('Beverages');
  const [pPrice, setPPrice] = useState('');
  const [pCost, setPCost] = useState('');
  const [pStock, setPStock] = useState('');
  const [pMinStock, setPMinStock] = useState('');
  const [pImg, setPImg] = useState('📦');
  const [pDesc, setPDesc] = useState('');

  // Dropdown categories options
  const categories = ['Beverages', 'Electronics', 'Apparel', 'Pharmacy', 'Groceries', 'Hardware', 'Other'];

  // Inventory Valuations
  const totalStockCount = products.reduce((sum, p) => sum + p.stock, 0);
  const costValuation = products.reduce((sum, p) => sum + (p.stock * p.cost), 0);
  const retailValuation = products.reduce((sum, p) => sum + (p.stock * p.price), 0);
  const totalLowStock = products.filter(p => p.stock > 0 && p.stock <= p.minStock).length;
  const totalDepleted = products.filter(p => p.stock === 0).length;

  // Handle SKU Automatic Generation
  const triggerSkuGen = () => {
    const catCode = pCategory.substring(0, 3).toUpperCase();
    const randNum = Math.floor(Math.random() * 90000) + 10000;
    const cleanName = pName ? pName.substring(0, 3).toUpperCase().replace(/\s/g, 'X') : 'ITEM';
    
    setPSku(`${catCode}-${cleanName}-${randNum}`);
    if (!pBarcode) {
      setPBarcode(`${Math.floor(Math.random() * 900000000000) + 100000000000}`);
    }
  };

  // Open Add Product
  const openAddForm = () => {
    setEditingProduct(null);
    setPName('');
    setPSku('');
    setPBarcode('');
    setPCategory('Beverages');
    setPPrice('');
    setPCost('');
    setPStock('');
    setPMinStock('5');
    setPImg('📦');
    setPDesc('');
    setShowFormModal(true);
  };

  // Open Edit Product
  const openEditForm = (p: Product) => {
    setEditingProduct(p);
    setPName(p.name);
    setPSku(p.sku);
    setPBarcode(p.barcode);
    setPCategory(p.category);
    setPPrice(p.price.toString());
    setPCost(p.cost.toString());
    setPStock(p.stock.toString());
    setPMinStock(p.minStock.toString());
    setPImg(p.imageUrl);
    setPDesc(p.description || '');
    setShowFormModal(true);
  };

  // Submit product
  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pName || !pPrice || !pCost) {
      alert('Missing required info');
      return;
    }

    const priceNum = parseFloat(pPrice) || 0;
    const costNum = parseFloat(pCost) || 0;
    const stockNum = parseInt(pStock) || 0;
    const minStockNum = parseInt(pMinStock) || 0;

    const status: ProductStatus = stockNum === 0 
      ? 'out_of_stock' 
      : stockNum <= minStockNum 
        ? 'low_stock' 
        : 'active';

    const skuToSave = pSku || `SKU-${Date.now().toString().slice(-6)}`;
    const bcodeToSave = pBarcode || `BCODE-${Date.now().toString().slice(-6)}`;

    const pData = {
      name: pName,
      sku: skuToSave,
      barcode: bcodeToSave,
      category: pCategory,
      price: priceNum,
      cost: costNum,
      stock: stockNum,
      minStock: minStockNum,
      imageUrl: pImg,
      status: status,
      description: pDesc
    };

    if (editingProduct) {
      onEditProduct({
        ...pData,
        id: editingProduct.id
      });
    } else {
      onAddProduct(pData);
    }

    setShowFormModal(false);
  };

  // Simulated CSV exports
  const handleCsvExport = () => {
    const csvContent = "data:text/csv;charset=utf-8," 
      + ["ID,Product,SKU,Barcode,Category,Cost,Price,Stock,MinStock"].join(",") + "\n"
      + products.map(p => `"${p.id}","${p.name}","${p.sku}","${p.barcode}","${p.category}",${p.cost},${p.price},${p.stock},${p.minStock}`).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `ascent_terminal_inventory_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Simulated CSV imports
  const handleCsvImportSim = () => {
    const isConfirm = confirm("Simulate reading csv package of 5 items into active dataset?");
    if (isConfirm) {
      const demoImports = [
        { name: 'Oat Milk Organic 1L Barista', sku: 'GRO-MIL-044', barcode: '439908123', category: 'Beverages', price: 5.99, cost: 2.10, stock: 40, minStock: 10, imageUrl: '🥛', status: 'active' as const },
        { name: 'Pure Himalayan Fine Salt 500g', sku: 'GRO-SLT-291', barcode: '881023192', category: 'Groceries', price: 4.50, cost: 1.05, stock: 3, minStock: 15, imageUrl: '🧂', status: 'low_stock' as const },
        { name: 'Recycled Paper Straws (100pcs)', sku: 'BEV-STW-909', barcode: '499092111', category: 'Beverages', price: 3.99, cost: 0.85, stock: 120, minStock: 20, imageUrl: '🥤', status: 'active' as const }
      ];

      demoImports.forEach(item => {
        onAddProduct(item);
      });
      alert('Successfully imported 3 items from Ascent inventory backup module!');
    }
  };

  // Trigger sorting toggler
  const handleSort = (field: keyof Product) => {
    setSortOrder(prev => sortField === field && prev === 'asc' ? 'desc' : 'asc');
    setSortField(field);
  };

  // Filtered Products Dataset
  const queriedAndFiltered = products.filter(product => {
    const code = searchTerm.toLowerCase();
    const matchName = product.name.toLowerCase().includes(code) || 
                      product.sku.toLowerCase().includes(code) || 
                      product.barcode.includes(code);
    const matchCat = selectedCategory === 'All' || product.category === selectedCategory;
    
    let matchStatus = true;
    if (stockStatusFilter === 'Low') {
      matchStatus = product.stock > 0 && product.stock <= product.minStock;
    } else if (stockStatusFilter === 'Out of Stock') {
      matchStatus = product.stock === 0;
    } else if (stockStatusFilter === 'Good') {
      matchStatus = product.stock > product.minStock;
    }

    return matchName && matchCat && matchStatus;
  });

  // Sorted Products Dataset
  const sortedProducts = [...queriedAndFiltered].sort((a, b) => {
    const aValue = a[sortField];
    const bValue = b[sortField];

    if (typeof aValue === 'string' && typeof bValue === 'string') {
      return sortOrder === 'asc' 
        ? aValue.localeCompare(bValue) 
        : bValue.localeCompare(aValue);
    }
    
    if (typeof aValue === 'number' && typeof bValue === 'number') {
      return sortOrder === 'asc' ? aValue - bValue : bValue - aValue;
    }

    return 0;
  });

  // Pagination calculation
  const totalPages = Math.ceil(sortedProducts.length / itemsPerPage);
  const paginatedProducts = sortedProducts.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <div id="inventory-module" className="space-y-6">
      
      {/* Valuation Metrics Summary Rows */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        
        {/* KPI: Total Valuation Cost */}
        <div className="bg-white p-4 rounded-xl border border-gray-150 shadow-xs flex items-center gap-4">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-lg">
            <DollarSign className="h-6 w-6" />
          </div>
          <div>
            <span className="text-[10px] text-gray-400 font-bold uppercase tracking-widest block">Cost Valuation (FIFO)</span>
            <span className="text-base font-mono font-extrabold text-gray-900">{currencySymbol}{costValuation.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
            <span className="text-[10px] text-gray-400 block mt-0.5">Asset investment</span>
          </div>
        </div>

        {/* KPI: Total Retail Valuation */}
        <div className="bg-white p-4 rounded-xl border border-gray-150 shadow-xs flex items-center gap-4">
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-lg">
            <Layers className="h-6 w-6" />
          </div>
          <div>
            <span className="text-[10px] text-gray-400 font-bold uppercase tracking-widest block">Retail Potential Value</span>
            <span className="text-base font-mono font-extrabold text-gray-900">{currencySymbol}{retailValuation.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
            <span className="text-[10px] text-emerald-600 font-semibold block mt-0.5">Markup Margin: +{costValuation > 0 ? (((retailValuation - costValuation) / costValuation) * 100).toFixed(1) : 0}%</span>
          </div>
        </div>

        {/* KPI: Low Stocks tracker */}
        <div className="bg-white p-4 rounded-xl border border-gray-150 shadow-xs flex items-center gap-4">
          <div className="p-3 bg-amber-50 text-amber-600 rounded-lg">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <div>
            <span className="text-[10px] text-gray-400 font-bold uppercase tracking-widest block">Low Stock Alerts</span>
            <span className="text-base font-mono font-extrabold text-amber-600">{totalLowStock} items</span>
            <span className="text-[10px] text-amber-700 block mt-0.5">Need immediate procurement</span>
          </div>
        </div>

        {/* KPI: Out of Stocks */}
        <div className="bg-white p-4 rounded-xl border border-gray-150 shadow-xs flex items-center gap-4">
          <div className="p-3 bg-red-50 text-red-600 rounded-lg">
            <Trash2 className="h-6 w-6" />
          </div>
          <div>
            <span className="text-[10px] text-gray-400 font-bold uppercase tracking-widest block">Stock-Outs</span>
            <span className="text-base font-mono font-extrabold text-red-600">{totalDepleted} items</span>
            <span className="text-[10px] text-red-500 block mt-0.5">Losing potential daily sales</span>
          </div>
        </div>

      </div>

      {/* FILTER & OPERATIONS ROW */}
      <div className="bg-white p-4 rounded-xl border border-gray-150 shadow-xs flex flex-col md:flex-row gap-4 items-center justify-between">
        
        {/* Left Side: Search + Category Filter */}
        <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto flex-grow max-w-3xl">
          <div className="relative flex-grow">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search database by item name, barcode, SKU code..."
              value={searchTerm}
              onChange={e => { setSearchTerm(e.target.value); setCurrentPage(1); }}
              className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-hidden focus:ring-2 focus:ring-blue-600 text-gray-800"
            />
          </div>

          <select
            value={selectedCategory}
            onChange={e => { setSelectedCategory(e.target.value); setCurrentPage(1); }}
            className="px-3 py-2 bg-white border border-gray-300 rounded-lg text-xs text-gray-700 font-semibold"
          >
            <option value="All">All Categories</option>
            {categories.map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <select
            value={stockStatusFilter}
            onChange={e => { setStockStatusFilter(e.target.value as any); setCurrentPage(1); }}
            className="px-3 py-2 bg-white border border-gray-300 rounded-lg text-xs text-gray-700 font-semibold"
          >
            <option value="All">All Stocks</option>
            <option value="Good">In Stock (Good)</option>
            <option value="Low">Low Stock Level</option>
            <option value="Out of Stock">Depleted Stock</option>
          </select>
        </div>

        {/* Right Side: Action toolbar */}
        <div className="flex gap-2 w-full md:w-auto justify-end">
          
          <button
            onClick={handleCsvImportSim}
            className="px-3 py-2 border border-gray-300 font-bold text-xs text-gray-600 bg-white hover:bg-gray-50 rounded-lg flex items-center gap-1.5 transition cursor-pointer"
            title="Import Excel or CSV dataset"
          >
            <FileUp className="h-4 w-4" /> Import
          </button>

          <button
            onClick={handleCsvExport}
            className="px-3 py-2 border border-gray-300 font-bold text-xs text-gray-600 bg-white hover:bg-gray-50 rounded-lg flex items-center gap-1.5 transition cursor-pointer"
            title="Export full catalog to CSV spreadsheet"
          >
            <FileDown className="h-4 w-4" /> Export CSV
          </button>

          <button
            onClick={openAddForm}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 font-bold text-xs text-white rounded-lg flex items-center gap-1.5 shadow-xs transition cursor-pointer"
          >
            <Plus className="h-4 w-4" /> Add Product
          </button>
        </div>

      </div>

      {/* CORE PRODUCTS DATA TABLE */}
      <div className="bg-white rounded-xl border border-gray-150 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 text-gray-500 text-[10px] font-bold uppercase tracking-widest border-b border-gray-200">
                <th className="p-4 w-12 text-center">Icon</th>
                <th 
                  onClick={() => handleSort('name')}
                  className="p-4 cursor-pointer hover:bg-gray-150 transition-colors"
                >
                  <div className="flex items-center gap-1.5">Product Name <ArrowUpDown className="h-3.5 w-3.5 text-gray-400" /></div>
                </th>
                <th 
                  onClick={() => handleSort('sku')} 
                  className="p-4 cursor-pointer hover:bg-gray-150 transition-colors font-sans"
                >
                  <div className="flex items-center gap-1.5">SKU Code <ArrowUpDown className="h-3.5 w-3.5 text-gray-400" /></div>
                </th>
                <th p-4 className="p-4">Barcode</th>
                <th 
                  onClick={() => handleSort('category')}
                  className="p-4 cursor-pointer hover:bg-gray-150 transition-colors"
                >
                  <div className="flex items-center gap-1.5">Category <ArrowUpDown className="h-3.5 w-3.5 text-gray-400" /></div>
                </th>
                <th 
                  onClick={() => handleSort('cost')}
                  className="p-4 text-right cursor-pointer hover:bg-gray-150 transition-colors"
                >
                  <div className="flex items-center gap-1.5 justify-end">Cost <ArrowUpDown className="h-3.5 w-3.5 text-gray-400" /></div>
                </th>
                <th 
                  onClick={() => handleSort('price')}
                  className="p-4 text-right cursor-pointer hover:bg-gray-150 transition-colors"
                >
                  <div className="flex items-center gap-1.5 justify-end">Price <ArrowUpDown className="h-3.5 w-3.5 text-gray-400" /></div>
                </th>
                <th 
                  onClick={() => handleSort('stock')}
                  className="p-4 text-right cursor-pointer hover:bg-gray-150 transition-colors"
                >
                  <div className="flex items-center gap-1.5 justify-end">Stock Level <ArrowUpDown className="h-3.5 w-3.5 text-gray-400" /></div>
                </th>
                <th className="p-4 text-center">Status Badge</th>
                <th className="p-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-xs">
              {paginatedProducts.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-16 text-center text-gray-400 font-medium">
                    No corporate products matching key qualifiers could be parsed in local store registers.
                  </td>
                </tr>
              ) : (
                paginatedProducts.map(product => {
                  const isOutOfStock = product.stock === 0;
                  const isLowStock = product.stock > 0 && product.stock <= product.minStock;

                  return (
                    <tr key={product.id} className="hover:bg-gray-50 transition-colors">
                      <td className="p-4 text-2xl text-center">{product.imageUrl || '📦'}</td>
                      
                      {/* Name Details */}
                      <td className="p-4">
                        <div>
                          <p className="font-bold text-gray-900 leading-tight">{product.name}</p>
                          {product.description && (
                            <p className="text-[10px] text-gray-400 truncate max-w-sm mt-0.5 font-normal">{product.description}</p>
                          )}
                        </div>
                      </td>

                      {/* Codes & Details */}
                      <td className="p-4 font-mono font-semibold text-gray-600">{product.sku}</td>
                      <td className="p-4 font-mono text-gray-400">{product.barcode || '-'}</td>
                      
                      {/* Category */}
                      <td className="p-4">
                        <span className="px-2.5 py-1 bg-gray-100 text-gray-800 rounded-md font-sans font-bold text-[10px] uppercase">
                          {product.category}
                        </span>
                      </td>

                      {/* Pricing */}
                      <td className="p-4 text-right font-mono font-medium text-gray-600">
                        {currencySymbol}{product.cost.toFixed(2)}
                      </td>
                      <td className="p-4 text-right font-mono font-bold text-blue-600">
                        {currencySymbol}{product.price.toFixed(2)}
                      </td>

                      {/* Quantity */}
                      <td className="p-4 text-right font-mono font-extrabold">
                        <span className={isOutOfStock ? 'text-red-600' : isLowStock ? 'text-amber-500' : 'text-gray-900'}>
                          {product.stock}
                        </span>
                        <span className="text-[10px] text-gray-400 font-normal"> / Min: {product.minStock}</span>
                      </td>

                      {/* Badge indicator */}
                      <td className="p-4 text-center">
                        {isOutOfStock ? (
                          <span className="px-2 py-0.5 bg-red-105 border border-red-200 text-red-600 rounded-lg text-[9px] font-bold uppercase tracking-wider">
                            Depleted
                          </span>
                        ) : isLowStock ? (
                          <span className="px-2 py-0.5 bg-amber-105 border border-amber-200 text-amber-600 rounded-lg text-[9px] font-bold uppercase tracking-wider">
                            Low Alert
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 bg-green-105 border border-green-200 text-green-600 rounded-lg text-[9px] font-bold uppercase tracking-wider">
                            Healthy Qty
                          </span>
                        )}
                      </td>

                      {/* Actions buttons */}
                      <td className="p-4">
                        <div className="flex gap-2 justify-center items-center">
                          <button
                            onClick={() => openEditForm(product)}
                            className="p-1 px-2 border border-gray-200 text-gray-500 hover:text-blue-600 hover:bg-gray-100 rounded-md transition-colors font-semibold flex items-center gap-1"
                            title="Edit product parameters"
                          >
                            <Edit3 className="h-3 w-3" /> Edit
                          </button>
                          <button
                            onClick={() => {
                              if (confirm(`Remove "${product.name}" from POS system database logs?`)) {
                                onDeleteProduct(product.id);
                              }
                            }}
                            className="p-1 border border-gray-200 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                            title="Delete entry"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* PAGINATION PANEL FOOTER */}
        {totalPages > 1 && (
          <div className="p-4 bg-gray-50 border-t border-gray-150 flex items-center justify-between text-xs text-gray-600">
            <span>
              Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, sortedProducts.length)} of {sortedProducts.length} log values
            </span>
            <div className="flex space-x-1 font-mono">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(prev => prev - 1)}
                className="px-2 py-1 bg-white border border-gray-300 rounded-md hover:bg-gray-150 disabled:opacity-40 transition"
              >
                ◀ Prev
              </button>
              {Array.from({ length: totalPages }, (_, idx) => (
                <button
                  key={idx}
                  onClick={() => setCurrentPage(idx + 1)}
                  className={`px-2.5 py-1 rounded-md transition ${
                    currentPage === idx + 1 
                      ? 'bg-blue-600 text-white font-extrabold' 
                      : 'bg-white border border-gray-300 hover:bg-gray-100'
                  }`}
                >
                  {idx + 1}
                </button>
              ))}
              <button
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(prev => prev + 1)}
                className="px-2 py-1 bg-white border border-gray-300 rounded-md hover:bg-gray-150 disabled:opacity-40 transition"
              >
                Next ▶
              </button>
            </div>
          </div>
        )}
      </div>

      {/* MODAL FOR ADD / EDIT PRODUCTS */}
      <AnimatePresence>
        {showFormModal && (
          <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4 overflow-y-auto">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl max-w-xl w-full border border-gray-200 overflow-hidden shadow-2xl"
            >
              <div className="p-4 bg-[#081225] text-white flex justify-between items-center">
                <h3 className="text-sm font-bold uppercase tracking-wider flex items-center gap-1.5">
                  <Layers className="h-4 w-4" />
                  {editingProduct ? 'Modifying Registered Terminal Product' : 'Enrolling New Inventory Product'}
                </h3>
                <button onClick={() => setShowFormModal(false)} className="text-gray-400 hover:text-white font-bold">✕</button>
              </div>

              <form onSubmit={handleSaveProduct} className="p-6 space-y-4">
                
                {/* 1. Main Titles */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block">Product Title / Designation *</label>
                    <input
                      required
                      type="text"
                      placeholder="e.g. Certified Organic Espresso Roast..."
                      value={pName}
                      onChange={e => setPName(e.target.value)}
                      className="mt-1 w-full p-2.5 bg-gray-50 border border-gray-300 rounded-lg text-xs font-semibold focus:outline-hidden focus:ring-2 focus:ring-blue-600 text-gray-800"
                    />
                  </div>
                </div>

                {/* 2. Categorization & Icons representation */}
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block font-sans">Visual Avatar</label>
                    <select
                      value={pImg}
                      onChange={e => setPImg(e.target.value)}
                      className="mt-1 w-full p-2.5 bg-gray-50 border border-gray-300 rounded-lg text-xs text-center"
                    >
                      <option value="🍺">🍺 Beverage Soda</option>
                      <option value="☕">☕ Coffee Blend</option>
                      <option value="🍵">🍵 Teacup / Matcha</option>
                      <option value="🧴">🧴 Skin Lotion</option>
                      <option value="💊">💊 Vitamin Pill</option>
                      <option value="👕">👕 Oxford Shirt</option>
                      <option value="👖">👖 Apparel Jeans</option>
                      <option value="🍝">🍝 Penne Pasta</option>
                      <option value="🍾">🍾 Premium Oil</option>
                      <option value="📱">📱 Smart Mobile</option>
                      <option value="🎧">🎧 Audio Headset</option>
                      <option value="🔌">🔌 Charger Stand</option>
                      <option value="📦">📦 General Box</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block">Target Category</label>
                    <select
                      value={pCategory}
                      onChange={e => setPCategory(e.target.value)}
                      className="mt-1 w-full p-2.5 bg-gray-50 border border-gray-300 rounded-lg text-xs"
                    >
                      {categories.filter(c => c !== 'All').map(c => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block invisible">SKU trigger</span>
                    <button
                      type="button"
                      onClick={triggerSkuGen}
                      className="mt-1.5 w-full py-2 border border-blue-200 text-blue-700 hover:bg-blue-50 font-bold text-xxs tracking-wider uppercase rounded-lg transition"
                    >
                      Auto generate SKU
                    </button>
                  </div>
                </div>

                {/* Codes input */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block font-sans">SKU SKU-BAR-ID</label>
                    <input
                      type="text"
                      placeholder="e.g. BEV-MAT-01"
                      value={pSku}
                      onChange={e => setPSku(e.target.value)}
                      className="mt-1 w-full p-2 font-mono text-xs uppercase bg-gray-50 border border-gray-300 rounded-lg text-gray-800"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block font-sans">Universal Barcode</label>
                    <input
                      type="text"
                      placeholder="e.g. 749019234"
                      value={pBarcode}
                      onChange={e => setPBarcode(e.target.value)}
                      className="mt-1 w-full p-2 font-mono text-xs bg-gray-50 border border-gray-300 rounded-lg text-gray-800"
                    />
                  </div>
                </div>

                {/* 4. Pricing details */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block">Acquisition Cost ($) *</label>
                    <input
                      required
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      value={pCost}
                      onChange={e => setPCost(e.target.value)}
                      className="mt-1 w-full p-2.5 bg-gray-50 border border-gray-300 rounded-lg text-xs font-mono text-gray-800"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block">Selling Price ($) *</label>
                    <input
                      required
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      value={pPrice}
                      onChange={e => setPPrice(e.target.value)}
                      className="mt-1 w-full p-2.5 bg-gray-50 border border-gray-300 rounded-lg text-xs font-mono text-gray-800 text-blue-600 font-bold"
                    />
                  </div>
                </div>

                {/* Stock levels */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block">Starting Stock Quantities</label>
                    <input
                      type="number"
                      placeholder="0"
                      value={pStock}
                      onChange={e => setPStock(e.target.value)}
                      className="mt-1 w-full p-2.5 bg-gray-50 border border-gray-300 rounded-lg text-xs font-mono text-gray-800"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block">Low Stock Minimum Alert Limit</label>
                    <input
                      type="number"
                      placeholder="5"
                      value={pMinStock}
                      onChange={e => setPMinStock(e.target.value)}
                      className="mt-1 w-full p-2.5 bg-gray-50 border border-gray-300 rounded-lg text-xs font-mono text-gray-800"
                    />
                  </div>
                </div>

                <div className="pt-2">
                  <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block">Retail Description / Catalog Copy</label>
                  <textarea
                    rows={2}
                    placeholder="Provide short detailed specs or comments on source warehouse supply lot ..."
                    value={pDesc}
                    onChange={e => setPDesc(e.target.value)}
                    className="mt-1 w-full p-2 bg-gray-50 border border-gray-300 rounded-lg text-xs text-gray-800"
                  />
                </div>

                {/* Submit actions buttons */}
                <div className="flex gap-2 justify-end pt-4 border-t border-gray-150">
                  <button
                    type="button"
                    onClick={() => setShowFormModal(false)}
                    className="px-4 py-2 border border-gray-300 rounded-lg text-xs text-gray-650 hover:bg-gray-50 transition"
                  >
                    Cancel Action
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs uppercase tracking-wider rounded-lg flex items-center gap-1.5 shadow-xs transition"
                  >
                    <Save className="h-4 w-4" />
                    {editingProduct ? 'Commit Changes' : 'Enroll Asset'}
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
