import React, { useState, useEffect } from 'react';
import BI from '../../components/BI';
import { toast } from 'react-hot-toast';
import {
  BarChart, Bar, PieChart, Pie, Cell,
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer
} from 'recharts';
import api from '../../services/api';

const PIE_COLORS  = ['#8b5cf6','#f97316','#10b981','#06b6d4','#f59e0b','#ef4444','#3b82f6'];
const STATUS_CLR  = {
  PENDING:'#f59e0b', CONFIRMED:'#3b82f6', PREPARING:'#8b5cf6',
  READY:'#06b6d4', OUT_FOR_DELIVERY:'#f97316', DELIVERED:'#10b981', CANCELLED:'#ef4444',
};
const CAT_CLR = { VEG:'#10b981', NON_VEG:'#ef4444', PREMIUM:'#8b5cf6', CLASSIC:'#f59e0b', SPECIAL:'#06b6d4', Other:'#9ca3af' };

// ── Tiny custom tooltip ───────────────────────────────────────────────────────
const Tip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-lg px-3 py-2 text-xs">
      {label && <p className="font-semibold text-gray-600 mb-1">{label}</p>}
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color || p.fill }} className="font-bold">
          {p.name}: {typeof p.value === 'number' && p.name?.includes('₹') ? `₹${p.value.toFixed(0)}` : p.value}
        </p>
      ))}
    </div>
  );
};

// ── Stat Card ─────────────────────────────────────────────────────────────────
const StatCard = ({ label, value, sub, icon, color, bg }) => (
  <div className={`bg-white rounded-xl p-4 border-l-4 ${color} shadow-sm`}>
    <div className="flex items-center justify-between">
      <div className="min-w-0">
        <p className="text-xs text-gray-500 font-medium truncate">{label}</p>
        <p className="text-xl font-bold text-gray-800 mt-0.5">{value}</p>
        {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
      </div>
      <div className={`${bg} p-2.5 rounded-xl flex-shrink-0 ml-2`}>
        <BI icon={icon} size={20}/>
      </div>
    </div>
  </div>
);

// ── Main ──────────────────────────────────────────────────────────────────────
const AdminOverview = () => {
  const [stats, setStats]   = useState(null);
  const [orders, setOrders] = useState([]);
  const [heatmap, setHeatmap] = useState([]);
  const [deliveryPerformance, setDeliveryPerformance] = useState(null);
  const [customerTrends, setCustomerTrends] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('monthly');

  useEffect(() => { load(); }, []);

  const load = async () => {
    setLoading(true);
    try {
      const [s, o] = await Promise.all([
        api.get('/api/analytics/dashboard'),
        api.get('/api/orders'),
      ]);
      setStats(s.data);
      setOrders(o.data);
      const [h, d, c] = await Promise.all([
        api.get('/api/analytics/order-heatmap').catch(() => ({ data: [] })),
        api.get('/api/analytics/delivery-performance').catch(() => ({ data: null })),
        api.get('/api/analytics/customer-trends').catch(() => ({ data: null })),
      ]);
      setHeatmap(h.data || []);
      setDeliveryPerformance(d.data);
      setCustomerTrends(c.data);
    } catch { toast.error('Failed to load analytics'); }
    finally { setLoading(false); }
  };

  // ── Derived data ──────────────────────────────────────────────────────────
  const delivered  = orders.filter(o => o.status === 'DELIVERED');
  const cancelled  = orders.filter(o => o.status === 'CANCELLED');
  const active     = orders.filter(o => ['PENDING','CONFIRMED','PREPARING','READY','OUT_FOR_DELIVERY'].includes(o.status));
  const revenue    = delivered.reduce((s, o) => s + parseFloat(o.finalAmount || 0), 0);
  const avgVal     = orders.length ? revenue / orders.length : 0;
  const successPct = orders.length ? ((delivered.length / orders.length) * 100).toFixed(0) : 0;

  // Today
  const todayStr = new Date().toDateString();
  const todayOrders  = orders.filter(o => o.orderDate && new Date(o.orderDate).toDateString() === todayStr);
  const todayRevenue = todayOrders.filter(o => o.status !== 'CANCELLED').reduce((s, o) => s + parseFloat(o.finalAmount || 0), 0);

  // Monthly (last 6 months)
  const monthlyData = (() => {
    const MN = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    const map = {};
    orders.forEach(o => {
      if (!o.orderDate) return;
      const d = new Date(o.orderDate);
      const k = `${MN[d.getMonth()]}`;
      if (!map[k]) map[k] = { month: k, '₹ Revenue': 0, Orders: 0, _ts: d.getTime() };
      map[k].Orders++;
      if (o.status !== 'CANCELLED') map[k]['₹ Revenue'] += parseFloat(o.finalAmount || 0);
    });
    return Object.values(map)
      .sort((a, b) => a._ts - b._ts)
      .slice(-6)
      .map(d => ({ ...d, '₹ Revenue': parseFloat(d['₹ Revenue'].toFixed(0)) }));
  })();

  // Daily (last 7 days)
  const dailyData = (() => {
    const result = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const label = d.toLocaleDateString('en-IN', { weekday: 'short' });
      const ds = d.toDateString();
      const dayOrders = orders.filter(o => o.orderDate && new Date(o.orderDate).toDateString() === ds);
      result.push({
        day: label,
        Orders: dayOrders.length,
        '₹ Revenue': parseFloat(dayOrders.filter(o => o.status !== 'CANCELLED').reduce((s, o) => s + parseFloat(o.finalAmount || 0), 0).toFixed(0)),
      });
    }
    return result;
  })();

  // Status distribution
  const statusData = (() => {
    const map = {};
    orders.forEach(o => { map[o.status] = (map[o.status] || 0) + 1; });
    return Object.entries(map)
      .filter(([, v]) => v > 0)
      .map(([k, v]) => ({ name: k.replace(/_/g, ' '), value: v, color: STATUS_CLR[k] || '#9ca3af' }));
  })();

  // Category revenue — use pizzaName to infer category if needed
  const categoryData = (() => {
    const map = {};
    orders.forEach(o => {
      o.orderItems?.forEach(item => {
        // Try to get category from item directly
        const cat = item.pizzaCategory || item.category || 'Other';
        if (!map[cat]) map[cat] = { name: cat, revenue: 0, count: 0 };
        map[cat].revenue += parseFloat(item.totalPrice || 0);
        map[cat].count   += item.quantity || 1;
      });
    });
    return Object.values(map)
      .filter(c => c.revenue > 0)
      .sort((a, b) => b.revenue - a.revenue)
      .map(c => ({ ...c, revenue: parseFloat(c.revenue.toFixed(0)) }));
  })();

  // Top pizzas
  const topPizzas = (() => {
    const map = {};
    orders.forEach(o => {
      o.orderItems?.forEach(item => {
        const n = item.pizzaName || 'Unknown';
        if (!map[n]) map[n] = { name: n, count: 0, revenue: 0 };
        map[n].count   += item.quantity || 1;
        map[n].revenue += parseFloat(item.totalPrice || 0);
      });
    });
    return Object.values(map).sort((a, b) => b.count - a.count).slice(0, 5);
  })();

  // Payment methods
  const paymentData = (() => {
    const map = {};
    orders.forEach(o => { const m = o.paymentMethod || 'CASH'; map[m] = (map[m] || 0) + 1; });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  })();

  const maxHeat = heatmap.reduce((m, h) => Math.max(m, h.orders || 0), 0);
  const peakSlot = heatmap.reduce((best, h) => (h.orders || 0) > (best?.orders || 0) ? h : best, null);

  if (loading) return (
    <div className="flex items-center justify-center py-20">
      <div className="animate-spin rounded-full h-10 w-10 border-b-4 border-purple-600"></div>
    </div>
  );

  const chartData = tab === 'monthly' ? monthlyData : dailyData;
  const xKey      = tab === 'monthly' ? 'month' : 'day';

  return (
    <div className="space-y-5">

      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-gray-800">Analytics</h2>
        <button onClick={load}
          className="flex items-center gap-1.5 text-xs text-purple-600 bg-purple-50 px-3 py-1.5 rounded-lg hover:bg-purple-100 transition font-semibold">
          <BI icon="arrow-clockwise" size={14}/> Refresh
        </button>
      </div>

      {/* ── KPI Row ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Total Revenue"   value={`₹${revenue.toFixed(0)}`}      sub={`Today ₹${todayRevenue.toFixed(0)}`}  icon="currency-rupee"   color="border-l-purple-500" bg="bg-purple-100"/>
        <StatCard label="Total Orders"    value={orders.length}                  sub={`Today ${todayOrders.length}`}         icon="cart3"            color="border-l-orange-500" bg="bg-orange-100"/>
        <StatCard label="Delivered"       value={delivered.length}               sub={`${successPct}% success`}             icon="check-circle-fill" color="border-l-green-500"  bg="bg-green-100"/>
        <StatCard label="Avg Order"       value={`₹${avgVal.toFixed(0)}`}        sub={`${active.length} active now`}        icon="graph-up-arrow"   color="border-l-blue-500"   bg="bg-blue-100"/>
      </div>

      {/* ── Mini stats row ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Customers',   value: stats?.totalCustomers || 0,         color: 'text-purple-700', bg: 'bg-purple-50',  border: 'border-purple-200' },
          { label: 'Delivery',    value: stats?.totalDeliveryPersonnel || 0, color: 'text-blue-700',   bg: 'bg-blue-50',    border: 'border-blue-200'   },
          { label: 'Cancelled',   value: cancelled.length,                   color: 'text-red-700',    bg: 'bg-red-50',     border: 'border-red-200'    },
          { label: 'Pending',     value: active.length,                      color: 'text-amber-700',  bg: 'bg-amber-50',   border: 'border-amber-200'  },
        ].map(c => (
          <div key={c.label} className={`${c.bg} border ${c.border} rounded-xl p-3 text-center`}>
            <p className={`text-2xl font-bold ${c.color}`}>{c.value}</p>
            <p className="text-xs text-gray-500 mt-0.5">{c.label}</p>
          </div>
        ))}
      </div>

      {/* ── Revenue / Orders Chart ── */}
      <div className="bg-white rounded-xl shadow-sm p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-gray-800 text-sm">Revenue & Orders</h3>
          <div className="flex gap-1 bg-gray-100 rounded-lg p-0.5">
            {[{ k:'monthly', l:'Monthly' }, { k:'daily', l:'7 Days' }].map(t => (
              <button key={t.k} onClick={() => setTab(t.k)}
                className={`px-3 py-1 rounded-md text-xs font-semibold transition ${
                  tab === t.k ? 'bg-white text-purple-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                }`}>
                {t.l}
              </button>
            ))}
          </div>
        </div>

        {chartData.length > 0 ? (
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="gRev" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#8b5cf6" stopOpacity={0.25}/>
                  <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="gOrd" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#f97316" stopOpacity={0.25}/>
                  <stop offset="95%" stopColor="#f97316" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false}/>
              <XAxis dataKey={xKey} tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false}/>
              <YAxis tick={{ fontSize: 10, fill: '#9ca3af' }} axisLine={false} tickLine={false} width={40}/>
              <Tooltip content={<Tip/>}/>
              <Area type="monotone" dataKey="₹ Revenue" stroke="#8b5cf6" fill="url(#gRev)" strokeWidth={2} dot={false}/>
              <Area type="monotone" dataKey="Orders"    stroke="#f97316" fill="url(#gOrd)" strokeWidth={2} dot={false}/>
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-48 flex items-center justify-center text-gray-300 text-sm">No data yet</div>
        )}

        {/* Legend */}
        <div className="flex gap-4 mt-2 justify-center">
          {[{ color:'#8b5cf6', label:'Revenue' }, { color:'#f97316', label:'Orders' }].map(l => (
            <div key={l.label} className="flex items-center gap-1.5 text-xs text-gray-500">
              <div className="w-3 h-0.5 rounded-full" style={{ background: l.color }}/>
              {l.label}
            </div>
          ))}
        </div>
      </div>

      {/* ── Heatmap + Operational Intelligence ── */}
      <div className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-gray-800 text-sm">Order Heatmap</h3>
            {peakSlot && (
              <span className="text-xs text-orange-700 bg-orange-50 border border-orange-100 px-2 py-1 rounded-full">
                Peak {peakSlot.day} {String(peakSlot.hour).padStart(2, '0')}:00
              </span>
            )}
          </div>
          {heatmap.length > 0 ? (
            <div className="overflow-x-auto">
              <div className="min-w-[720px]">
                <div className="grid grid-cols-[52px_repeat(24,1fr)] gap-1 text-[10px] text-gray-400 mb-1">
                  <div />
                  {Array.from({ length: 24 }).map((_, h) => <div key={h} className="text-center">{h}</div>)}
                </div>
                {['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'].map(day => (
                  <div key={day} className="grid grid-cols-[52px_repeat(24,1fr)] gap-1 mb-1 items-center">
                    <div className="text-xs font-semibold text-gray-500">{day}</div>
                    {Array.from({ length: 24 }).map((_, hour) => {
                      const cell = heatmap.find(h => h.day === day && h.hour === hour);
                      const intensity = maxHeat ? (cell?.orders || 0) / maxHeat : 0;
                      return (
                        <div
                          key={hour}
                          title={`${day} ${hour}:00 - ${cell?.orders || 0} orders`}
                          className="h-6 rounded"
                          style={{ backgroundColor: `rgba(249, 115, 22, ${0.08 + intensity * 0.85})` }}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="h-44 flex items-center justify-center text-gray-300 text-sm">No heatmap data</div>
          )}
        </div>

        <div className="bg-white rounded-xl shadow-sm p-5">
          <h3 className="font-bold text-gray-800 text-sm mb-4">Delivery Performance</h3>
          {deliveryPerformance ? (
            <div className="space-y-3">
              {[
                ['Completed', deliveryPerformance.completedDeliveries],
                ['Active', deliveryPerformance.activeDeliveries],
                ['Avg Time', `${deliveryPerformance.averageMinutes} min`],
                ['On Time', `${deliveryPerformance.onTimeRate}%`],
              ].map(([label, value]) => (
                <div key={label} className="flex items-center justify-between bg-gray-50 rounded-xl px-3 py-2">
                  <span className="text-xs text-gray-500">{label}</span>
                  <span className="font-bold text-gray-800">{value}</span>
                </div>
              ))}
              <div className="pt-2 border-t border-gray-100">
                <p className="text-xs font-semibold text-gray-500 mb-2">Top Delivery Staff</p>
                {(deliveryPerformance.leaderboard || []).slice(0, 3).map((p, i) => (
                  <div key={p.deliveryPersonId || i} className="flex justify-between text-xs py-1">
                    <span className="text-gray-600 truncate">{p.name || 'Delivery Partner'}</span>
                    <span className="font-bold text-blue-600">{p.completed} done</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="h-44 flex items-center justify-center text-gray-300 text-sm">No delivery data</div>
          )}
        </div>
      </div>

      {/* ── Customer Trends ── */}
      {customerTrends && (
        <div className="bg-white rounded-xl shadow-sm p-5">
          <h3 className="font-bold text-gray-800 text-sm mb-4">Customer Trends</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              ['Total Customers', customerTrends.totalCustomers],
              ['Active Customers', customerTrends.activeCustomers],
              ['Repeat Customers', customerTrends.repeatCustomers],
              ['Repeat Rate', `${customerTrends.repeatRate}%`],
            ].map(([label, value]) => (
              <div key={label} className="bg-gray-50 rounded-xl p-3 text-center">
                <p className="text-xl font-bold text-gray-900">{value}</p>
                <p className="text-xs text-gray-500 mt-0.5">{label}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Bottom 3-col grid ── */}
      <div className="grid md:grid-cols-3 gap-4">

        {/* Order Status Donut */}
        <div className="bg-white rounded-xl shadow-sm p-4">
          <h3 className="font-bold text-gray-800 text-sm mb-3">Order Status</h3>
          {statusData.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={140}>
                <PieChart>
                  <Pie data={statusData} cx="50%" cy="50%" innerRadius={38} outerRadius={58}
                    dataKey="value" paddingAngle={2} startAngle={90} endAngle={-270}>
                    {statusData.map((e, i) => <Cell key={i} fill={e.color}/>)}
                  </Pie>
                  <Tooltip formatter={(v, n) => [v, n]}/>
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-1 mt-1">
                {statusData.map((s, i) => (
                  <div key={i} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5">
                      <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: s.color }}/>
                      <span className="text-gray-600 truncate max-w-[100px]">{s.name}</span>
                    </div>
                    <span className="font-bold text-gray-700">{s.value}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="h-32 flex items-center justify-center text-gray-300 text-xs">No data</div>
          )}
        </div>

        {/* Top Pizzas */}
        <div className="bg-white rounded-xl shadow-sm p-4">
          <h3 className="font-bold text-gray-800 text-sm mb-3 flex items-center gap-1.5">
            <BI icon="star-fill" size={16} className="text-yellow-500"/> Top Pizzas
          </h3>
          {topPizzas.length > 0 ? (
            <div className="space-y-2.5">
              {topPizzas.map((p, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                    i === 0 ? 'bg-yellow-400 text-white' :
                    i === 1 ? 'bg-gray-300 text-white' :
                    i === 2 ? 'bg-amber-600 text-white' : 'bg-gray-100 text-gray-500'
                  }`}>{i + 1}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-gray-800 truncate">{p.name}</p>
                    <div className="h-1 bg-gray-100 rounded-full mt-0.5 overflow-hidden">
                      <div className="h-full bg-orange-400 rounded-full"
                        style={{ width: `${(p.count / topPizzas[0].count) * 100}%` }}/>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-gray-600 flex-shrink-0">{p.count}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="h-32 flex items-center justify-center text-gray-300 text-xs">No data</div>
          )}
        </div>

        {/* Payment + Category */}
        <div className="space-y-4">
          {/* Payment Methods */}
          <div className="bg-white rounded-xl shadow-sm p-4">
            <h3 className="font-bold text-gray-800 text-sm mb-3">Payments</h3>
            {paymentData.length > 0 ? (
              <div className="space-y-2">
                {paymentData.map((p, i) => {
                  const pct = orders.length ? Math.round((p.value / orders.length) * 100) : 0;
                  const colors = ['#10b981','#3b82f6','#8b5cf6'];
                  return (
                    <div key={i}>
                      <div className="flex justify-between text-xs mb-0.5">
                        <span className="text-gray-600 font-medium">{p.name}</span>
                        <span className="font-bold text-gray-700">{p.value} ({pct}%)</span>
                      </div>
                      <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full rounded-full transition-all"
                          style={{ width: `${pct}%`, background: colors[i % colors.length] }}/>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-gray-300 text-center py-3">No data</p>
            )}
          </div>

          {/* Category Revenue */}
          <div className="bg-white rounded-xl shadow-sm p-4">
            <h3 className="font-bold text-gray-800 text-sm mb-3">By Category</h3>
            {categoryData.length > 0 ? (
              <div className="space-y-2">
                {categoryData.slice(0, 4).map((c, i) => {
                  const pct = categoryData[0].revenue > 0 ? Math.round((c.revenue / categoryData[0].revenue) * 100) : 0;
                  const color = CAT_CLR[c.name] || PIE_COLORS[i % PIE_COLORS.length];
                  return (
                    <div key={i}>
                      <div className="flex justify-between text-xs mb-0.5">
                        <span className="text-gray-600 font-medium">{c.name}</span>
                        <span className="font-bold text-gray-700">₹{c.revenue}</span>
                      </div>
                      <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full rounded-full" style={{ width: `${pct}%`, background: color }}/>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-gray-300 text-center py-3">No data</p>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};

export default AdminOverview;


