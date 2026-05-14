import { useEffect, useState } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import Header from '../components/Header';
import {
  Package, ShoppingCart, TrendingUp, Boxes,
  AlertTriangle, DollarSign, ArrowUpRight, ArrowDownRight
} from 'lucide-react';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';

const StatCard = ({ label, value, icon: Icon, color, sub, trend }) => (
  <div className="stat-card fade-in">
    <div className="flex items-start justify-between mb-3">
      <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${color}`}>
        <Icon size={20} className="text-white" />
      </div>
      {trend !== undefined && (
        <span className={`flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded-lg ${trend >= 0 ? 'text-emerald-700 bg-emerald-50' : 'text-red-600 bg-red-50'}`}>
          {trend >= 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
          {Math.abs(trend)}%
        </span>
      )}
    </div>
    <p className="text-2xl font-bold text-slate-800 mt-1">{value}</p>
    <p className="text-sm font-medium text-slate-500 mt-0.5">{label}</p>
    {sub && <p className="text-xs text-slate-400 mt-1">{sub}</p>}
  </div>
);

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-slate-800 text-white px-3 py-2 rounded-xl shadow-xl text-xs">
        <p className="font-semibold mb-1">{label}</p>
        {payload.map((p) => (
          <p key={p.name} style={{ color: p.color }}>
            {p.name}: ৳{Number(p.value).toLocaleString()}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [chartData, setChartData] = useState([]);

  useEffect(() => {
    api.get('/dashboard/summary')
      .then(({ data }) => {
        setStats(data.data);
        // Merge monthly sales & purchases into one chart dataset
        const months = {};
        data.data.monthlySales.forEach(m => {
          months[m.month] = { month: m.month, Sales: Number(m.total) };
        });
        data.data.monthlyPurchases.forEach(m => {
          if (months[m.month]) months[m.month].Purchases = Number(m.total);
          else months[m.month] = { month: m.month, Purchases: Number(m.total), Sales: 0 };
        });
        setChartData(Object.values(months));
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="flex-1 flex items-center justify-center min-h-screen">
      <div className="text-center">
        <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
        <p className="text-slate-500 text-sm">Loading dashboard...</p>
      </div>
    </div>
  );

  const fmt = (n) => Number(n || 0).toLocaleString('en-BD', { minimumFractionDigits: 0 });

  return (
    <div className="fade-in">
      <Header title="Dashboard" subtitle="Welcome back! Here's your inventory overview." />

      <div className="p-6 space-y-6">
        {/* Stat Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Total Products"   value={stats?.totalProducts || 0}         icon={Package}      color="bg-gradient-to-br from-indigo-500 to-indigo-600"  trend={user?.role === 'admin' ? 5 : undefined} />
          <StatCard label="Total Stock"      value={`${fmt(stats?.totalStock)} units`}  icon={Boxes}        color="bg-gradient-to-br from-blue-500 to-blue-600"      />
          <StatCard label="Total Sales"      value={`৳${fmt(stats?.totalSaleAmount)}`}  icon={TrendingUp}   color="bg-gradient-to-br from-emerald-500 to-emerald-600" trend={user?.role === 'admin' ? 12 : undefined} />
          {user?.role === 'admin' && (
            <StatCard label="Total Purchases"  value={`৳${fmt(stats?.totalPurchaseAmount)}`} icon={ShoppingCart} color="bg-gradient-to-br from-amber-500 to-orange-500"   />
          )}
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {user?.role === 'admin' && (
            <StatCard label="Profit"           value={`৳${fmt(stats?.profit)}`}          icon={DollarSign}   color="bg-gradient-to-br from-purple-500 to-purple-600"  trend={8} />
          )}
          <StatCard label="Low Stock Items"  value={stats?.lowStockCount || 0}          icon={AlertTriangle} color="bg-gradient-to-br from-red-500 to-rose-600"       sub="Need restocking" />
          <StatCard label="Total Transactions" value={(stats?.totalPurchases || 0) + (stats?.totalSales || 0)} icon={ShoppingCart}  color="bg-gradient-to-br from-teal-500 to-teal-600"      sub="Sales + Purchases" />
          <StatCard label="Total Sales"      value={stats?.totalSales || 0}             icon={TrendingUp}    color="bg-gradient-to-br from-pink-500 to-rose-500"      sub="Units Sold" />
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Sales vs Purchase Chart */}
          <div className="chart-card lg:col-span-2">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="text-base font-bold text-slate-800">Revenue Overview</h3>
                <p className="text-xs text-slate-400">Last 6 months sales vs purchases</p>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={chartData} margin={{ top: 5, right: 5, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#6366f1" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorPurchases" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#10b981" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} tickFormatter={v => `৳${v >= 1000 ? (v/1000).toFixed(0)+'k' : v}`} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
                <Area type="monotone" dataKey="Sales"     stroke="#6366f1" strokeWidth={2.5} fill="url(#colorSales)"     dot={{ fill: '#6366f1', r: 3 }} />
                {user?.role === 'admin' && (
                  <Area type="monotone" dataKey="Purchases" stroke="#10b981" strokeWidth={2.5} fill="url(#colorPurchases)" dot={{ fill: '#10b981', r: 3 }} />
                )}
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Low Stock Alert */}
          <div className="chart-card">
            <div className="flex items-center gap-2 mb-4">
              <AlertTriangle size={18} className="text-amber-500" />
              <h3 className="text-base font-bold text-slate-800">Low Stock Alert</h3>
            </div>
            {stats?.lowStockProducts?.length > 0 ? (
              <div className="space-y-3">
                {stats.lowStockProducts.map((p) => (
                  <div key={p.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <div>
                      <p className="text-sm font-semibold text-slate-700 truncate max-w-[130px]">{p.name}</p>
                      <p className="text-xs text-slate-400">{p.unit} · limit: {p.low_stock_threshold}</p>
                    </div>
                    <span className={`badge text-xs ${p.stock_quantity === 0 ? 'badge-danger' : 'badge-warning'}`}>
                      {p.stock_quantity === 0 ? 'Out' : p.stock_quantity}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-40 text-center">
                <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center mb-3">
                  <Package size={20} className="text-emerald-600" />
                </div>
                <p className="text-sm font-medium text-slate-600">All stock is healthy!</p>
                <p className="text-xs text-slate-400 mt-1">No low stock items</p>
              </div>
            )}
          </div>
        </div>

        {/* Recent Sales Table */}
        <div className="table-container">
          <div className="flex items-center justify-between p-5 border-b border-slate-100">
            <h3 className="text-base font-bold text-slate-800">Recent Sales</h3>
            <span className="badge badge-info">Last 5 Transactions</span>
          </div>
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Product</th>
                <th>Customer</th>
                <th>Qty</th>
                <th>Amount</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {stats?.recentSales?.length > 0 ? stats.recentSales.map((s, i) => (
                <tr key={s.id}>
                  <td className="text-slate-400 font-mono text-xs">{i + 1}</td>
                  <td className="font-semibold text-slate-700">{s.product_name}</td>
                  <td className="text-slate-500">{s.customer_name || 'Walk-in'}</td>
                  <td><span className="badge badge-info">{s.quantity}</span></td>
                  <td className="font-bold text-emerald-600">৳{fmt(s.total_amount)}</td>
                  <td className="text-slate-400 text-xs">{new Date(s.sale_date).toLocaleDateString()}</td>
                </tr>
              )) : (
                <tr><td colSpan={6} className="text-center py-8 text-slate-400 text-sm">No sales recorded yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Top Products Bar Chart */}
        {stats?.topProducts?.length > 0 && (
          <div className="chart-card">
            <h3 className="text-base font-bold text-slate-800 mb-1">Top Selling Products</h3>
            <p className="text-xs text-slate-400 mb-5">By total units sold</p>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={stats.topProducts} margin={{ top: 0, right: 5, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Bar dataKey="total_sold" name="Units Sold" fill="url(#barGrad)" radius={[6, 6, 0, 0]} />
                <defs>
                  <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%"   stopColor="#6366f1" />
                    <stop offset="100%" stopColor="#8b5cf6" />
                  </linearGradient>
                </defs>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
