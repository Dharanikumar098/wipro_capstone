import React, { useState, useEffect } from 'react';
import BI from '../../components/BI';
import { toast } from 'react-hot-toast';
import api from '../../services/api';

const emptyPizza = {
  name: '',
  description: '',
  price: '',
  category: '',
  imageUrl: '',
  available: true,
  preparationTime: 20,
  isVegetarian: false,
  isSpicy: false,
  calories: 300,
  tags: '',
  rating: 0.0,
  ratingCount: 0,
};

const AdminPizzas = () => {
  const [pizzas, setPizzas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingPizza, setEditingPizza] = useState(null); // null = add mode, object = edit mode
  const [formData, setFormData] = useState(emptyPizza);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchPizzas();
  }, []);

  const fetchPizzas = async () => {
    try {
      const response = await api.get('/api/pizzas');
      setPizzas(response.data);
    } catch (error) {
      toast.error('Failed to fetch pizzas');
    } finally {
      setLoading(false);
    }
  };

  const openAddModal = () => {
    setEditingPizza(null);
    setFormData(emptyPizza);
    setShowModal(true);
  };

  const openEditModal = (pizza) => {
    setEditingPizza(pizza);
    setFormData({
      name: pizza.name || '',
      description: pizza.description || '',
      price: pizza.price || '',
      category: pizza.category || '',
      imageUrl: pizza.imageUrl || '',
      available: pizza.available ?? true,
      preparationTime: pizza.preparationTime || 20,
      isVegetarian: pizza.isVegetarian || false,
      isSpicy: pizza.isSpicy || false,
      calories: pizza.calories || 300,
      tags: pizza.tags || '',
      rating: pizza.rating || 0.0,
      ratingCount: pizza.ratingCount || 0,
    });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingPizza(null);
    setFormData(emptyPizza);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      ...formData,
      price: parseFloat(formData.price),
      preparationTime: parseInt(formData.preparationTime),
      calories: parseInt(formData.calories),
      rating: parseFloat(formData.rating),
      ratingCount: parseInt(formData.ratingCount),
    };
    try {
      if (editingPizza) {
        await api.put(`/api/pizzas/${editingPizza.id}`, payload);
        toast.success('Pizza updated successfully');
      } else {
        await api.post('/api/pizzas', payload);
        toast.success('Pizza added successfully');
      }
      closeModal();
      fetchPizzas();
    } catch (error) {
      toast.error(editingPizza ? 'Failed to update pizza' : 'Failed to add pizza');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this pizza?')) return;
    try {
      await api.delete(`/api/pizzas/${id}`);
      toast.success('Pizza deleted successfully');
      fetchPizzas();
    } catch (error) {
      toast.error('Failed to delete pizza');
    }
  };

  const handleToggleAvailable = async (pizza) => {
    try {
      await api.put(`/api/pizzas/${pizza.id}`, { ...pizza, available: !pizza.available });
      toast.success(`Pizza marked as ${!pizza.available ? 'available' : 'unavailable'}`);
      fetchPizzas();
    } catch (error) {
      toast.error('Failed to update availability');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-4 border-purple-600"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Manage Pizzas ({pizzas.length})</h2>
        <button
          onClick={openAddModal}
          className="bg-gradient-to-r from-purple-600 to-purple-700 text-white px-6 py-3 rounded-xl hover:shadow-lg transition flex items-center gap-2"
        >
          <BI icon="plus-lg" size={20} />
          Add Pizza
        </button>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {pizzas.map((pizza) => (
          <div key={pizza.id} className="bg-white border border-gray-200 rounded-xl overflow-hidden hover:shadow-xl transition">
            <div className="h-40 bg-gradient-to-br from-orange-100 to-yellow-100 flex items-center justify-center relative">
              {pizza.imageUrl ? (
                <img src={pizza.imageUrl} alt={pizza.name} className="w-full h-full object-cover"
                  onError={(e) => { e.target.style.display = 'none'; }} />
              ) : (
                <BI icon="pizza" size={48} className="text-orange-500" />
              )}
              {/* Available toggle */}
              <button
                onClick={() => handleToggleAvailable(pizza)}
                className={`absolute top-2 right-2 px-2 py-1 rounded-full text-xs font-bold ${
                  pizza.available ? 'bg-green-500 text-white' : 'bg-red-400 text-white'
                }`}
              >
                {pizza.available ? 'Available' : 'Unavailable'}
              </button>
            </div>
            <div className="p-5">
              <div className="flex items-start justify-between mb-1">
                <h3 className="font-bold text-gray-800 text-lg">{pizza.name}</h3>
                <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full ml-2 flex-shrink-0">
                  {pizza.category}
                </span>
              </div>
              <p className="text-sm text-gray-500 mb-1 line-clamp-2">{pizza.description}</p>
              <div className="flex gap-2 mb-3">
                {pizza.isVegetarian && <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">Veg</span>}
                {pizza.isSpicy && (
                  <span className="inline-flex items-center gap-1 text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full">
                    <BI icon="fire" size={10} /> Spicy
                  </span>
                )}
              </div>
              <div className="flex justify-between items-center">
                <span className="font-bold text-2xl text-purple-600">₹{pizza.price}</span>
                <div className="flex gap-2">
                  <button onClick={() => openEditModal(pizza)}
                    className="bg-blue-100 text-blue-600 p-2 rounded-lg hover:bg-blue-200 transition" title="Edit pizza">
                    <BI icon="pencil" size={16} />
                  </button>
                  <button onClick={() => handleDelete(pizza.id)}
                    className="bg-red-100 text-red-600 p-2 rounded-lg hover:bg-red-200 transition" title="Delete pizza">
                    <BI icon="trash3" size={16} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-800">
                {editingPizza ? 'Edit Pizza' : 'Add New Pizza'}
              </h2>
              <button onClick={closeModal} className="text-gray-400 hover:text-gray-600">
                <BI icon="x-lg" size={24} />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Pizza Name *</label>
                  <input type="text" value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    placeholder="e.g. Margherita Classic" required />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Description *</label>
                  <textarea value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    rows="2" placeholder="Describe the pizza..." required />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Price ($) *</label>
                  <input type="number" step="0.01" min="0" value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    placeholder="12.99" required />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Category *</label>
                  <select value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value, isVegetarian: e.target.value === 'VEG' })}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent" required>
                    <option value="">Select</option>
                    <option value="CLASSIC">Classic</option>
                    <option value="PREMIUM">Premium</option>
                    <option value="VEG">Vegetarian</option>
                    <option value="NON_VEG">Non-Vegetarian</option>
                    <option value="SPECIAL">Special</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Prep Time (min)</label>
                  <input type="number" min="1" value={formData.preparationTime}
                    onChange={(e) => setFormData({ ...formData, preparationTime: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Calories</label>
                  <input type="number" min="0" value={formData.calories}
                    onChange={(e) => setFormData({ ...formData, calories: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent" />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Image URL</label>
                  <input type="text" value={formData.imageUrl}
                    onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    placeholder="https://..." />
                </div>
                <div className="col-span-2 flex gap-6">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={formData.isSpicy}
                      onChange={(e) => setFormData({ ...formData, isSpicy: e.target.checked })}
                      className="w-4 h-4 text-purple-600 rounded" />
                    <span className="text-sm font-medium text-gray-700">🌶 Spicy</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={formData.available}
                      onChange={(e) => setFormData({ ...formData, available: e.target.checked })}
                      className="w-4 h-4 text-purple-600 rounded" />
                    <span className="text-sm font-medium text-gray-700">Available on Menu</span>
                  </label>
                </div>
              </div>
              <div className="flex gap-4 pt-4 border-t border-gray-200">
                <button type="button" onClick={closeModal}
                  className="flex-1 bg-gray-100 text-gray-700 py-3 rounded-xl font-bold hover:bg-gray-200 transition">
                  Cancel
                </button>
                <button type="submit" disabled={saving}
                  className="flex-1 bg-gradient-to-r from-purple-600 to-purple-700 text-white py-3 rounded-xl font-bold hover:shadow-lg transition disabled:opacity-60 flex items-center justify-center gap-2">
                  {saving ? 'Saving...' : (<><BI icon="check-lg" size={20} />{editingPizza ? 'Update Pizza' : 'Add Pizza'}</>)}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPizzas;



