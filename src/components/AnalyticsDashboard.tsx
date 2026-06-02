import React, { useState, useEffect } from 'react';
import { Sale, Product } from '../types';
import { TrendingUp, Award, DollarSign, PieChart, ShoppingBag, BrainCircuit, RefreshCw, Star, Info, Zap, Calendar } from 'lucide-react';
import { motion } from 'motion/react';

interface AnalyticsDashboardProps {
  sales: Sale[];
  products: Product[];
  currencySymbol: string;
}

export default function AnalyticsDashboard({
  sales,
  products,
  currencySymbol
}: AnalyticsDashboardProps) {
  // AI predictions state
  const [aiReport, setAiReport] = useState<string>('');
  const [loadingAi, setLoadingAi] = useState(false);
  const [activeKpiPeriod, setActiveKpiPeriod] = useState<'daily' | 'weekly' | 'monthly'>('weekly');

  // Trigger server-side Gemini sales prediction API call
  const generateAiForecast = async () => {
    setLoadingAi(true);
    try {
      const res = await fetch('/api/ai/predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          salesHistory: sales.slice(0, 5),
          inventoryCount: products.map(p => ({ sku: p.sku, name: p.name, stock: p.stock, minStock: p.minStock })),
          currentMonth: 'May 2026'
        })
      });
      const data = await res.json();
      if (data.success) {
        setAiReport(data.text);
      } else {
        setAiReport('Failed to query forecast engine. Server responded with validation errors.');
      }
    } catch (err: any) {
      setAiReport('Could not connect to internal AI daemon. Terminal operating in local standalone buffer.');
    } finally {
      setLoadingAi(false);
    }
  };

  // Trigger on first render
  useEffect(() => {
    generateAiForecast();
  }, [sales, products]);

  // Calculations for KPI trackers
  const totalSalesCount = sales.filter(s => s.status === 'Completed').length;
  
  const grossRevenue = sales
    .filter(s => s.status === 'Completed')
    .reduce((sum, s) => sum + s.total, 0);

  const costOfGoods = sales
    .filter(s => s.status === 'Completed')
    .reduce((sum, s) => {
      // Loop sell items
      const itemsCost = s.items.reduce((sc, item) => {
        const prod = products.find(p => p.id === item.productId);
        const itemCost = prod ? prod.cost : (item.price * 0.4); // fallback 40%
        return sc + (itemCost * item.quantity);
      }, 0);
      return sum + itemsCost;
    }, 0);

  const grossProfit = Math.max(0, grossRevenue - costOfGoods);
  const avgBasketValue = totalSalesCount > 0 ? (grossRevenue / totalSalesCount) : 0;

  // Render Category Breakdown calculations
  const categorySalesMap: { [key: string]: number } = {};
  sales.filter(s => s.status === 'Completed').forEach(sale => {
    sale.items.forEach(item => {
      const p = products.find(prod => prod.id === item.productId);
      const cat = p ? p.category : 'Groceries';
      categorySalesMap[cat] = (categorySalesMap[cat] || 0) + item.total;
    });
  });

  const categoryShares = Object.keys(categorySalesMap).map(cat => ({
    category: cat,
    total: categorySalesMap[cat]
  })).sort((a, b) => b.total - a.total);

  // Top Products calculations
  const productQuantitiesSold: { [key: string]: { name: string; qty: number; revenue: number; icon: string } } = {};
  sales.filter(s => s.status === 'Completed').forEach(sale => {
    sale.items.forEach(item => {
      if (!productQuantitiesSold[item.productId]) {
        const prodMatch = products.find(p => p.id === item.productId);
        productQuantitiesSold[item.productId] = {
          name: item.name,
          qty: 0,
          revenue: 0,
          icon: prodMatch ? prodMatch.imageUrl : '📦'
        };
      }
      productQuantitiesSold[item.productId].qty += item.quantity;
      productQuantitiesSold[item.productId].revenue += item.total;
    });
  });

  const topProductsSorted = Object.values(productQuantitiesSold)
    .sort((a, b) => b.qty - a.qty)
    .slice(0, 4);

  // Weekly Revenue Timeline (Custom Chart generation helper)
  const daysOfWeek = ['Tue 20', 'Wed 21', 'Thu 22', 'Fri 23', 'Sat 24', 'Sun 25', 'Mon 26'];
  const revenueByDayMock = [340.50, 480.00, 150.25, 620.90, 890.30, 110.00, grossRevenue];

  // Helper for rendering line graph dynamically using lightweight pure SVGs as requested
  const chartHeight = 140;
  const chartWidth = 500;
  const maxVal = Math.max(...revenueByDayMock) || 1000;
  const points = revenueByDayMock.map((val, i) => {
    const x = (i / (revenueByDayMock.length - 1)) * chartWidth;
    const y = chartHeight - ((val / maxVal) * (chartHeight - 20)) - 10;
    return `${x},${y}`;
  }).join(' ');

  return (
    <div id="analytics-module" className="space-y-6">
      
      {/* SECTION HEADER */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-lg font-bold text-gray-900 tracking-tight">Financial Intelligence Dashboard</h2>
          <p className="text-xs text-gray-400">Terminal activity, real-time margins, and AI predictions logs.</p>
        </div>

        {/* Period Toggles */}
        <div className="flex gap-1 bg-white p-1 rounded-lg border border-gray-200">
          {(['daily', 'weekly', 'monthly'] as const).map(p => (
            <button
              key={p}
              onClick={() => setActiveKpiPeriod(p)}
              className={`px-3 py-1.5 rounded-md text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                activeKpiPeriod === p
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-gray-500 hover:text-black hover:bg-gray-50'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* CORE FINANCIAL KPI METRICS CARD GRID */}
      <div id="kpi-grid" className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        
        {/* KPI: Gross Revenue */}
        <div className="bg-white p-4 rounded-xl border border-gray-150 shadow-xs relative overflow-hidden flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <div>
              <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Gross Sales Revenue</span>
              <h3 className="text-xl font-mono font-extrabold text-gray-900 mt-1">{currencySymbol}{grossRevenue.toLocaleString(undefined, { minimumFractionDigits: 2 })}</h3>
            </div>
            <span className="p-2 bg-blue-50 text-blue-600 rounded-lg"><TrendingUp className="h-5 w-5" /></span>
          </div>
          <div className="flex items-center gap-1.5 mt-4 text-[10px] text-gray-400">
            <span className="text-emerald-600 font-bold">▲ +12.4%</span>
            <span>vs previous term</span>
          </div>
          <div className="absolute -bottom-1 right-0 w-24 h-1.5 bg-blue-600"></div>
        </div>

        {/* KPI: Gross Profit Tracker */}
        <div className="bg-white p-4 rounded-xl border border-gray-150 shadow-xs relative overflow-hidden flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <div>
              <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Estimated Gross Margin</span>
              <h3 className="text-xl font-mono font-extrabold text-emerald-600 mt-1">{currencySymbol}{grossProfit.toLocaleString(undefined, { minimumFractionDigits: 2 })}</h3>
            </div>
            <span className="p-2 bg-emerald-50 text-emerald-600 rounded-lg"><DollarSign className="h-5 w-5" /></span>
          </div>
          <div className="flex items-center gap-1.5 mt-4 text-[10px] text-gray-400">
            <span className="text-emerald-600 font-bold">Margin: {grossRevenue > 0 ? ((grossProfit / grossRevenue) * 100).toFixed(0) : 0}%</span>
            <span>based on average product costs</span>
          </div>
          <div className="absolute -bottom-1 right-0 w-24 h-1.5 bg-emerald-600"></div>
        </div>

        {/* KPI: Total Tickets transaction */}
        <div className="bg-white p-4 rounded-xl border border-gray-150 shadow-xs relative overflow-hidden flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <div>
              <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Settled Ticket Sales</span>
              <h3 className="text-xl font-mono font-extrabold text-gray-900 mt-1">{totalSalesCount} tickets</h3>
            </div>
            <span className="p-2 bg-purple-50 text-purple-600 rounded-lg"><ShoppingBag className="h-5 w-5" /></span>
          </div>
          <div className="flex items-center gap-1.5 mt-4 text-[10px] text-gray-400">
            <span className="text-purple-600 font-bold">0 refunds</span>
            <span>reported today</span>
          </div>
          <div className="absolute -bottom-1 right-0 w-24 h-1.5 bg-purple-600"></div>
        </div>

        {/* KPI: Avg Basket Size */}
        <div className="bg-white p-4 rounded-xl border border-gray-150 shadow-xs relative overflow-hidden flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <div>
              <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Average Basket Value</span>
              <h3 className="text-xl font-mono font-extrabold text-gray-900 mt-1">{currencySymbol}{avgBasketValue.toFixed(2)}</h3>
            </div>
            <span className="p-2 bg-yellow-50 text-yellow-600 rounded-lg"><Award className="h-5 w-5" /></span>
          </div>
          <div className="flex items-center gap-1.5 mt-4 text-[10px] text-gray-400">
            <span className="text-emerald-600 font-bold">▲ +4.5%</span>
            <span>basket size increase</span>
          </div>
          <div className="absolute -bottom-1 right-0 w-24 h-1.5 bg-yellow-500"></div>
        </div>

      </div>

      {/* MID PANEL: CHARTS & METRICS ROWS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* LEFT: Weekly Revenue Line Graph (7/12 cols) */}
        <div className="lg:col-span-7 bg-white p-5 rounded-2xl border border-gray-150 shadow-xs flex flex-col justify-between h-96">
          <div>
            <div className="flex justify-between items-center mb-4">
              <div>
                <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wide">Historical Revenue Timeline</span>
                <h4 className="text-sm font-bold text-gray-900">Total Sales Activity logs</h4>
              </div>
              <span className="px-2 py-0.5 bg-blue-50 text-blue-700 text-[10px] font-bold rounded-md font-mono">Last 7 Days</span>
            </div>

            {/* Custom Responsive pure SVG chart avoiding chartjs glitching */}
            <div className="w-full flex justify-center items-center py-2">
              <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="w-full h-auto overflow-visible select-none">
                <defs>
                  <linearGradient id="chart-grad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2563EB" stopOpacity="0.15" />
                    <stop offset="100%" stopColor="#2563EB" stopOpacity="0" />
                  </linearGradient>
                </defs>
                {/* Horizontal guide grids */}
                <line x1="0" y1="20" x2={chartWidth} y2="20" stroke="#f1f5f9" strokeWidth="1" />
                <line x1="0" y1="60" x2={chartWidth} y2="60" stroke="#f1f5f9" strokeWidth="1" />
                <line x1="0" y1="100" x2={chartWidth} y2="100" stroke="#f1f5f9" strokeWidth="1" />
                
                {/* Gradient Fill under line */}
                <path
                  d={`M0,${chartHeight} L${points} L${chartWidth},${chartHeight} Z`}
                  fill="url(#chart-grad)"
                />

                {/* Main line path */}
                <polyline
                  fill="none"
                  stroke="#2563EB"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={points}
                />

                {/* Data Points Dot indicators */}
                {revenueByDayMock.map((val, idx) => {
                  const cx = (idx / (revenueByDayMock.length - 1)) * chartWidth;
                  const cy = chartHeight - ((val / maxVal) * (chartHeight - 20)) - 10;
                  return (
                    <g key={idx} className="group cursor-pointer">
                      <circle cx={cx} cy={cy} r="6" fill="#fff" stroke="#2563EB" strokeWidth="2" />
                      <circle cx={cx} cy={cy} r="3" fill="#2563EB" />
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          <div className="grid grid-cols-7 text-center font-mono text-[9px] text-gray-400 mt-2">
            {daysOfWeek.map((day, idx) => (
              <div key={idx} className="flex flex-col items-center">
                <span className="font-semibold text-gray-400">{day}</span>
                <span className="text-sky-700 font-bold mt-0.5">${revenueByDayMock[idx].toFixed(0)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* RIGHT: Top Selling items & Heatmap (5/12 cols) */}
        <div className="lg:col-span-5 bg-white p-5 rounded-2xl border border-gray-150 shadow-xs flex flex-col justify-between h-96 overflow-y-auto">
          <div>
            <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wide">Top Sellers by Quantity</span>
            <h4 className="text-sm font-bold text-gray-900 mt-0.5 mb-4">Fastest Velocity Products</h4>
            
            <div className="space-y-3">
              {topProductsSorted.map((p, idx) => (
                <div key={idx} className="flex items-center justify-between p-2 hover:bg-gray-50 rounded-lg border border-gray-100">
                  <div className="flex items-center space-x-3">
                    <span className="text-xl bg-gray-50 p-1.5 rounded-md">{p.icon}</span>
                    <div>
                      <h5 className="text-xs font-bold text-gray-800 line-clamp-1">{p.name}</h5>
                      <span className="text-[10px] text-gray-400 font-sans">Units Dispatched: <b className="text-gray-700">{p.qty}</b></span>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-xs font-mono font-extrabold text-blue-600 block">{currencySymbol}{p.revenue.toFixed(2)}</span>
                    <span className="text-[9px] text-gray-400 block font-normal">Sales Revenue</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Checkout category shares */}
          <div className="mt-4 pt-4 border-t border-gray-100">
            <span className="text-[9px] font-bold text-gray-400 uppercase block tracking-wider mb-2">Category distribution breakdown</span>
            <div className="flex flex-wrap gap-2">
              {categoryShares.map((cs, idx) => (
                <div key={idx} className="px-2 py-1 bg-gray-100 rounded-md text-[9px] font-bold text-gray-700 font-mono">
                  {cs.category}: {currencySymbol}{cs.total.toFixed(0)}
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>

      {/* BOTTOM RAW AI SECURE SYSTEM FORECAST */}
      <div className="bg-[#081225] text-white p-6 rounded-2xl border border-gray-800 shadow-lg relative overflow-hidden">
        
        {/* Background circuit glow */}
        <div className="absolute -right-12 -top-12 opacity-5 pointer-events-none">
          <BrainCircuit className="h-64 w-64" />
        </div>

        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-4 border-b border-gray-800 pb-3">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-blue-900/40 text-blue-400 rounded-lg animate-pulse-slow">
              <BrainCircuit className="h-5 w-5" />
            </div>
            <div>
              <span className="text-[10px] text-blue-400 uppercase tracking-widest font-extrabold flex items-center gap-1.5">
                <Zap className="h-3 w-3 inline" /> Ascent Cognitive AI Prediction Engine
              </span>
              <h4 className="text-sm font-bold text-white mt-0.5">Automated Machine Sales Demand Forecasts</h4>
            </div>
          </div>

          <button
            onClick={generateAiForecast}
            disabled={loadingAi}
            className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs uppercase tracking-wider rounded-lg flex items-center gap-1 transition-colors disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`h-3 w-3 ${loadingAi ? 'animate-spin' : ''}`} />
            {loadingAi ? 'Inferring model...' : 'Regenerate Analysis'}
          </button>
        </div>

        {/* Content Box */}
        <div className="overflow-y-auto max-h-56 leading-relaxed text-xs text-gray-300 font-sans prose prose-invert bg-gray-900/30 p-4 rounded-xl border border-gray-800/80">
          {loadingAi ? (
            <div className="flex flex-col items-center justify-center py-10 space-y-3">
              <RefreshCw className="h-8 w-8 text-blue-400 animate-spin" />
              <p className="text-xs text-blue-300 animate-pulse-slow font-semibold">Contacting server-side model nodes. Resolving parameters...</p>
            </div>
          ) : (
            <div className="whitespace-pre-wrap leading-relaxed space-y-2">
              {aiReport}
            </div>
          )}
        </div>

        {/* Footnote instruction */}
        <div className="flex items-center gap-1.5 mt-3 text-[10px] text-gray-500 font-normal">
          <Info className="h-3.5 w-3.5 text-blue-500" />
          <span>Forecast variables process SKU stocks, and purchase timelines under server-secured Google Gemini 3.5 Flash layers.</span>
        </div>

      </div>

    </div>
  );
}
