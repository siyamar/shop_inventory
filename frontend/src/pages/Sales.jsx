import { useEffect, useState } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import Header from '../components/Header';
import toast from 'react-hot-toast';
import { Plus, Trash2, X, TrendingUp } from 'lucide-react';

const EMPTY = { 
  invoice_no: `INV-${Date.now().toString().slice(-6)}`,
  customer_id: '', 
  sale_date: new Date().toISOString().split('T')[0], 
  total_amount: 0,
  discount: 0,
  tax_amount: 0,
  paid_amount: 0,
  payment_method: 'cash',
  note: '',
  items: [{ product_id: '', quantity: '', unit_price: '' }] 
};

export default function Sales() {
  const { user } = useAuth();
  const [sales, setSales] = useState([]);
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [salesRes, prodRes, custRes] = await Promise.all([
        api.get('/sales'),
        api.get('/products'),
        api.get('/lookups/customers')
      ]);
      setSales(salesRes.data.data);
      setProducts(prodRes.data.data);
      setCustomers(custRes.data.data);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAll(); }, []);

  const closeModal = () => { setShowModal(false); setForm(EMPTY); };

  const handleItemChange = (index, field, value) => {
    const newItems = [...form.items];
    newItems[index][field] = value;
    
    // Auto-update price if product selected
    if (field === 'product_id') {
      const prod = products.find(p => String(p.id) === String(value));
      if (prod) newItems[index].unit_price = prod.sale_price;
    }

    // Calculate total
    const total = newItems.reduce((sum, item) => sum + (Number(item.quantity) * Number(item.unit_price)), 0);
    setForm({ ...form, items: newItems, total_amount: total, paid_amount: total });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.items.some(item => !item.product_id || !item.quantity)) return toast.error('Please fill all item details');
    
    setSaving(true);
    try {
      await api.post('/sales', form);
      toast.success('Sale recorded! Stock reduced.');
      closeModal();
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error recording sale.');
    } finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this sale? Stock will be reverted.')) return;
    try {
      await api.delete(`/sales/${id}`);
      toast.success('Sale deleted, stock reverted.');
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error deleting.');
    }
  };

  const fmt = (n) => Number(n || 0).toLocaleString();
  const totalRevenue = sales.reduce((sum, s) => sum + Number(s.total_amount), 0);

  return (
    <div className="fade-in">
      <Header title="Sales" subtitle="Record customer sales & track revenue" />
      <div className="p-6 space-y-5">

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { label: 'Total Transactions', value: sales.length, color: 'text-indigo-600' },
            ...(user?.role === 'admin' ? [{ label: 'Total Revenue', value: `৳${fmt(totalRevenue)}`, color: 'text-emerald-600' }] : []),
            { label: "Today's Sales", value: sales.filter(s => new Date(s.sale_date).toDateString() === new Date().toDateString()).length, color: 'text-amber-600' },
          ].map(card => (
            <div key={card.label} className="stat-card flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500 font-medium">{card.label}</p>
                <p className={`text-2xl font-bold mt-0.5 ${card.color}`}>{card.value}</p>
              </div>
              <TrendingUp size={28} className="text-slate-100" />
            </div>
          ))}
        </div>

        <div className="flex justify-end">
          <button className="btn btn-success" onClick={() => {
            setForm({ ...EMPTY, invoice_no: `INV-${Date.now().toString().slice(-6)}` });
            setShowModal(true);
          }}>
            <Plus size={16} /> New Sale
          </button>
        </div>

        <div className="table-container">
          <div className="flex items-center gap-2 px-5 py-4 border-b border-slate-100">
            <TrendingUp size={17} className="text-emerald-500" />
            <h3 className="font-bold text-slate-700">Sales Records</h3>
            <span className="ml-auto badge badge-success">{sales.length} entries</span>
          </div>
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="w-8 h-8 border-4 border-emerald-300 border-t-emerald-600 rounded-full animate-spin"></div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table>
                <thead>
                  <tr><th>#</th><th>Invoice</th><th>Customer</th><th>Amount</th><th>Paid</th><th>Date</th>{user?.role === 'admin' && <th>Action</th>}</tr>
                </thead>
                <tbody>
                  {sales.length > 0 ? sales.map((s, i) => (
                    <tr key={s.id}>
                      <td className="text-slate-400 text-xs font-mono">{i + 1}</td>
                      <td className="font-mono text-xs">{s.invoice_no}</td>
                      <td className="text-slate-600 font-medium">{s.customer_name || 'Walk-in'}</td>
                      <td className="font-bold text-emerald-600">৳{fmt(s.total_amount)}</td>
                      <td>
                        <span className={`badge ${s.due_amount > 0 ? 'badge-warning' : 'badge-success'}`}>
                          ৳{fmt(s.paid_amount)}
                        </span>
                      </td>
                      <td className="text-slate-400 text-xs">{new Date(s.sale_date).toLocaleDateString()}</td>
                      {user?.role === 'admin' && (
                        <td>
                          <button className="btn btn-sm btn-danger" onClick={() => handleDelete(s.id)}>
                            <Trash2 size={13} />
                          </button>
                        </td>
                      )}
                    </tr>
                  )) : (
                    <tr><td colSpan={7} className="text-center py-12 text-slate-400">No sales recorded yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && closeModal()}>
          <div className="modal-box max-w-2xl">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-slate-800">Create Sale Entry</h2>
              <button onClick={closeModal} className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200"><X size={16} /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="form-label">Invoice No *</label>
                  <input className="form-input" required value={form.invoice_no} onChange={e => setForm({...form, invoice_no: e.target.value})} />
                </div>
                <div>
                  <label className="form-label">Customer</label>
                  <select className="form-input" value={form.customer_id} onChange={e => setForm({...form, customer_id: e.target.value})}>
                    <option value="">Walk-in Customer</option>
                    {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
              </div>

              {/* Items */}
              <div className="space-y-3">
                <p className="text-sm font-bold text-slate-700">Sale Items</p>
                {form.items.map((item, index) => (
                  <div key={index} className="grid grid-cols-12 gap-3 items-end bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <div className="col-span-5">
                      <label className="text-[10px] uppercase font-bold text-slate-400 mb-1 block">Product</label>
                      <select className="form-input text-sm" value={item.product_id} onChange={e => handleItemChange(index, 'product_id', e.target.value)}>
                        <option value="">Select Product</option>
                        {products.filter(p => p.current_stock > 0).map(p => (
                          <option key={p.id} value={p.id}>{p.product_name} ({p.current_stock} left)</option>
                        ))}
                      </select>
                    </div>
                    <div className="col-span-3">
                      <label className="text-[10px] uppercase font-bold text-slate-400 mb-1 block">Qty</label>
                      <input type="number" className="form-input text-sm" value={item.quantity} onChange={e => handleItemChange(index, 'quantity', e.target.value)} placeholder="0" />
                    </div>
                    <div className="col-span-4">
                      <label className="text-[10px] uppercase font-bold text-slate-400 mb-1 block">Price</label>
                      <input type="number" className="form-input text-sm" value={item.unit_price} onChange={e => handleItemChange(index, 'unit_price', e.target.value)} placeholder="0.00" />
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="form-label">Total Amount</label>
                  <input className="form-input bg-slate-50 font-bold" readOnly value={`৳${fmt(form.total_amount)}`} />
                </div>
                <div>
                  <label className="form-label">Paid Amount</label>
                  <input type="number" className="form-input" value={form.paid_amount} onChange={e => setForm({...form, paid_amount: e.target.value})} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="form-label">Sale Date *</label>
                  <input type="date" className="form-input" required value={form.sale_date} onChange={e => setForm({...form, sale_date: e.target.value})} />
                </div>
                <div>
                  <label className="form-label">Payment Method</label>
                  <select className="form-input" value={form.payment_method} onChange={e => setForm({...form, payment_method: e.target.value})}>
                    <option value="cash">Cash</option>
                    <option value="card">Card</option>
                    <option value="mobile_banking">Mobile Banking</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="form-label">Note</label>
                <textarea className="form-input resize-none" rows={2} value={form.note} onChange={e => setForm({...form, note: e.target.value})} placeholder="Optional..." />
              </div>

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={closeModal} className="btn flex-1 bg-slate-100 text-slate-600 hover:bg-slate-200">Cancel</button>
                <button type="submit" disabled={saving} className="btn btn-primary flex-1">
                  {saving ? <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin"></span> : 'Record Sale'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
