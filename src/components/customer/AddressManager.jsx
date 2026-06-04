import React, { useState } from 'react';
import { useAddress } from '../../context/AddressContext';
import BI from '../BI';

const LABELS = ['Home', 'Work', 'Other'];

const emptyForm = {
  label: 'Home',
  flatNo: '',
  street: '',
  landmark: '',
  city: '',
  pincode: '',
};

const AddressManager = ({ onSelect, selectMode = false }) => {
  const { addresses, addAddress, updateAddress, deleteAddress, setDefault, formatAddress } = useAddress();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const openAdd = () => {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  const openEdit = (addr) => {
    setEditingId(addr.id);
    setForm({
      label:    addr.label    || 'Home',
      flatNo:   addr.flatNo   || '',
      street:   addr.street   || '',
      landmark: addr.landmark || '',
      city:     addr.city     || '',
      pincode:  addr.pincode  || '',
    });
    setShowForm(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!form.street.trim() || !form.city.trim()) return;
    if (editingId) {
      updateAddress(editingId, form);
    } else {
      addAddress(form);
    }
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  };

  const getLabelIcon = (label) => {
    if (label === 'Home') return <BI icon="house-fill" size={16} />;
    if (label === 'Work') return <BI icon="briefcase-fill" size={16} />;
    return <BI icon="compass-fill" size={16} />;
  };

  return (
    <div className="space-y-3">
      {/* Address List */}
      {addresses.length === 0 && !showForm && (
        <div className="text-center py-8 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
          <BI icon="geo-alt-fill" size={40} className="text-gray-300 mx-auto mb-2" />
          <p className="text-gray-500 text-sm mb-3">No saved addresses yet</p>
          <button onClick={openAdd}
            className="bg-orange-500 text-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-orange-600 transition">
            + Add Your First Address
          </button>
        </div>
      )}

      {addresses.map(addr => (
        <div key={addr.id}
          className={`bg-white rounded-xl border-2 p-4 transition ${
            addr.isDefault ? 'border-orange-400 shadow-md' : 'border-gray-200 hover:border-orange-300'
          } ${selectMode ? 'cursor-pointer hover:shadow-md' : ''}`}
          onClick={() => selectMode && onSelect && onSelect(addr)}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 flex-1 min-w-0">
              {/* Label badge */}
              <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold flex-shrink-0 ${
                addr.isDefault
                  ? 'bg-orange-100 text-orange-700'
                  : 'bg-gray-100 text-gray-600'
              }`}>
                {getLabelIcon(addr.label)}
                {addr.label}
                {addr.isDefault && <span className="ml-1">★</span>}
              </div>

              {/* Address text */}
              <div className="flex-1 min-w-0">
                <p className="text-sm text-gray-800 font-medium leading-snug">
                  {formatAddress(addr)}
                </p>
              </div>
            </div>

            {/* Actions */}
            {!selectMode && (
              <div className="flex items-center gap-1 flex-shrink-0">
                {!addr.isDefault && (
                  <button onClick={() => setDefault(addr.id)}
                    title="Set as default"
                    className="p-1.5 text-gray-400 hover:text-orange-500 transition rounded-lg hover:bg-orange-50">
                    <BI icon="star-fill" size={16} />
                  </button>
                )}
                <button onClick={() => openEdit(addr)}
                  className="p-1.5 text-gray-400 hover:text-blue-500 transition rounded-lg hover:bg-blue-50">
                  <BI icon="pencil-square" size={16} />
                </button>
                <button onClick={() => deleteAddress(addr.id)}
                  className="p-1.5 text-gray-400 hover:text-red-500 transition rounded-lg hover:bg-red-50">
                  <BI icon="trash3" size={16} />
                </button>
              </div>
            )}

            {/* Select mode checkmark */}
            {selectMode && (
              <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                addr.isDefault ? 'border-orange-500 bg-orange-500' : 'border-gray-300'
              }`}>
                {addr.isDefault && <BI icon="check-lg" size={12} className="text-white" />}
              </div>
            )}
          </div>
        </div>
      ))}

      {/* Add New Button */}
      {addresses.length > 0 && !showForm && (
        <button onClick={openAdd}
          className="w-full flex items-center justify-center gap-2 py-3 border-2 border-dashed border-orange-300 rounded-xl text-orange-600 font-semibold hover:bg-orange-50 transition text-sm">
          <BI icon="plus-lg" size={16} /> Add New Address
        </button>
      )}

      {/* Add / Edit Form */}
      {showForm && (
        <div className="bg-orange-50 border-2 border-orange-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h4 className="font-bold text-gray-800">{editingId ? 'Edit Address' : 'Add New Address'}</h4>
            <button onClick={() => setShowForm(false)} className="text-gray-400 hover:text-gray-600">
              <BI icon="x-lg" size={20} />
            </button>
          </div>
          <form onSubmit={handleSave} className="space-y-3">
            {/* Label */}
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Address Label</label>
              <div className="flex gap-2">
                {LABELS.map(l => (
                  <button key={l} type="button"
                    onClick={() => setForm({ ...form, label: l })}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border-2 transition ${
                      form.label === l
                        ? 'border-orange-500 bg-orange-500 text-white'
                        : 'border-gray-200 text-gray-600 hover:border-orange-300'
                    }`}>
                    {getLabelIcon(l)} {l}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Flat / House No.</label>
                <input type="text" value={form.flatNo}
                  onChange={e => setForm({ ...form, flatNo: e.target.value })}
                  className="w-full px-3 py-2.5 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-orange-400 focus:border-transparent text-sm bg-white"
                  placeholder="e.g. 4B, Flat 12" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Pincode *</label>
                <input type="text" value={form.pincode}
                  onChange={e => setForm({ ...form, pincode: e.target.value })}
                  className="w-full px-3 py-2.5 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-orange-400 focus:border-transparent text-sm bg-white"
                  placeholder="e.g. 560001" maxLength={6} />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Street / Area *</label>
              <input type="text" value={form.street}
                onChange={e => setForm({ ...form, street: e.target.value })}
                className="w-full px-3 py-2.5 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-orange-400 focus:border-transparent text-sm bg-white"
                placeholder="e.g. MG Road, Koramangala" required />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Landmark</label>
              <input type="text" value={form.landmark}
                onChange={e => setForm({ ...form, landmark: e.target.value })}
                className="w-full px-3 py-2.5 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-orange-400 focus:border-transparent text-sm bg-white"
                placeholder="e.g. Near City Mall" />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">City *</label>
              <input type="text" value={form.city}
                onChange={e => setForm({ ...form, city: e.target.value })}
                className="w-full px-3 py-2.5 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-orange-400 focus:border-transparent text-sm bg-white"
                placeholder="e.g. Bangalore" required />
            </div>

            {/* Preview */}
            {(form.street || form.city) && (
              <div className="bg-white rounded-lg p-3 border border-orange-200 text-xs text-gray-700">
                <span className="font-semibold text-orange-600">📍 Preview: </span>
                {[form.flatNo, form.street, form.landmark, form.city, form.pincode].filter(Boolean).join(', ')}
              </div>
            )}

            <div className="flex gap-3 pt-1">
              <button type="button" onClick={() => setShowForm(false)}
                className="flex-1 bg-white border-2 border-gray-200 text-gray-700 py-2.5 rounded-xl font-semibold hover:bg-gray-50 transition text-sm">
                Cancel
              </button>
              <button type="submit"
                className="flex-1 bg-orange-500 text-white py-2.5 rounded-xl font-semibold hover:bg-orange-600 transition text-sm flex items-center justify-center gap-2">
                <BI icon="check-lg" size={16} />
                {editingId ? 'Update Address' : 'Save Address'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default AddressManager;
