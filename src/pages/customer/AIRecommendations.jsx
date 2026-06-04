import React, { useState, useEffect } from 'react';
import BI from '../../components/BI';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { toast } from 'react-hot-toast';
import api from '../../services/api';

const SEASONS = {
  0: 'Winter', 1: 'Winter', 2: 'Spring',
  3: 'Spring', 4: 'Spring', 5: 'Summer',
  6: 'Summer', 7: 'Summer', 8: 'Autumn',
  9: 'Autumn', 10: 'Autumn', 11: 'Winter',
};

const SEASON_SUGGESTIONS = {
  Winter: { label: 'Winter Warmers', desc: 'Hot & spicy picks to keep you warm', filter: (p) => p.isSpicy },
  Spring: { label: 'Fresh Spring Picks', desc: 'Light and fresh flavors for the season', filter: (p) => p.isVegetarian },
  Summer: { label: 'Summer Specials', desc: 'Cool and refreshing pizza combos', filter: (p) => p.category === 'SPECIAL' || p.category === 'PREMIUM' },
  Autumn: { label: 'Autumn Classics', desc: 'Hearty and comforting classics', filter: (p) => p.category === 'CLASSIC' || p.category === 'NON_VEG' },
};

const AIRecommendations = () => {
  const { user } = useAuth();
  const { addToCart } = useCart();
  const [personalized, setPersonalized] = useState([]);
  const [allPizzas, setAllPizzas] = useState([]);
  const [orderHistory, setOrderHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addingId, setAddingId] = useState(null);

  const currentSeason = SEASONS[new Date().getMonth()];
  const seasonInfo = SEASON_SUGGESTIONS[currentSeason];

  useEffect(() => {
    fetchAll();
  }, []);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [recRes, pizzaRes, orderRes] = await Promise.all([
        api.get(`/api/recommendations/personalized/${user.id}`).catch(() => ({ data: [] })),
        api.get('/api/pizzas/available'),
        api.get('/api/orders/user').catch(() => ({ data: [] })),
      ]);
      setPersonalized(recRes.data);
      setAllPizzas(pizzaRes.data);
      setOrderHistory(orderRes.data);
    } catch (error) {
      toast.error('Failed to load recommendations');
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCart = async (pizzaId) => {
    setAddingId(pizzaId);
    try {
      await addToCart(pizzaId, 1, '');
      toast.success('Added to cart!');
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Failed to add to cart');
    } finally {
      setAddingId(null);
    }
  };

  const handleAddCombo = async (combo) => {
    try {
      const pizzaIds = combo.items.map(p => p.id).join(',');
      await api.post('/api/cart/add-combo', null, {
        params: {
          pizzaIds,
          discountPercent: combo.discountPercent,
        }
      });
      toast.success(`${combo.name} added! ${combo.discountPercent}% off applied`);
    } catch (err) {
      const msg = err?.response?.data?.message || err?.userMessage || 'Failed to add combo';
      toast.error(msg);
    }
  };

  // Build "most ordered" from order history
  const getMostOrdered = () => {
    const counts = {};
    orderHistory.forEach(order => {
      order.orderItems?.forEach(item => {
        const id = item.pizzaId || item.pizza?.id;
        if (id) counts[id] = (counts[id] || 0) + (item.quantity || 1);
      });
    });
    return allPizzas
      .filter(p => counts[p.id])
      .sort((a, b) => (counts[b.id] || 0) - (counts[a.id] || 0))
      .slice(0, 4);
  };

  // Seasonal picks
  const getSeasonalPicks = () =>
    allPizzas.filter(seasonInfo.filter).slice(0, 4);

  // Smart combos — pair a veg + non-veg + premium with real discount
  const getCombos = () => {
    const veg     = allPizzas.find(p => p.isVegetarian);
    const nonVeg  = allPizzas.find(p => !p.isVegetarian && p.category !== 'PREMIUM');
    const premium = allPizzas.find(p => p.category === 'PREMIUM');
    const combos  = [];
    if (veg && nonVeg)     combos.push({ name: 'Classic Duo',       items: [veg, nonVeg],     discountPercent: 10, tag: 'Popular'    });
    if (veg && premium)    combos.push({ name: 'Veg Premium Combo', items: [veg, premium],    discountPercent: 15, tag: 'Best Value' });
    if (nonVeg && premium) combos.push({ name: 'Non-Veg Feast',     items: [nonVeg, premium], discountPercent: 12, tag: "Chef's Pick" });
    return combos;
  };

  const mostOrdered = getMostOrdered();
  const seasonalPicks = getSeasonalPicks();
  const combos = getCombos();

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-4 border-orange-500 mx-auto mb-4"></div>
          <p className="text-gray-500">AI is analyzing your preferences...</p>
        </div>
      </div>
    );
  }

  const PizzaCard = ({ pizza, badge }) => (
    <div className="bg-white rounded-xl shadow hover:shadow-xl transition transform hover:-translate-y-1 overflow-hidden">
      <div className="h-36 bg-gradient-to-br from-orange-100 to-yellow-100 flex items-center justify-center relative">
        {pizza.imageUrl ? (
          <img src={pizza.imageUrl} alt={pizza.name} className="w-full h-full object-cover"
            onError={(e) => { e.target.style.display = 'none'; }} />
        ) : (
          <BI icon="pizza" className="text-orange-500" size={48} />
        )}
        {badge && (
          <span className="absolute top-2 left-2 bg-orange-500 text-white text-xs font-bold px-2 py-1 rounded-full">
            {badge}
          </span>
        )}
        {pizza.rating > 0 && (
          <div className="absolute top-2 right-2 bg-white/90 rounded-full px-2 py-0.5 flex items-center gap-1">
            <BI icon="star-fill" className="text-amber-500" size={12} />
            <span className="text-xs font-bold">{pizza.rating}</span>
          </div>
        )}
      </div>
      <div className="p-4">
        <h3 className="font-bold text-gray-800 mb-1 truncate">{pizza.name}</h3>
        <p className="text-xs text-gray-500 mb-3 line-clamp-2">{pizza.description}</p>
        <div className="flex items-center justify-between">
          <span className="font-bold text-lg text-orange-600">₹{pizza.price}</span>
          <button
            onClick={() => handleAddToCart(pizza.id)}
            disabled={addingId === pizza.id}
            className="bg-orange-500 text-white p-2 rounded-lg hover:bg-orange-600 transition disabled:opacity-60 flex items-center justify-center"
          >
            {addingId === pizza.id
              ? <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              : <BI icon="cart3" size={16} />
            }
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-gradient-to-r from-purple-500 to-pink-500 p-3 rounded-xl shadow-lg">
            <BI icon="stars" size={28} className="text-white" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-gray-800">AI Recommendations</h2>
            <p className="text-sm text-gray-500">Personalized just for you, {user?.fullName?.split(' ')[0] || user?.username}</p>
          </div>
        </div>
        <button onClick={fetchAll}
          className="flex items-center gap-2 text-sm text-orange-600 hover:text-orange-700 bg-orange-50 px-3 py-2 rounded-lg transition font-semibold">
          <BI icon="arrow-clockwise" size={14} />
          Refresh
        </button>
      </div>

      {/* Personalized Picks */}
      {personalized.length > 0 && (
        <section>
          <div className="flex items-center gap-2 mb-4">
            <BI icon="heart-fill" className="text-pink-500" size={18} />
            <h3 className="text-lg font-bold text-gray-800">Picked For You</h3>
            <span className="bg-pink-100 text-pink-700 text-xs font-bold px-2 py-0.5 rounded-full">AI Powered</span>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {personalized.slice(0, 4).map(pizza => (
              <PizzaCard key={pizza.id} pizza={pizza} badge="For You" />
            ))}
          </div>
        </section>
      )}

      {/* Smart Combos */}
      {combos.length > 0 && (
        <section>
          <div className="flex items-center gap-2 mb-4">
            <BI icon="stars" className="text-purple-500" size={18} />
            <h3 className="text-lg font-bold text-gray-800">Smart Combo Suggestions</h3>
            <span className="bg-purple-100 text-purple-700 text-xs font-bold px-2 py-0.5 rounded-full">Save More</span>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {combos.map((combo, i) => {
              const originalTotal = combo.items.reduce((s, p) => s + parseFloat(p.price), 0);
              const discountAmt   = (originalTotal * combo.discountPercent) / 100;
              const finalTotal    = originalTotal - discountAmt;
              return (
                <div key={i} className="bg-white border-2 border-purple-200 rounded-xl p-5 shadow-sm">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-bold text-gray-800">{combo.name}</h4>
                    <span className="bg-purple-500 text-white text-xs font-bold px-2 py-1 rounded-full">{combo.tag}</span>
                  </div>
                  <div className="flex gap-2 mb-4">
                    {combo.items.map(pizza => (
                      <div key={pizza.id} className="flex-1 bg-gray-50 rounded-lg p-2 text-center border border-gray-100">
                        <div className="text-orange-500 mb-1"><BI icon="pizza" size={24} /></div>
                        <p className="text-xs font-semibold text-gray-700 truncate">{pizza.name}</p>
                        <p className="text-xs text-gray-400 line-through">₹{parseFloat(pizza.price).toFixed(0)}</p>
                        <p className="text-xs text-orange-600 font-bold">
                          ₹{(parseFloat(pizza.price) * (1 - combo.discountPercent / 100)).toFixed(0)}
                        </p>
                      </div>
                    ))}
                  </div>
                  <div className="bg-green-50 rounded-lg px-3 py-2 mb-3 flex items-center justify-between">
                    <div>
                      <p className="text-xs text-gray-400 line-through">₹{originalTotal.toFixed(0)}</p>
                      <p className="font-bold text-green-700 text-lg">₹{finalTotal.toFixed(0)}</p>
                    </div>
                    <span className="bg-green-500 text-white text-xs font-bold px-2 py-1 rounded-full">
                      Save ₹{discountAmt.toFixed(0)} ({combo.discountPercent}% off)
                    </span>
                  </div>
                  <button
                    onClick={() => handleAddCombo(combo)}
                    className="w-full bg-purple-600 text-white text-sm py-2.5 rounded-xl hover:bg-purple-700 transition font-bold flex items-center justify-center gap-2"
                  >
                    <BI icon="cart3" size={16} />
                    Add Combo to Cart
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Most Ordered */}
      {mostOrdered.length > 0 && (
        <section>
          <div className="flex items-center gap-2 mb-4">
            <BI icon="graph-up-arrow" className="text-green-500" size={18} />
            <h3 className="text-lg font-bold text-gray-800">Your Most Ordered</h3>
            <span className="bg-green-100 text-green-700 text-xs font-bold px-2 py-0.5 rounded-full">Order History</span>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {mostOrdered.map(pizza => (
              <PizzaCard key={pizza.id} pizza={pizza} badge="Favourite" />
            ))}
          </div>
        </section>
      )}

      {/* Seasonal Picks */}
      {seasonalPicks.length > 0 && (
        <section>
          <div className="flex items-center gap-2 mb-4">
            <BI icon="clock-fill" className="text-blue-500" size={18} />
            <h3 className="text-lg font-bold text-gray-800">{seasonInfo.label}</h3>
            <span className="bg-blue-100 text-blue-700 text-xs font-bold px-2 py-0.5 rounded-full">Seasonal</span>
          </div>
          <p className="text-sm text-gray-500 mb-4">{seasonInfo.desc}</p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {seasonalPicks.map(pizza => (
              <PizzaCard key={pizza.id} pizza={pizza} badge={currentSeason} />
            ))}
          </div>
        </section>
      )}

      {/* Empty state */}
      {personalized.length === 0 && mostOrdered.length === 0 && seasonalPicks.length === 0 && (
        <div className="text-center py-16 bg-white rounded-xl shadow-sm border border-gray-100">
          <BI icon="stars" className="text-gray-300 mx-auto mb-4" size={48} />
          <h3 className="text-xl font-bold text-gray-800 mb-2">No recommendations yet</h3>
          <p className="text-gray-500 mb-6">Place a few orders and our AI will learn your preferences!</p>
          <Link to="/menu" className="bg-orange-500 text-white px-6 py-3 rounded-xl font-bold hover:bg-orange-600 transition">
            Browse Menu
          </Link>
        </div>
      )}
    </div>
  );
};

export default AIRecommendations;
