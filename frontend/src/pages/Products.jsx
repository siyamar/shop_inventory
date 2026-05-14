import { useEffect, useState } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import Header from '../components/Header';
import toast from 'react-hot-toast';
import { Plus, Pencil, Trash2, X, Package, Search } from 'lucide-react';

const EMPTY = { 
  product_name: '', 
  sku: '', 
  category_id: '', 
  unit_id: '', 
  brand: '', 
  purchase_price: '', 
  sale_price: '', 
  status: 'active' 
};

export default function Products() {
  const { user } = useAuth();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [units, setUnits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [prodRes, catRes, unitRes] = await Promise.all([
        api.get('/products'),
        api.get('/lookups/categories'),
        api.get('/lookups/units')
      ]);
      setProducts(prodRes.data.data);
      setCategories(catRes.data.data);
      setUnits(unitRes.data.data);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const openAdd = () => { setForm(EMPTY); setEditing(null); setShowModal(true); };
  const openEdit = (p) => { 
    setForm({ 
      product_name: p.product_name,
      sku: p.sku || '',
      category_id: p.category_id || '',
      unit_id: p.unit_id || '',
      brand: p.brand || '',
      purchase_price: p.purchase_price,
      sale_price: p.sale_price,
      status: p.status
    }); 
    setEditing(p.id); 
    setShowModal(true); 
  };
  const closeModal = () => { setShowModal(false); setEditing(null); setForm(EMPTY); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/products/${editing}`, form);
        toast.success('Product updated!');
      } else {
        await api.post('/products', form);
        toast.success('Product added!');
      }
      closeModal();
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error saving product.');
    } finally { setSaving(false); }
  };

  const handleDelete = async (id, name) => {
    if (!confirm(`Delete "${name}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/products/${id}`);
      toast.success('Product deleted.');
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error deleting product.');
    }
  };

  const filtered = products.filter(p =>
    p.product_name.toLowerCase().includes(search.toLowerCase()) ||
    p.sku?.toLowerCase().includes(search.toLowerCase()) ||
    p.category_name?.toLowerCase().includes(search.toLowerCase()) ||
    p.brand?.toLowerCase().includes(search.toLowerCase())
  );

  const fmt = (n) => Number(n || 0).toLocaleString();

  return (
    <div className="fade-in">
      <Header title="Products" subtitle="Manage your product catalogue" />

      <div className="p-6 space-y-5">
        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 justify-between">
          <div className="relative w-full sm:w-72">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input className="form-input" style={{ paddingLeft: '36px' }} placeholder="Search by name, SKU, category..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          {user?.role === 'admin' && (
            <button className="btn btn-primary" onClick={openAdd}>
              <Plus size={16} /> Add Product
            </button>
          )}
        </div>

        {/* Table */}
        <div className="table-container">
          <div className="flex items-center gap-2 px-5 py-4 border-b border-slate-100">
            <Package size={17} className="text-indigo-500" />
            <h3 className="font-bold text-slate-700">Product List</h3>
            <span className="ml-auto badge badge-info">{filtered.length} items</span>
          </div>
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="w-8 h-8 border-4 border-indigo-300 border-t-indigo-600 rounded-full animate-spin"></div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table>
                <thead>
                  <tr>
                    <th>#</th><th>Name</th><th>Brand</th><th>SKU</th><th>Category</th><th>Unit</th>
                    <th>Buy Price</th><th>Sell Price</th><th>Stock</th><th>Status</th>
                    {user?.role === 'admin' && <th>Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {filtered.length > 0 ? filtered.map((p, i) => {
                    const isLow = (p.current_stock || 0) <= 10; // Default threshold since it's removed from schema
                    const isOut = (p.current_stock || 0) === 0;
                    return (
                      <tr key={p.id}>
                        <td className="text-slate-400 text-xs font-mono">{i + 1}</td>
                        <td className="font-semibold text-slate-800">{p.product_name}</td>
                        <td className="text-slate-500 text-xs">{p.brand || '—'}</td>
                        <td className="font-mono text-xs text-slate-500">{p.sku || '—'}</td>
                        <td><span className="badge badge-purple">{p.category_name || '—'}</span></td>
                        <td className="text-slate-500 text-xs">{p.unit_name || '—'}</td>
                        <td className="font-medium text-slate-600">৳{fmt(p.purchase_price)}</td>
                        <td className="font-bold text-indigo-600">৳{fmt(p.sale_price)}</td>
                        <td className="font-bold">{p.current_stock || 0}</td>
                        <td>
                          <span className={`badge ${p.status === 'inactive' ? 'badge-danger' : isOut ? 'badge-danger' : isLow ? 'badge-warning' : 'badge-success'}`}>
                            <span className={`pulse-dot ${p.status === 'inactive' ? 'bg-red-500' : isOut ? 'bg-red-500' : isLow ? 'bg-amber-500' : 'bg-emerald-500'}`}></span>
                            {p.status === 'inactive' ? 'Inactive' : isOut ? 'Out of Stock' : isLow ? 'Low Stock' : 'In Stock'}
                          </span>
                        </td>
                        {user?.role === 'admin' && (
                          <td>
                            <div className="flex gap-2">
                              <button className="btn btn-sm bg-indigo-50 text-indigo-600 hover:bg-indigo-100" onClick={() => openEdit(p)}>
                                <Pencil size={13} />
                              </button>
                              <button className="btn btn-sm btn-danger" onClick={() => handleDelete(p.id, p.product_name)}>
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  }) : (
                    <tr><td colSpan={11} className="text-center py-12 text-slate-400">No products found.</td></tr>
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
              <h2 className="text-xl font-bold text-slate-800">{editing ? 'Edit Product' : 'Add New Product'}</h2>
              <button onClick={closeModal} className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200">
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="form-label">Product Name *</label>
                  <input className="form-input" required value={form.product_name} onChange={e => setForm({...form, product_name: e.target.value})} placeholder="e.g. Samsung TV 32 inch" />
                </div>
                <div>
                  <label className="form-label">SKU</label>
                  <input className="form-input" value={form.sku} onChange={e => setForm({...form, sku: e.target.value})} placeholder="e.g. SKU-001" />
                </div>
                <div>
                  <label className="form-label">Brand</label>
                  <input className="form-input" value={form.brand} onChange={e => setForm({...form, brand: e.target.value})} placeholder="e.g. Samsung" />
                </div>
                <div>
                  <label className="form-label">Category</label>
                  <select className="form-input" value={form.category_id} onChange={e => setForm({...form, category_id: e.target.value})}>
                    <option value="">Select category</option>
                    {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="form-label">Unit</label>
                  <select className="form-input" value={form.unit_id} onChange={e => setForm({...form, unit_id: e.target.value})}>
                    <option value="">Select unit</option>
                    {units.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="form-label">Purchase Price (৳)</label>
                  <input type="number" min="0" step="0.01" className="form-input" value={form.purchase_price} onChange={e => setForm({...form, purchase_price: e.target.value})} placeholder="0.00" />
                </div>
                <div>
                  <label className="form-label">Selling Price (৳)</label>
                  <input type="number" min="0" step="0.01" className="form-input" value={form.sale_price} onChange={e => setForm({...form, sale_price: e.target.value})} placeholder="0.00" />
                </div>
                <div>
                  <label className="form-label">Status</label>
                  <select className="form-input" value={form.status} onChange={e => setForm({...form, status: e.target.value})}>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={closeModal} className="btn flex-1 bg-slate-100 text-slate-600 hover:bg-slate-200">Cancel</button>
                <button type="submit" disabled={saving} className="btn btn-primary flex-1">
                  {saving ? <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin"></span> : (editing ? 'Update Product' : 'Add Product')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
