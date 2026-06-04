import React, { useState, useEffect } from 'react';
import BI from '../../components/BI';
import { useAuth } from '../../context/AuthContext';
import { toast } from 'react-hot-toast';
import api from '../../services/api';

// ── Earnings constants ────────────────────────────────────────────────────────
const BASE_RATE   = 30;
const PER_KM_RATE = 5;
const calcEarning = (d) => BASE_RATE + (d.distance ? Math.round(d.distance * PER_KM_RATE) : 0);

// ── Milestone Incentives (total all-time deliveries) ─────────────────────────
const MILESTONES = [
  {
    count: 10,
    title: 'First Milestone',
    reward: 150,
    badgeIcon: 'award',
    color: 'from-amber-600 to-yellow-500',
    bg: 'bg-amber-50',
    border: 'border-amber-300',
    text: 'text-amber-700',
    desc: 'Complete your first 10 deliveries',
    perks: ['₹150 bonus credited', 'Bronze Delivery Badge', 'Priority order assignment'],
  },
  {
    count: 25,
    title: 'Rising Star',
    reward: 300,
    badgeIcon: 'star-fill',
    color: 'from-gray-500 to-gray-400',
    bg: 'bg-gray-50',
    border: 'border-gray-300',
    text: 'text-gray-700',
    desc: 'Prove your consistency with 25 deliveries',
    perks: ['₹300 bonus credited', 'Silver Delivery Badge', 'Weekend bonus eligibility'],
  },
  {
    count: 50,
    title: 'Half Century',
    reward: 600,
    badgeIcon: 'shield-fill',
    color: 'from-slate-500 to-slate-400',
    bg: 'bg-slate-50',
    border: 'border-slate-300',
    text: 'text-slate-700',
    desc: '50 deliveries — you\'re a pro!',
    perks: ['₹600 bonus credited', 'Silver Pro Badge', 'Fuel allowance ₹100/week'],
  },
  {
    count: 60,
    title: 'Speed Demon',
    reward: 750,
    badgeIcon: 'lightning-fill',
    color: 'from-blue-600 to-cyan-500',
    bg: 'bg-blue-50',
    border: 'border-blue-300',
    text: 'text-blue-700',
    desc: '60 deliveries — lightning fast!',
    perks: ['₹750 bonus credited', 'Speed Badge', 'Priority support access'],
  },
  {
    count: 75,
    title: 'Elite Rider',
    reward: 1000,
    badgeIcon: 'trophy-fill',
    color: 'from-yellow-500 to-orange-500',
    bg: 'bg-yellow-50',
    border: 'border-yellow-300',
    text: 'text-yellow-700',
    desc: '75 deliveries — elite status unlocked!',
    perks: ['₹1000 bonus credited', 'Gold Badge', 'Bonus ₹5 per km (extra)', 'Monthly performance bonus'],
  },
  {
    count: 100,
    title: 'Century Legend',
    reward: 2000,
    badgeIcon: 'crown-fill',
    color: 'from-purple-600 to-pink-600',
    bg: 'bg-purple-50',
    border: 'border-purple-300',
    text: 'text-purple-700',
    desc: '100 deliveries — you are a LEGEND!',
    perks: ['₹2000 bonus credited', 'Legend Crown Badge', 'Bonus ₹10 per km (extra)', 'Free SmartPizza merchandise', 'Featured on leaderboard'],
  },
];

// ── Daily Streak Bonuses ──────────────────────────────────────────────────────
const DAILY_TIERS = [
  { min: 1,  max: 2,  bonus: 0,   label: 'Getting Started', icon: 'rocket-takeoff-fill' },
  { min: 3,  max: 4,  bonus: 20,  label: 'On a Roll',       icon: 'fire' },
  { min: 5,  max: 6,  bonus: 50,  label: 'Hot Streak',      icon: 'lightning-fill' },
  { min: 7,  max: 9,  bonus: 100, label: 'Superstar',       icon: 'star-fill' },
  { min: 10, max: 99, bonus: 200, label: 'Legend Day',      icon: 'crown-fill' },
];

const getDailyTier = (count) => DAILY_TIERS.find(t => count >= t.min && count <= t.max) || DAILY_TIERS[0];

const DeliveryIncentives = () => {
  const { user } = useAuth();
  const [deliveries, setDeliveries] = useState([]);
  const [loading, setLoading]       = useState(true);

  useEffect(() => { fetchDeliveries(); }, []);

  const fetchDeliveries = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/api/delivery/delivery-person/${user.id}`);
      setDeliveries(res.data);
    } catch { toast.error('Failed to load delivery data'); }
    finally { setLoading(false); }
  };

  const completed  = deliveries.filter(d => d.status === 'DELIVERED');
  const totalCount = completed.length;
  const totalEarn  = completed.reduce((s, d) => s + calcEarning(d), 0);

  // Today
  const isToday = (s) => s && new Date(s).toDateString() === new Date().toDateString();
  const todayDone  = completed.filter(d => isToday(d.deliveryTime));
  const todayCount = todayDone.length;
  const todayTier  = getDailyTier(todayCount);
  const todayBonus = todayTier.bonus;
  const todayEarn  = todayDone.reduce((s, d) => s + calcEarning(d), 0);

  // Total bonuses earned from milestones
  const unlockedMilestones = MILESTONES.filter(m => totalCount >= m.count);
  const totalMilestoneBonus = unlockedMilestones.reduce((s, m) => s + m.reward, 0);

  // Next milestone
  const nextMilestone = MILESTONES.find(m => totalCount < m.count);
  const progressToNext = nextMilestone
    ? Math.min((totalCount / nextMilestone.count) * 100, 100)
    : 100;

  if (loading) return (
    <div className="flex items-center justify-center py-20">
      <div className="animate-spin rounded-full h-12 w-12 border-b-4 border-blue-600"></div>
    </div>
  );

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Incentives & Rewards</h2>
          <p className="text-sm text-gray-505 mt-0.5">Earn bonuses as you complete more deliveries</p>
        </div>
        <button onClick={fetchDeliveries}
          className="flex items-center gap-2 text-sm text-blue-600 bg-blue-50 px-3 py-2 rounded-lg hover:bg-blue-100 transition font-semibold">
          <BI icon="arrow-clockwise" size={14}/> Refresh
        </button>
      </div>

      {/* ── Summary Banner ── */}
      <div className="bg-gradient-to-r from-blue-700 to-purple-700 rounded-2xl p-5 text-white">
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <p className="text-blue-200 text-xs mb-1">Total Deliveries</p>
            <p className="text-3xl font-bold">{totalCount}</p>
          </div>
          <div>
            <p className="text-blue-200 text-xs mb-1">Base Earnings</p>
            <p className="text-3xl font-bold">₹{totalEarn}</p>
          </div>
          <div>
            <p className="text-blue-200 text-xs mb-1">Milestone Bonuses</p>
            <p className="text-3xl font-bold text-yellow-300">₹{totalMilestoneBonus}</p>
          </div>
        </div>
        <div className="mt-4 pt-4 border-t border-white/20 flex justify-between items-center">
          <span className="text-blue-200 text-sm">Grand Total Earned</span>
          <span className="text-2xl font-bold text-yellow-300">₹{totalEarn + totalMilestoneBonus}</span>
        </div>
      </div>

      {/* ── Next Milestone Progress ── */}
      {nextMilestone && (
        <div className={`${nextMilestone.bg} border-2 ${nextMilestone.border} rounded-2xl p-5`}>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-3">
              <div className={`w-12 h-12 rounded-xl bg-white/80 border ${nextMilestone.border} flex items-center justify-center`}>
                <BI icon={nextMilestone.badgeIcon} size={28} className={nextMilestone.text} />
              </div>
              <div>
                <p className={`font-bold ${nextMilestone.text}`}>{nextMilestone.title}</p>
                <p className="text-xs text-gray-500">{nextMilestone.desc}</p>
              </div>
            </div>
            <div className="text-right">
              <p className={`text-2xl font-bold ${nextMilestone.text}`}>₹{nextMilestone.reward}</p>
              <p className="text-xs text-gray-500">reward</p>
            </div>
          </div>
          <div className="mb-2">
            <div className="flex justify-between text-xs text-gray-500 mb-1.5">
              <span>{totalCount} / {nextMilestone.count} deliveries</span>
              <span>{nextMilestone.count - totalCount} more to go!</span>
            </div>
            <div className="h-3 bg-white rounded-full overflow-hidden shadow-inner">
              <div className={`h-full bg-gradient-to-r ${nextMilestone.color} rounded-full transition-all duration-700`}
                style={{ width: `${progressToNext}%` }}/>
            </div>
          </div>
          <p className="text-xs text-gray-505 mt-2 font-medium">Perks: {nextMilestone.perks.join(' · ')}</p>
        </div>
      )}

      {!nextMilestone && (
        <div className="bg-gradient-to-r from-purple-600 to-pink-600 rounded-2xl p-5 text-white text-center flex flex-col items-center justify-center">
          <BI icon="crown-fill" size={36} className="text-yellow-300" />
          <p className="font-bold text-xl mt-2">You've reached LEGEND status!</p>
          <p className="text-purple-200 text-sm mt-1">All milestones unlocked. You're the best!</p>
        </div>
      )}

      {/* ── Milestone Cards ── */}
      <div>
        <h3 className="text-lg font-bold text-gray-800 mb-3 flex items-center gap-2">
          <BI icon="award-fill" size={18} className="text-purple-600" /> Milestone Rewards
        </h3>
        <div className="space-y-3">
          {MILESTONES.map((m, i) => {
            const unlocked = totalCount >= m.count;
            const isCurrent = totalCount >= m.count && (i === MILESTONES.length - 1 || totalCount < MILESTONES[i + 1].count);
            return (
              <div key={i} className={`rounded-2xl border-2 overflow-hidden transition ${
                unlocked ? `${m.bg} ${m.border}` : 'bg-gray-50 border-gray-200 opacity-60'
              }`}>
                <div className="p-4">
                  <div className="flex items-center gap-4">
                    {/* Badge */}
                    <div className={`w-14 h-14 rounded-2xl flex items-center justify-center flex-shrink-0 ${
                      unlocked ? `bg-gradient-to-br ${m.color} text-white shadow-lg` : 'bg-gray-200'
                    }`}>
                      {unlocked ? <BI icon={m.badgeIcon} size={24} /> : <BI icon="lock-fill" size={20} className="text-gray-400"/>}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className={`font-bold text-base ${unlocked ? m.text : 'text-gray-500'}`}>{m.title}</p>
                        {isCurrent && (
                          <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-bold">Current</span>
                        )}
                        {unlocked && !isCurrent && (
                          <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">Unlocked ✓</span>
                        )}
                      </div>
                      <p className="text-xs text-gray-505 mt-0.5">{m.count} deliveries · {m.desc}</p>
                    </div>

                    {/* Reward */}
                    <div className="text-right flex-shrink-0">
                      <p className={`text-2xl font-bold ${unlocked ? m.text : 'text-gray-400'}`}>₹{m.reward}</p>
                      <p className="text-xs text-gray-400">bonus</p>
                    </div>
                  </div>

                  {/* Perks */}
                  {unlocked && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {m.perks.map((perk, j) => (
                        <span key={j} className={`text-xs px-2.5 py-1 rounded-full font-medium ${m.bg} ${m.text} border ${m.border}`}>
                          ✓ {perk}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Progress bar for locked */}
                  {!unlocked && (
                    <div className="mt-3">
                      <div className="flex justify-between text-xs text-gray-400 mb-1">
                        <span>{totalCount} / {m.count}</span>
                        <span>{m.count - totalCount} more needed</span>
                      </div>
                      <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
                        <div className="h-full bg-blue-400 rounded-full transition-all"
                          style={{ width: `${Math.min((totalCount / m.count) * 100, 100)}%` }}/>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Daily Streak Bonuses ── */}
      <div>
        <h3 className="text-lg font-bold text-gray-800 mb-3 flex items-center gap-2">
          <BI icon="lightning-fill" size={18} className="text-yellow-500" /> Daily Streak Bonuses
        </h3>
        <p className="text-xs text-gray-505 mb-3 font-medium">Complete more deliveries today to earn extra bonuses on top of your base pay:</p>

        {/* Today's status */}
        <div className="bg-gradient-to-r from-green-500 to-emerald-600 rounded-2xl p-4 text-white mb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-white/20 p-2.5 rounded-xl flex items-center justify-center">
                <BI icon={todayTier.icon} size={24} className="text-white" />
              </div>
              <div>
                <p className="text-green-200 text-xs mb-1">Today's Status</p>
                <p className="font-bold text-xl">{todayTier.label}</p>
                <p className="text-green-200 text-xs mt-0.5">{todayCount} deliveries today</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-green-200 text-xs mb-1">Today's Bonus</p>
              <p className="text-3xl font-bold text-yellow-300">+₹{todayBonus}</p>
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-white/20 flex justify-between text-sm">
            <span className="text-green-200">Base pay today</span>
            <span className="font-semibold">₹{todayEarn}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-green-200">Total today</span>
            <span className="font-bold text-yellow-300">₹{todayEarn + todayBonus}</span>
          </div>
        </div>

        <div className="space-y-2">
          {DAILY_TIERS.map((tier, i) => {
            const isActive = todayCount >= tier.min && todayCount <= tier.max;
            const isPast   = todayCount > tier.max;
            return (
              <div key={i} className={`flex items-center gap-4 p-4 rounded-xl border-2 transition ${
                isActive ? 'border-green-400 bg-green-50 font-bold' :
                isPast   ? 'border-gray-200 bg-gray-50 opacity-60' :
                'border-dashed border-gray-200 bg-white'
              }`}>
                <div className={`p-2 rounded-xl flex items-center justify-center ${
                  isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
                }`}>
                  <BI icon={tier.icon} size={20} />
                </div>
                <div className="flex-1">
                  <p className={`font-semibold text-sm ${isActive ? 'text-green-800' : 'text-gray-700'}`}>
                    {tier.label}
                    {isActive && <span className="ml-2 text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-bold">Active Now</span>}
                    {isPast && <span className="ml-2 text-xs text-gray-400">✓ Passed</span>}
                  </p>
                  <p className="text-xs text-gray-500">
                    {tier.min === tier.max ? `${tier.min} deliveries` : `${tier.min}–${tier.max} deliveries`}
                  </p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className={`font-bold text-lg ${tier.bonus > 0 ? (isActive ? 'text-green-700' : 'text-gray-500') : 'text-gray-400'}`}>
                    {tier.bonus > 0 ? `+₹${tier.bonus}` : '—'}
                  </p>
                  <p className="text-xs text-gray-400">daily bonus</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Earnings Formula ── */}
      <div className="bg-blue-50 border border-blue-200 rounded-2xl p-5">
        <h3 className="font-bold text-blue-800 mb-3 flex items-center gap-2">
          <BI icon="graph-up-arrow" size={18} /> How Earnings Are Calculated
        </h3>
        <div className="space-y-2 text-sm text-blue-700">
          <div className="bg-white rounded-xl p-3 font-mono text-xs space-y-1">
            <p>Per delivery = ₹{BASE_RATE} (base) + (distance km × ₹{PER_KM_RATE})</p>
            <p className="text-blue-400">─────────────────────────────</p>
            <p>2 km delivery  = ₹{BASE_RATE + 2 * PER_KM_RATE}</p>
            <p>5 km delivery  = ₹{BASE_RATE + 5 * PER_KM_RATE}</p>
            <p>10 km delivery = ₹{BASE_RATE + 10 * PER_KM_RATE}</p>
          </div>
          <p className="text-xs text-blue-600">
            + Daily streak bonus (based on deliveries today)<br/>
            + Milestone bonus (one-time, when you hit the target)
          </p>
        </div>
      </div>

    </div>
  );
};

export default DeliveryIncentives;
