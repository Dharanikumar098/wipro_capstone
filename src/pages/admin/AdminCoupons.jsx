import React, { useState, useEffect } from 'react';
import BI from '../../components/BI';
import { toast } from 'react-hot-toast';
import api from '../../services/api';

const empty = {
  code: '', description: '', discountType: 'PERCENTAGE',
  discountValue: '', minOrderAmount: '', maxDiscountAmount: '',
  startDate: new Date().toISOString().split('T')[0],
  endDate: '', usageLimit: 100, active: true,
};

const AdminCoupons = () => {
  const [coupons, setCoupons]   = useState([]);
  const [loading, setLoading]   = useState(true);
  const [modal, setModal]       = useState(false);
  const [editing, setEditing]   = useState(null);
  const [form, setForm]         = useState(empty);
  const [saving, setSaving]     = useState(false);

  useEffect(() => { fetch(); }, []);

  const fetch = async () => {
    try { const r = await api.get('/api/admin/coupons'); setCoupons(r.data); }
    catch { toast.error('Failed to fetch coupons'); }
    finally { setLoading(false); }
  };

  const openAdd = () => {
    setEditing(null);
    setForm({ ...empty, startDate: new Date().toISOString().split('T')[0] });
    setModal(true);
  };

  const openEdit = (c) => {
    setEditing(c);
    setForm({
      code: c.code || '', description: c.description || '',
      discountType: c.discountType || 'PERCENTAGE',
      discountValue: c.discountValue || '',
      minOrderAmount: c.minOrderAmount || '',
      maxDiscountAmount: c.maxDiscountAmount || '',
      startDate: c.startDate ? c.startDate.split('T')[0] : '',
      endDate: c.endDate ? c.endDate.split('T')[0] : '',
      usageLimit: c.usageLimit || 100, active: c.active ?? true,
    });
    setModal(true);
  };

  const close = () => { setModal(false); setEditing(null); };

  const save = async (e) => {
    e.preventDefault();
    if (!form.code.trim())       { toast.error('Coupon code required'); return; }
    if (!form.discountValue)     { toast.error('Discount value required'); return; }
    if (!form.minOrderAmount)    { toast.error('Min order amount required'); return; }
    if (!form.maxDiscountAmount) { toast.error('Max discount required'); return; }
    if (!form.endDate)           { toast.error('End date required'); return; }

    setSaving(true);
    const payload = {
      ...form,
      code: form.code.toUpperCase().trim(),
      discountValue: parseFloat(form.discountValue),
      minOrderAmount: parseFloat(form.minOrderAmount),
      maxDiscountAmount: parseFloat(form.maxDiscountAmount),
      usageLimit: parseInt(form.usageLimit),
      description: form.description || `${form.discountType === 'PERCENTAGE' ? form.discountValue + '% off' : '₹' + form.discountValue + ' off'} on orders above ₹${form.minOrderAmount}`,
    };
    try {
      editing
        ? await api.put(`/api/admin/coupons/${editing.id}`, payload)
        : await api.post('/api/admin/coupons', payload);
      toast.success(editing ? 'Coupon updated!' : 'Coupon created!');
      close(); fetch();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save coupon');
    } finally { setSaving(false); }
  };

  const del = async (id) => {
    if (!window.confirm('Delete this coupon?')) return;
    try { await api.delete(`/api/admin/coupons/${id}`); toast.success('Deleted'); fetch(); }
    catch { toast.error('Failed to delete'); }
  };

  const toggle = async (c) => {
    try {
      await api.put(`/api/admin/coupons/${c.id}`, { ...c, active: !c.active });
      toast.success(c.active ? 'Deactivated' : 'Activated');
      fetch();
    } catch { toast.error('Failed'); }
  };

  const isExpired = (d) => d && new Date(d) < new Date();

  if (loading) return (
    <div className="flex items-center justify-center py-20">
      <div className="animate-spin rounded-full h-10 w-10 border-b-4 border-purple-600"></div>
    </div>
  );

  const active = coupons.filter(c => c.active && !isExpired(c.endDate)).length;

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Manage Coupons</h2>
          <p className="text-sm text-gray-500 mt-0.5">{coupons.length} total · {active} active</p>
        </div>
        <button onClick={openAdd}
          className="bg-purple-600 hover:bg-purple-700 text-white px-5 py-2.5 rounded-xl transition flex items-center gap-2 font-semibold shadow-sm">
          <BI icon="plus-lg" size={16}/> Add Coupon
        </button>
      </div>

      {/* Empty */}
      {coupons.length === 0 && (
        <div className="text-center py-20 bg-white rounded-2xl border-2 border-dashed border-gray-200">
          <BI icon="ticket-perforated" size={56} className="text-gray-300 mx-auto mb-3"/>
          <p className="text-gray-500 font-medium">No coupons yet</p>
          <p className="text-gray-400 text-sm mt-1">Create your first coupon to offer discounts</p>
          <button onClick={openAdd} className="mt-4 bg-purple-600 text-white px-5 py-2 rounded-xl text-sm font-semibold hover:bg-purple-700 transition">
            Create Coupon
          </button>
        </div>
      )}

      {/* Table layout — clean and spacious */}
      {coupons.length > 0 && (
        <div className="bg-white rounded-2xl shadow-sm overflow-x-auto">
          <div className="min-w-[780px]">
          {/* Table header */}
          <div className="grid grid-cols-12 gap-4 px-6 py-3 bg-gray-50 border-b border-gray-100 text-xs font-semibold text-gray-500 uppercase tracking-wide">
            <div className="col-span-3">Coupon</div>
            <div className="col-span-2">Discount</div>
            <div className="col-span-2">Min Order</div>
            <div className="col-span-2">Usage</div>
            <div className="col-span-1">Status</div>
            <div className="col-span-2 text-right">Actions</div>
          </div>

          {/* Rows */}
          {coupons.map((c) => {
            const expired = isExpired(c.endDate);
            const usedPct = Math.min(((c.usedCount || 0) / (c.usageLimit || 1)) * 100, 100);

            return (
              <div key={c.id} className={`grid grid-cols-12 gap-4 px-6 py-4 border-b border-gray-50 hover:bg-gray-50 transition items-center ${expired ? 'opacity-60' : ''}`}>

                {/* Coupon code + description */}
                <div className="col-span-3">
                  <div className="flex items-center gap-2.5">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
                      c.discountType === 'PERCENTAGE' ? 'bg-purple-100' : 'bg-green-100'
                    }`}>
                      <BI icon="tag-fill" size={16} className={c.discountType === 'PERCENTAGE' ? 'text-purple-600' : 'text-green-600'}/>
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-gray-800 font-mono tracking-wider text-sm">{c.code}</p>
                      <p className="text-xs text-gray-500 truncate mt-0.5">{c.description}</p>
                    </div>
                  </div>
                </div>

                {/* Discount value */}
                <div className="col-span-2">
                  <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-sm font-bold ${
                    c.discountType === 'PERCENTAGE'
                      ? 'bg-purple-100 text-purple-700'
                      : 'bg-green-100 text-green-700'
                  }`}>
                    {c.discountType === 'PERCENTAGE' ? `${c.discountValue}%` : `₹${c.discountValue}`}
                  </span>
                  <p className="text-xs text-gray-400 mt-1">max ₹{c.maxDiscountAmount}</p>
                </div>

                {/* Min order */}
                <div className="col-span-2">
                  <p className="font-semibold text-gray-800 text-sm">₹{c.minOrderAmount}</p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {expired ? (
                      <span className="text-red-500 font-medium inline-flex items-center gap-1">
                        <BI icon="clock-fill" size={10} /> Expired
                      </span>
                    ) : c.endDate
                      ? `Till ${new Date(c.endDate).toLocaleDateString('en-IN', { day:'2-digit', month:'short' })}`
                      : '—'}
                  </p>
                </div>

                {/* Usage with progress */}
                <div className="col-span-2">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-gray-600">{c.usedCount || 0}/{c.usageLimit}</span>
                    <span className="text-gray-400">{Math.round(usedPct)}%</span>
                  </div>
                  <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full bg-purple-500 rounded-full transition-all"
                      style={{ width: `${usedPct}%` }}/>
                  </div>
                </div>

                {/* Status badge */}
                <div className="col-span-1">
                  <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold ${
                    expired ? 'bg-red-100 text-red-700' :
                    c.active ? 'bg-green-100 text-green-700' :
                    'bg-gray-100 text-gray-600'
                  }`}>
                    {expired ? 'Expired' : c.active ? 'Active' : 'Off'}
                  </span>
                </div>

                {/* Actions */}
                <div className="col-span-2 flex items-center justify-end gap-2">
                  <button onClick={() => toggle(c)} title={c.active ? 'Deactivate' : 'Activate'}
                    className={`p-1.5 rounded-lg transition ${c.active ? 'text-yellow-600 hover:bg-yellow-50' : 'text-green-600 hover:bg-green-50'}`}>
                    {c.active ? <BI icon="toggle-on" size={20}/> : <BI icon="toggle-off" size={20}/>}
                  </button>
                  <button onClick={() => openEdit(c)} title="Edit"
                    className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50 transition">
                    <BI icon="pencil" size={16}/>
                  </button>
                  <button onClick={() => del(c.id)} title="Delete"
                    className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 transition">
                    <BI icon="trash3" size={16}/>
                  </button>
                </div>
              </div>
            );
          })}
          </div>
        </div>
      )}

      {/* ── Simple Modal ── */}
      {modal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            {/* Modal header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <h2 className="text-lg font-bold text-gray-800">
                {editing ? 'Edit Coupon' : 'New Coupon'}
              </h2>
              <button onClick={close} className="text-gray-400 hover:text-gray-600 p-1">
                <BI icon="x-lg" size={20}/>
              </button>
            </div>

            <form onSubmit={save} className="px-6 py-5 space-y-4">

              {/* Code */}
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Coupon Code *</label>
                <input type="text" value={form.code}
                  onChange={e => setForm({ ...form, code: e.target.value.toUpperCase() })}
                  className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent font-mono font-bold tracking-widest uppercase text-sm"
                  placeholder="e.g. SAVE20" required/>
              </div>

              {/* Discount Type + Value — side by side */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Type *</label>
                  <select value={form.discountType}
                    onChange={e => setForm({ ...form, discountType: e.target.value })}
                    className="w-full px-3 py-2.5 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm">
                    <option value="PERCENTAGE">% Percentage</option>
                    <option value="FLAT">₹ Flat Amount</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">
                    Value * {form.discountType === 'PERCENTAGE' ? '(%)' : '(₹)'}
                  </label>
                  <input type="number" step="0.01" min="0.01"
                    max={form.discountType === 'PERCENTAGE' ? 100 : undefined}
                    value={form.discountValue}
                    onChange={e => setForm({ ...form, discountValue: e.target.value })}
                    className="w-full px-3 py-2.5 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm"
                    placeholder={form.discountType === 'PERCENTAGE' ? '20' : '50'} required/>
                </div>
              </div>

              {/* Min Order + Max Discount — side by side */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Min Order (₹) *</label>
                  <input type="number" step="0.01" min="0" value={form.minOrderAmount}
                    onChange={e => setForm({ ...form, minOrderAmount: e.target.value })}
                    className="w-full px-3 py-2.5 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm"
                    placeholder="200" required/>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Max Discount (₹) *</label>
                  <input type="number" step="0.01" min="0" value={form.maxDiscountAmount}
                    onChange={e => setForm({ ...form, maxDiscountAmount: e.target.value })}
                    className="w-full px-3 py-2.5 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm"
                    placeholder="100" required/>
                </div>
              </div>

              {/* End Date + Usage Limit — side by side */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Expiry Date *</label>
                  <input type="date" value={form.endDate}
                    min={new Date().toISOString().split('T')[0]}
                    onChange={e => setForm({ ...form, endDate: e.target.value })}
                    className="w-full px-3 py-2.5 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm" required/>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Usage Limit *</label>
                  <input type="number" min="1" value={form.usageLimit}
                    onChange={e => setForm({ ...form, usageLimit: e.target.value })}
                    className="w-full px-3 py-2.5 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm"
                    placeholder="100" required/>
                </div>
              </div>

              {/* Active toggle */}
              <label className="flex items-center gap-3 cursor-pointer py-1">
                <div className={`relative w-10 h-5 rounded-full transition-colors ${form.active ? 'bg-purple-600' : 'bg-gray-300'}`}
                  onClick={() => setForm({ ...form, active: !form.active })}>
                  <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${form.active ? 'translate-x-5' : 'translate-x-0.5'}`}/>
                </div>
                <span className="text-sm font-medium text-gray-700">
                  {form.active ? 'Active — visible to customers' : 'Inactive — hidden from customers'}
                </span>
              </label>

              {/* Live preview */}
              {form.code && form.discountValue && (
                <div className="bg-purple-50 border border-purple-200 rounded-xl px-4 py-3 text-sm text-purple-800">
                  <span className="font-mono font-bold">{form.code}</span>
                  {' — '}
                  <strong>{form.discountType === 'PERCENTAGE' ? `${form.discountValue}%` : `₹${form.discountValue}`} off</strong>
                  {form.minOrderAmount ? ` on orders above ₹${form.minOrderAmount}` : ''}
                  {form.maxDiscountAmount ? ` (max ₹${form.maxDiscountAmount})` : ''}
                </div>
              )}

              {/* Buttons */}
              <div className="flex gap-3 pt-1">
                <button type="button" onClick={close}
                  className="flex-1 bg-gray-100 text-gray-700 py-2.5 rounded-xl font-semibold hover:bg-gray-200 transition text-sm">
                  Cancel
                </button>
                <button type="submit" disabled={saving}
                  className="flex-1 bg-purple-600 text-white py-2.5 rounded-xl font-semibold hover:bg-purple-700 transition disabled:opacity-60 flex items-center justify-center gap-2 text-sm">
                  {saving ? 'Saving...' : <><BI icon="check-lg" size={16}/>{editing ? 'Update' : 'Create'}</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminCoupons;


