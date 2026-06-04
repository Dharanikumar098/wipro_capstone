import React, { useState, useEffect } from 'react';
import BI from '../../components/BI';
import { useNavigate, Link } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { toast } from 'react-hot-toast';
import api from '../../services/api';

const CATEGORIES = [
  { key: 'all',     label: 'All',        icon: 'pizza' },
  { key: 'CLASSIC', label: 'Classic',    icon: 'fire' },
  { key: 'PREMIUM', label: 'Premium',    icon: 'crown' },
  { key: 'VEG',     label: 'Veg',        icon: 'leaf' },
  { key: 'NON_VEG', label: 'Non-Veg',    icon: 'egg-fill' },
  { key: 'SPECIAL', label: 'Special',    icon: 'stars' },
];

const CATEGORY_BADGE = {
  CLASSIC: { label: 'Classic',    bg: 'bg-yellow-100 text-yellow-800' },
  PREMIUM: { label: 'Premium',    bg: 'bg-purple-100 text-purple-800' },
  VEG:     { label: 'Veg',        bg: 'bg-green-100 text-green-800'   },
  NON_VEG: { label: 'Non-Veg',    bg: 'bg-red-100 text-red-800'       },
  SPECIAL: { label: 'Special',    bg: 'bg-blue-100 text-blue-800'     },
};

const SEASONS = {
  0:'Winter',1:'Winter',2:'Spring',3:'Spring',4:'Spring',5:'Summer',
  6:'Summer',7:'Summer',8:'Autumn',9:'Autumn',10:'Autumn',11:'Winter',
};
const SEASON_INFO = {
  Winter: { label: 'Winter Warmers', icon: 'fire', filter: p => p.isSpicy },
  Spring: { label: 'Fresh Spring Picks', icon: 'flower1', filter: p => p.isVegetarian },
  Summer: { label: 'Summer Specials', icon: 'sun-fill', filter: p => p.category === 'SPECIAL' || p.category === 'PREMIUM' },
  Autumn: { label: 'Autumn Classics', icon: 'tree-fill', filter: p => p.category === 'CLASSIC' || p.category === 'NON_VEG' },
};

// ── Pizza Card ────────────────────────────────────────────────────────────────
const PizzaCard = ({ pizza, onAddToCart, addingId, isAuthenticated, userRole, compact = false }) => {
  const badge   = CATEGORY_BADGE[pizza.category];
  const isAdding = addingId === pizza.id;
  const canAdd   = isAuthenticated && userRole === 'CUSTOMER';

  return (
    <div className={`bg-white rounded-2xl border border-gray-100 shadow-premium overflow-hidden flex flex-col hover-card-border transition-all duration-300 ${compact ? '' : 'hover:shadow-premium-lg'}`}>
      {/* Image */}
      <div className={`relative bg-orange-50/50 overflow-hidden ${compact ? 'h-32' : 'h-44'}`}>
        {pizza.imageUrl ? (
          <img src={pizza.imageUrl} alt={pizza.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            onError={e => { e.target.style.display = 'none'; }}/>
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <BI icon="pizza" className="text-orange-500 text-glow-orange" size={44} />
          </div>
        )}
        {badge && (
          <span className={`absolute top-3 left-3 text-[10px] font-extrabold uppercase tracking-wide px-2.5 py-1 rounded-full shadow-sm ${badge.bg}`}>
            {badge.label}
          </span>
        )}
        {pizza.rating > 0 && (
          <div className="absolute top-3 right-3 bg-white/95 backdrop-blur-md rounded-xl px-2.5 py-1 flex items-center gap-1 shadow-sm border border-gray-100">
            <BI icon="star-fill" className="text-amber-500" size={12} />
            <span className="text-xs font-black text-gray-800">{pizza.rating}</span>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-4 flex flex-col flex-1 relative z-10">
        <h3 className="font-extrabold text-gray-900 text-sm leading-snug mb-1.5">{pizza.name}</h3>
        {!compact && <p className="text-gray-500 text-xs mb-3 line-clamp-2 flex-1 font-medium">{pizza.description}</p>}

        <div className="flex flex-wrap gap-1 mb-3">
          {pizza.isVegetarian && (
            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider bg-green-50 text-green-700 border border-green-155 px-2 py-0.5 rounded-full">
              <BI icon="leaf" size={10} /> Veg
            </span>
          )}
          {pizza.isSpicy && (
            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider bg-red-50 text-red-700 border border-red-155 px-2 py-0.5 rounded-full">
              <BI icon="fire" size={10} /> Spicy
            </span>
          )}
        </div>

        <div className="flex items-center justify-between mt-auto pt-3 border-t border-gray-100/60">
          <span className="font-black text-orange-500 text-lg">₹{parseFloat(pizza.price).toFixed(0)}</span>
          <button onClick={() => onAddToCart(pizza.id)} disabled={isAdding}
            className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all duration-300 ${
              isAdding ? 'bg-orange-400 text-white cursor-wait'
              : !isAuthenticated ? 'bg-orange-500 text-white hover:bg-orange-600 hover:scale-105'
              : !canAdd ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
              : 'bg-orange-500 text-white hover:bg-orange-655 hover:scale-105 active:scale-100'
            }`}>
            {isAdding
              ? <div className="h-3.5 w-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"/>
              : !isAuthenticated ? <><BI icon="person-plus-fill" size={14} className="mr-1" /> Register</>
              : <><BI icon="cart3" size={14} className="mr-1" /> Add</>}
          </button>
        </div>
      </div>
    </div>
  );
};

// ── Mini Pizza Card (for AI section) ─────────────────────────────────────────
const MiniPizzaCard = ({ pizza, badge, onAdd, addingId }) => (
  <div className="bg-white rounded-2xl border border-gray-155 shadow-premium overflow-hidden hover-card-border transition-all duration-300 hover:shadow-premium-lg">
    <div className="relative h-28 bg-orange-50/50">
      {pizza.imageUrl ? (
        <img src={pizza.imageUrl} alt={pizza.name} className="w-full h-full object-cover"
          onError={e => { e.target.style.display = 'none'; }}/>
      ) : (
        <div className="w-full h-full flex items-center justify-center">
          <BI icon="pizza" className="text-orange-500" size={32} />
        </div>
      )}
      {badge && (
        <span className="absolute top-2 left-2 bg-gradient-to-r from-orange-500 to-red-500 text-white text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full shadow-sm">
          {badge}
        </span>
      )}
      {pizza.rating > 0 && (
        <div className="absolute top-2 right-2 bg-white/90 backdrop-blur-md rounded-lg px-1.5 py-0.5 flex items-center gap-0.5 shadow-sm border border-gray-100">
          <BI icon="star-fill" className="text-amber-500" size={10} />
          <span className="text-[10px] font-black text-gray-800">{pizza.rating}</span>
        </div>
      )}
    </div>
    <div className="p-3 relative z-10">
      <p className="font-extrabold text-gray-900 text-xs truncate mb-1">{pizza.name}</p>
      <div className="flex items-center justify-between mt-2 pt-2 border-t border-gray-100/50">
        <span className="font-black text-orange-500 text-sm">₹{parseFloat(pizza.price).toFixed(0)}</span>
        <button onClick={() => onAdd(pizza.id)} disabled={addingId === pizza.id}
          className="bg-orange-500 text-white p-2 rounded-xl hover:bg-orange-655 transition-all duration-300 disabled:opacity-60 hover:scale-105 active:scale-100 flex items-center justify-center">
          {addingId === pizza.id
            ? <div className="h-3.5 w-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"/>
            : <BI icon="cart3" size={14} />}
        </button>
      </div>
    </div>
  </div>
);

// ── Main Menu ─────────────────────────────────────────────────────────────────
const Menu = () => {
  const [pizzas, setPizzas]               = useState([]);
  const [filteredPizzas, setFiltered]     = useState([]);
  const [recommendations, setRecs]        = useState([]);
  const [allPizzas, setAllPizzas]         = useState([]);
  const [orderHistory, setOrderHistory]   = useState([]);
  const [loading, setLoading]             = useState(true);
  const [searchTerm, setSearchTerm]       = useState('');
  const [selectedCategory, setCategory]  = useState('all');
  const [vegOnly, setVegOnly]             = useState(false);
  const [addingId, setAddingId]           = useState(null);
  const [showRecs, setShowRecs]           = useState(true);

  const { addToCart, fetchCart } = useCart();
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  const currentSeason = SEASONS[new Date().getMonth()];
  const seasonInfo    = SEASON_INFO[currentSeason];

  useEffect(() => { fetchPizzas(); }, []);
  useEffect(() => {
    if (isAuthenticated && user?.role === 'CUSTOMER' && user?.id) {
      fetchRecommendations();
    }
  }, [isAuthenticated, user]);
  useEffect(() => { filterPizzas(); }, [pizzas, searchTerm, selectedCategory, vegOnly]);

  const fetchPizzas = async () => {
    try {
      setLoading(true);
      const r = await api.get('/api/pizzas/available');
      setPizzas(r.data);
      setAllPizzas(r.data);
    } catch { toast.error('Failed to load menu'); }
    finally { setLoading(false); }
  };

  const fetchRecommendations = async () => {
    try {
      const [recRes, orderRes] = await Promise.all([
        api.get(`/api/recommendations/personalized/${user.id}`).catch(() => ({ data: [] })),
        api.get('/api/orders/user').catch(() => ({ data: [] })),
      ]);
      setRecs(recRes.data?.slice(0, 4) || []);
      setOrderHistory(orderRes.data || []);
    } catch (_) {}
  };

  // Most ordered from history
  const getMostOrdered = () => {
    const counts = {};
    orderHistory.forEach(o => {
      o.orderItems?.forEach(item => {
        const id = item.pizzaId || item.pizza?.id;
        if (id) counts[id] = (counts[id] || 0) + (item.quantity || 1);
      });
    });
    return allPizzas.filter(p => counts[p.id]).sort((a, b) => (counts[b.id] || 0) - (counts[a.id] || 0)).slice(0, 4);
  };

  // Smart combos with real discount percentages
  const getCombos = () => {
    const veg     = allPizzas.find(p => p.isVegetarian);
    const nonVeg  = allPizzas.find(p => !p.isVegetarian && p.category !== 'PREMIUM');
    const premium = allPizzas.find(p => p.category === 'PREMIUM');
    const combos  = [];
    if (veg && nonVeg)     combos.push({ name: 'Classic Duo',       items: [veg, nonVeg],     discountPercent: 10, tag: 'Popular'     });
    if (veg && premium)    combos.push({ name: 'Veg Premium Combo', items: [veg, premium],    discountPercent: 15, tag: 'Best Value'  });
    if (nonVeg && premium) combos.push({ name: 'Non-Veg Feast',     items: [nonVeg, premium], discountPercent: 12, tag: "Chef's Pick" });
    return combos;
  };

  // Seasonal picks
  const getSeasonalPicks = () => allPizzas.filter(seasonInfo.filter).slice(0, 4);

  const filterPizzas = () => {
    let f = [...pizzas];
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      f = f.filter(p => p.name.toLowerCase().includes(q) || p.description?.toLowerCase().includes(q));
    }
    if (selectedCategory !== 'all') f = f.filter(p => p.category === selectedCategory);
    if (vegOnly) f = f.filter(p => p.isVegetarian);
    setFiltered(f);
  };

  const handleAddToCart = async (pizzaId) => {
    if (!isAuthenticated) { toast.error('Please register to place an order!'); navigate('/register'); return; }
    if (user?.role !== 'CUSTOMER') { toast.error('Only customers can add items to cart'); return; }
    setAddingId(pizzaId);
    try {
      await addToCart(pizzaId, 1, '');
      toast.success('Added to cart!');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to add to cart');
    } finally { setAddingId(null); }
  };

  const handleAddCombo = async (combo) => {
    if (!isAuthenticated) { toast.error('Please register to place an order!'); navigate('/register'); return; }
    try {
      const pizzaIds = combo.items.map(p => p.id).join(',');
      await api.post('/api/cart/add-combo', null, {
        params: {
          pizzaIds,
          discountPercent: combo.discountPercent,
        }
      });
      await fetchCart();
      toast.success(`${combo.name} added! ${combo.discountPercent}% off applied`);
    } catch (err) {
      const msg = err?.response?.data?.message || err?.userMessage || 'Failed to add combo';
      toast.error(msg);
    }
  };

  if (loading) return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-orange-500 border-t-transparent mx-auto mb-3"></div>
        <p className="text-gray-500 text-sm">Loading menu...</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 py-6">

        {/* ── AI Recommendations (logged-in customers only) ── */}
        {isAuthenticated && user?.role === 'CUSTOMER' && showRecs && (
          (() => {
            const mostOrdered   = getMostOrdered();
            const combos        = getCombos();
            const seasonalPicks = getSeasonalPicks();
            const hasAny = recommendations.length > 0 || combos.length > 0 || mostOrdered.length > 0 || seasonalPicks.length > 0;
            if (!hasAny) return null;

            return (
              <div className="mb-5 bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                {/* Header */}
                <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
                  <div className="flex items-center gap-2.5">
                    <div className="bg-orange-50 p-2 rounded-lg">
                      <BI icon="stars" className="text-orange-500" size={18} />
                    </div>
                    <div>
                      <h2 className="font-bold text-gray-900">AI Picks for You</h2>
                      <p className="text-xs text-gray-400">Personalised just for {user?.fullName?.split(' ')[0] || user?.username}</p>
                    </div>
                  </div>
                  <button onClick={() => setShowRecs(false)}
                    className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 transition">
                    <BI icon="x-lg" size={14} />
                  </button>
                </div>

                <div className="p-4 grid lg:grid-cols-[1fr_1.4fr] gap-4">

                  {/* Personalized picks */}
                  {recommendations.length > 0 && (
                    <div>
                      <div className="flex items-center gap-2 mb-3">
                        <BI icon="heart-fill" className="text-pink-500" size={16} />
                        <span className="font-semibold text-gray-800 text-sm">Picked For You</span>
                        <span className="bg-pink-100 text-pink-700 text-xs font-bold px-2 py-0.5 rounded-full">AI Powered</span>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        {recommendations.slice(0, 2).map(pizza => (
                          <MiniPizzaCard key={pizza.id} pizza={pizza} badge="For You"
                             onAdd={handleAddToCart} addingId={addingId}/>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Smart Combos */}
                  {combos.length > 0 && (
                    <div>
                      <div className="flex items-center gap-2 mb-3">
                        <BI icon="stars" className="text-purple-500" size={16} />
                        <span className="font-semibold text-gray-800 text-sm">Smart Combo Deals</span>
                        <span className="bg-purple-100 text-purple-700 text-xs font-bold px-2 py-0.5 rounded-full">Real Discount</span>
                      </div>
                      <div className="grid sm:grid-cols-2 gap-3">
                        {combos.slice(0, 2).map((combo, i) => {
                          const originalTotal = combo.items.reduce((s, p) => s + parseFloat(p.price), 0);
                          const discountAmt   = (originalTotal * combo.discountPercent) / 100;
                          const finalTotal    = originalTotal - discountAmt;
                          return (
                            <div key={i} className="bg-white border-2 border-purple-200 rounded-xl p-3">
                              {/* Header */}
                              <div className="flex items-center justify-between mb-2">
                                <span className="font-bold text-gray-900 text-sm">{combo.name}</span>
                                <span className="bg-purple-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">{combo.tag}</span>
                              </div>

                              {/* Items */}
                              <div className="flex gap-2 mb-2">
                                {combo.items.map(pizza => (
                                  <div key={pizza.id} className="flex-1 bg-gray-50 rounded-lg p-2 text-center border border-gray-100">
                                    <p className="text-xs font-semibold text-gray-700 truncate">{pizza.name}</p>
                                    <p className="text-xs text-gray-400 line-through">₹{parseFloat(pizza.price).toFixed(0)}</p>
                                    <p className="text-xs text-orange-600 font-bold">
                                      ₹{(parseFloat(pizza.price) * (1 - combo.discountPercent / 100)).toFixed(0)}
                                    </p>
                                  </div>
                                ))}
                              </div>

                              {/* Pricing */}
                              <div className="bg-green-50 rounded-lg px-3 py-2 mb-2 flex items-center justify-between">
                                <div>
                                  <p className="text-xs text-gray-500 line-through">₹{originalTotal.toFixed(0)}</p>
                                  <p className="font-bold text-green-700 text-base">₹{finalTotal.toFixed(0)}</p>
                                </div>
                                <div className="text-right">
                                  <span className="bg-green-500 text-white text-xs font-bold px-2 py-1 rounded-full">
                                    Save ₹{discountAmt.toFixed(0)} ({combo.discountPercent}% off)
                                  </span>
                                </div>
                              </div>

                              <button onClick={() => handleAddCombo(combo)}
                                className="w-full bg-purple-600 text-white text-sm py-2 rounded-xl hover:bg-purple-750 transition font-bold flex items-center justify-center gap-2">
                                <BI icon="cart3" size={16} />
                                Add Combo to Cart
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="lg:col-span-2 flex items-center justify-between border-t border-gray-100 pt-3">
                    <div className="flex flex-wrap gap-2 text-xs text-gray-500">
                      {mostOrdered.length > 0 && <span className="bg-green-50 text-green-700 px-2 py-1 rounded-full">Order history picks ready</span>}
                      {seasonalPicks.length > 0 && (
                        <span className="bg-blue-50 text-blue-700 px-2.5 py-1 rounded-full flex items-center gap-1">
                          <BI icon={seasonInfo.icon} size={12} />
                          {seasonInfo.label}
                        </span>
                      )}
                    </div>
                    <Link to="/recommendations" className="text-sm font-semibold text-orange-650 hover:text-orange-700 flex items-center gap-1">
                      View all AI picks <BI icon="chevron-right" size={16} />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })()
        )}

        {/* ── Page header ── */}
        <div className="flex items-center justify-between mb-5">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Our Menu</h1>
            <p className="text-gray-500 text-sm mt-0.5">{pizzas.length} pizzas available</p>
          </div>
          {!isAuthenticated && (
            <Link to="/register"
              className="flex items-center gap-1.5 text-sm font-semibold text-white bg-orange-500 px-4 py-2 rounded-xl hover:bg-orange-600 transition shadow-md shadow-orange-500/10">
              <BI icon="person-plus-fill" size={16} className="mr-1" /> Register to order
            </Link>
          )}
        </div>

        {/* ── Search + Veg toggle ── */}
        <div className="flex gap-3 mb-4">
          <div className="flex-1 relative">
            <BI icon="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
            <input type="text" placeholder="Search pizzas..." value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-400 focus:border-transparent bg-white text-sm"/>
          </div>
          <button onClick={() => setVegOnly(!vegOnly)}
            className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl font-semibold border text-sm transition ${
              vegOnly ? 'bg-green-500 text-white border-green-500' : 'bg-white text-gray-605 border-gray-200 hover:border-green-400'
            }`}>
            <BI icon="leaf" size={16} className="mr-1" /> Veg
          </button>
        </div>

        {/* ── Category tabs ── */}
        <div className="flex gap-2 overflow-x-auto pb-1 mb-6">
          {CATEGORIES.map(cat => (
            <button key={cat.key} onClick={() => setCategory(cat.key)}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-full font-semibold whitespace-nowrap text-sm transition flex-shrink-0 ${
                selectedCategory === cat.key
                  ? 'bg-orange-500 text-white shadow-sm'
                  : 'bg-white text-gray-650 border border-gray-200 hover:border-orange-300'
              }`}>
              <BI icon={cat.icon} size={14} className={selectedCategory === cat.key ? 'text-white' : 'text-gray-500'} />
              {cat.label}
              {selectedCategory === cat.key && filteredPizzas.length > 0 && (
                <span className={`text-xs px-1.5 py-0.5 rounded-full ${selectedCategory === cat.key ? 'bg-white/30 text-white' : 'bg-gray-100 text-gray-500'}`}>
                  {filteredPizzas.length}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* ── Results info ── */}
        {(searchTerm || selectedCategory !== 'all' || vegOnly) && (
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-gray-500">
              <span className="font-bold text-gray-800">{filteredPizzas.length}</span> pizza{filteredPizzas.length !== 1 ? 's' : ''} found
            </p>
            <button onClick={() => { setSearchTerm(''); setCategory('all'); setVegOnly(false); }}
              className="text-xs text-orange-600 hover:text-orange-700 font-semibold">
              Clear filters
            </button>
          </div>
        )}

        {/* ── Pizza Grid ── */}
        {filteredPizzas.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-xl border border-gray-200 flex flex-col items-center justify-center">
            <BI icon="pizza" className="text-gray-300 mb-3" size={56} />
            <h3 className="font-bold text-gray-700 mb-1">No pizzas found</h3>
            <p className="text-gray-400 text-sm mb-4">Try a different search or category</p>
            <button onClick={() => { setSearchTerm(''); setCategory('all'); setVegOnly(false); }}
              className="bg-orange-500 text-white px-5 py-2 rounded-xl font-semibold text-sm hover:bg-orange-655 transition">
              Show All
            </button>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredPizzas.map(pizza => (
              <PizzaCard key={pizza.id} pizza={pizza}
                onAddToCart={handleAddToCart} addingId={addingId}
                isAuthenticated={isAuthenticated} userRole={user?.role}/>
            ))}
          </div>
        )}

      </div>
    </div>
  );
};

export default Menu;
