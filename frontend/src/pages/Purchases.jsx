import { useEffect, useState } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import Header from '../components/Header';
import toast from 'react-hot-toast';
import { Plus, Trash2, X, ShoppingCart } from 'lucide-react';

const EMPTY = { 
  invoice_no: `PUR-${Date.now().toString().slice(-6)}`,
  supplier_id: '', 
  purchase_date: new Date().toISOString().split('T')[0], 
  total_amount: 0,
  discount: 0,
  paid_amount: 0,
  note: '',
  items: [{ product_id: '', quantity: '', unit_cost: '' }] 
};

export default function Purchases() {
  const { user } = useAuth();
  const [purchases, setPurchases] = useState([]);
  const [products, setProducts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [purRes, prodRes, supRes] = await Promise.all([
        api.get('/purchases'),
        api.get('/products'),
        api.get('/lookups/suppliers')
      ]);
      setPurchases(purRes.data.data);
      setProducts(prodRes.data.data);
      setSuppliers(supRes.data.data);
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
      if (prod) newItems[index].unit_cost = prod.purchase_price;
    }

    // Calculate total
    const total = newItems.reduce((sum, item) => sum + (Number(item.quantity) * Number(item.unit_cost)), 0);
    setForm({ ...form, items: newItems, total_amount: total, paid_amount: total });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.supplier_id) return toast.error('Please select a supplier');
    if (form.items.some(item => !item.product_id || !item.quantity)) return toast.error('Please fill all item details');
    
    setSaving(true);
    try {
      await api.post('/purchases', form);
      toast.success('Purchase recorded! Stock updated.');
      closeModal();
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error recording purchase.');
    } finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this purchase? Stock will be reverted.')) return;
    try {
      await api.delete(`/purchases/${id}`);
      toast.success('Purchase deleted, stock reverted.');
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error deleting.');
    }
  };

  const fmt = (n) => Number(n || 0).toLocaleString();

  return (
    <div className="fade-in">
      <Header title="Purchases" subtitle="Record supplier purchases & manage stock-in" />
      <div className="p-6 space-y-5">
        {user?.role === 'admin' && (
          <div className="flex justify-end">
            <button className="btn btn-primary" onClick={() => {
              setForm({ ...EMPTY, invoice_no: `PUR-${Date.now().toString().slice(-6)}` });
              setShowModal(true);
            }}>
              <Plus size={16} /> Add Purchase
            </button>
          </div>
        )}

        <div className="table-container">
          <div className="flex items-center gap-2 px-5 py-4 border-b border-slate-100">
            <ShoppingCart size={17} className="text-amber-500" />
            <h3 className="font-bold text-slate-700">Purchase Records</h3>
            <span className="ml-auto badge badge-warning">{purchases.length} entries</span>
          </div>
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="w-8 h-8 border-4 border-amber-300 border-t-amber-600 rounded-full animate-spin"></div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table>
                <thead>
                  <tr><th>#</th><th>Invoice</th><th>Supplier</th><th>Amount</th><th>Due</th><th>Date</th>{user?.role === 'admin' && <th>Action</th>}</tr>
                </thead>
                <tbody>
                  {purchases.length > 0 ? purchases.map((p, i) => (
                    <tr key={p.id}>
                      <td className="text-slate-400 text-xs font-mono">{i + 1}</td>
                      <td className="font-mono text-xs">{p.invoice_no}</td>
                      <td className="text-slate-600 font-medium">{p.supplier_name || '—'}</td>
                      <td className="font-bold text-amber-600">৳{fmt(p.total_amount)}</td>
                      <td>
                        <span className={`badge ${p.due_amount > 0 ? 'badge-danger' : 'badge-success'}`}>
                          ৳{fmt(p.due_amount)}
                        </span>
                      </td>
                      <td className="text-slate-400 text-xs">{new Date(p.purchase_date).toLocaleDateString()}</td>
                      {user?.role === 'admin' && (
                        <td>
                          <button className="btn btn-sm btn-danger" onClick={() => handleDelete(p.id)}>
                            <Trash2 size={13} />
                          </button>
                        </td>
                      )}
                    </tr>
                  )) : (
                    <tr><td colSpan={7} className="text-center py-12 text-slate-400">No purchases recorded yet.</td></tr>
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
              <h2 className="text-xl font-bold text-slate-800">Add Purchase Entry</h2>
              <button onClick={closeModal} className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200">
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="form-label">Invoice No *</label>
                  <input className="form-input" required value={form.invoice_no} onChange={e => setForm({...form, invoice_no: e.target.value})} />
                </div>
                <div>
                  <label className="form-label">Supplier *</label>
                  <select className="form-input" required value={form.supplier_id} onChange={e => setForm({...form, supplier_id: e.target.value})}>
                    <option value="">Select Supplier</option>
                    {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
              </div>

              {/* Items */}
              <div className="space-y-3">
                <p className="text-sm font-bold text-slate-700">Purchase Items</p>
                {form.items.map((item, index) => (
                  <div key={index} className="grid grid-cols-12 gap-3 items-end bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <div className="col-span-5">
                      <label className="text-[10px] uppercase font-bold text-slate-400 mb-1 block">Product</label>
                      <select className="form-input text-sm" value={item.product_id} onChange={e => handleItemChange(index, 'product_id', e.target.value)}>
                        <option value="">Select Product</option>
                        {products.map(p => <option key={p.id} value={p.id}>{p.product_name} ({p.brand})</option>)}
                      </select>
                    </div>
                    <div className="col-span-3">
                      <label className="text-[10px] uppercase font-bold text-slate-400 mb-1 block">Qty</label>
                      <input type="number" className="form-input text-sm" value={item.quantity} onChange={e => handleItemChange(index, 'quantity', e.target.value)} placeholder="0" />
                    </div>
                    <div className="col-span-4">
                      <label className="text-[10px] uppercase font-bold text-slate-400 mb-1 block">Unit Cost</label>
                      <input type="number" className="form-input text-sm" value={item.unit_cost} onChange={e => handleItemChange(index, 'unit_cost', e.target.value)} placeholder="0.00" />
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

              <div>
                <label className="form-label">Purchase Date *</label>
                <input type="date" className="form-input" required value={form.purchase_date} onChange={e => setForm({...form, purchase_date: e.target.value})} />
              </div>
              <div>
                <label className="form-label">Note</label>
                <textarea className="form-input resize-none" rows={2} value={form.note} onChange={e => setForm({...form, note: e.target.value})} placeholder="Optional..." />
              </div>

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={closeModal} className="btn flex-1 bg-slate-100 text-slate-600 hover:bg-slate-200">Cancel</button>
                <button type="submit" disabled={saving} className="btn btn-success flex-1">
                  {saving ? <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin"></span> : 'Record Purchase'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
