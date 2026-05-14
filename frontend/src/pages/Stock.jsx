import { useEffect, useState } from 'react';
import api from '../api/axios';
import Header from '../components/Header';
import { Boxes, AlertTriangle, CheckCircle, XCircle, Search } from 'lucide-react';

export default function Stock() {
  const [stock, setStock] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    api.get('/dashboard/stock')
      .then(({ data }) => {
        // Map and add status since it's not in the new schema
        const mapped = data.data.map(p => {
          let status = 'in_stock';
          if (p.current_stock === 0) status = 'out_of_stock';
          else if (p.current_stock <= 10) status = 'low_stock';
          return { ...p, status };
        });
        setStock(mapped);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const filtered = stock.filter(p => {
    const matchSearch = p.product_name.toLowerCase().includes(search.toLowerCase()) || 
                       p.sku?.toLowerCase().includes(search.toLowerCase());
    if (filter === 'all') return matchSearch;
    return matchSearch && p.status === filter;
  });

  const counts = {
    all: stock.length,
    in_stock: stock.filter(p => p.status === 'in_stock').length,
    low_stock: stock.filter(p => p.status === 'low_stock').length,
    out_of_stock: stock.filter(p => p.status === 'out_of_stock').length,
  };

  const statusConfig = {
    in_stock:     { label: 'In Stock',     icon: CheckCircle, badge: 'badge-success' },
    low_stock:    { label: 'Low Stock',    icon: AlertTriangle, badge: 'badge-warning' },
    out_of_stock: { label: 'Out of Stock', icon: XCircle,     badge: 'badge-danger' },
  };

  const fmt = (n) => Number(n || 0).toLocaleString();

  return (
    <div className="fade-in">
      <Header title="Stock Inventory" subtitle="Real-time stock levels and alerts" />
      <div className="p-6 space-y-5">

        {/* Status Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { key: 'all',          label: 'Total Products',   color: 'from-indigo-500 to-indigo-600',   icon: Boxes },
            { key: 'in_stock',     label: 'In Stock',         color: 'from-emerald-500 to-emerald-600', icon: CheckCircle },
            { key: 'low_stock',    label: 'Low Stock',        color: 'from-amber-500 to-orange-500',    icon: AlertTriangle },
            { key: 'out_of_stock', label: 'Out of Stock',     color: 'from-red-500 to-rose-600',        icon: XCircle },
          ].map(({ key, label, color, icon: Icon }) => (
            <div
              key={key}
              onClick={() => setFilter(key)}
              className={`stat-card cursor-pointer transition-all ${filter === key ? 'ring-2 ring-indigo-400 ring-offset-2' : ''}`}
            >
              <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${color} flex items-center justify-center mb-3`}>
                <Icon size={18} className="text-white" />
              </div>
              <p className="text-2xl font-bold text-slate-800">{counts[key]}</p>
              <p className="text-sm text-slate-500 font-medium">{label}</p>
            </div>
          ))}
        </div>

        {/* Filters & Search */}
        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
          <div className="relative w-full sm:w-72">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input className="form-input" style={{ paddingLeft: '36px' }} placeholder="Search products..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <div className="flex gap-2 flex-wrap">
            {[
              { key: 'all',          label: 'All' },
              { key: 'in_stock',     label: 'In Stock' },
              { key: 'low_stock',    label: 'Low Stock' },
              { key: 'out_of_stock', label: 'Out of Stock' },
            ].map(({ key, label }) => (
              <button
                key={key}
                onClick={() => setFilter(key)}
                className={`btn btn-sm transition-all ${filter === key ? 'btn-primary' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
              >
                {label} <span className="font-mono text-xs opacity-70">({counts[key]})</span>
              </button>
            ))}
          </div>
        </div>

        {/* Stock Table */}
        <div className="table-container">
          <div className="flex items-center gap-2 px-5 py-4 border-b border-slate-100">
            <Boxes size={17} className="text-indigo-500" />
            <h3 className="font-bold text-slate-700">Stock Levels</h3>
            <span className="ml-auto badge badge-info">{filtered.length} products</span>
          </div>
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="w-8 h-8 border-4 border-indigo-300 border-t-indigo-600 rounded-full animate-spin"></div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table>
                <thead>
                  <tr><th>#</th><th>Product</th><th>SKU</th><th>Unit</th><th>Current Stock</th><th>Status</th><th>Stock Bar</th></tr>
                </thead>
                <tbody>
                  {filtered.length > 0 ? filtered.map((p, i) => {
                    const cfg = statusConfig[p.status];
                    const threshold = 10;
                    const pct = Math.min(100, Math.round((p.current_stock / Math.max(threshold * 3, 1)) * 100));
                    const barColor = p.status === 'out_of_stock' ? 'bg-red-400' : p.status === 'low_stock' ? 'bg-amber-400' : 'bg-emerald-400';
                    return (
                      <tr key={p.id}>
                        <td className="text-slate-400 text-xs font-mono">{i + 1}</td>
                        <td className="font-semibold text-slate-800">{p.product_name}</td>
                        <td className="font-mono text-xs text-slate-500">{p.sku || '—'}</td>
                        <td className="text-slate-400 text-xs">{p.unit_name || '—'}</td>
                        <td className="font-bold text-slate-800 text-base">{p.current_stock}</td>
                        <td>
                          <span className={`badge ${cfg.badge}`}>
                            <span className={`pulse-dot ${p.status === 'in_stock' ? 'bg-emerald-500' : p.status === 'low_stock' ? 'bg-amber-500' : 'bg-red-500'}`}></span>
                            {cfg.label}
                          </span>
                        </td>
                        <td className="min-w-[100px]">
                          <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                            <div className={`h-full rounded-full transition-all ${barColor}`} style={{ width: `${pct}%` }}></div>
                          </div>
                          <p className="text-xs text-slate-400 mt-0.5">{pct}%</p>
                        </td>
                      </tr>
                    );
                  }) : (
                    <tr><td colSpan={7} className="text-center py-12 text-slate-400">No products found.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
