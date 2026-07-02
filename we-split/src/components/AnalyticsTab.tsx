import React, { useState } from 'react';
import { Trip, Expense, CategoryID } from '../types';
import { calculateCategoryTotals } from '../utils/calculations';
import { CATEGORIES, getCategoryById } from '../utils/categories';
import { Utensils, Car, Hotel, Ticket, ShoppingBag, Layers, BarChart3, PieChart, TrendingUp, Info } from 'lucide-react';

interface AnalyticsTabProps {
  trip: Trip;
}

export function AnalyticsTab({ trip }: AnalyticsTabProps) {
  const [selectedCategory, setSelectedCategory] = useState<CategoryID | 'all'>('all');

  const totalSpent = trip.expenses.reduce((sum, exp) => sum + exp.amount, 0);
  const categoryTotals = calculateCategoryTotals(trip.expenses);

  // Group items by category to count transactions
  const categoryCounts = trip.expenses.reduce((acc, exp) => {
    acc[exp.category] = (acc[exp.category] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  // Compute stats
  const topCategoryPair = Object.entries(categoryTotals).reduce(
    (max, current) => (current[1] > max[1] ? current : max),
    ['other', 0] as [string, number]
  );
  const topCategoryId = topCategoryPair[0] as CategoryID;
  const topCategoryInfo = getCategoryById(topCategoryId);

  // Unique days recorded
  const uniqueDates = Array.from(new Set(trip.expenses.map((e) => e.date)));
  const daysCount = Math.max(1, uniqueDates.length);
  const averageDailySpend = totalSpent / daysCount;

  // Shared vs Personal ratios
  const sharedSum = trip.expenses
    .filter((e) => e.type === 'DIVISIBLE_ALL')
    .reduce((s, e) => s + e.amount, 0);
  const personalSum = totalSpent - sharedSum;

  const sharedPercent = totalSpent > 0 ? (sharedSum / totalSpent) * 100 : 0;
  const personalPercent = totalSpent > 0 ? (personalSum / totalSpent) * 100 : 0;

  // Sort categories by expenditure
  const sortedCategories = [...CATEGORIES]
    .map((cat) => {
      const amount = categoryTotals[cat.id] || 0;
      const count = categoryCounts[cat.id] || 0;
      const percentage = totalSpent > 0 ? (amount / totalSpent) * 100 : 0;
      return { ...cat, amount, count, percentage };
    })
    .sort((a, b) => b.amount - a.amount);

  // Math for SVG Donut Chart
  const renderDonutArcs = () => {
    let accumulatedAngle = -90; // Start at 12 o'clock
    const radius = 60;
    const strokeWidth = 14;
    const center = 80;
    const circumference = 2 * Math.PI * radius;

    // Filter categories with positive amounts
    const activeCats = sortedCategories.filter((c) => c.amount > 0);

    if (activeCats.length === 0) {
      return (
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="transparent"
          stroke="#f1f5f9"
          strokeWidth={strokeWidth}
        />
      );
    }

    return activeCats.map((cat) => {
      const percentage = cat.percentage;
      const strokeDasharray = `${(percentage / 100) * circumference} ${circumference}`;
      const strokeDashoffset = `${-(accumulatedAngle / 360) * circumference}`;
      accumulatedAngle += (percentage / 100) * 360;

      // Assign custom raw HEX code based on category types
      let color = '#94a3b8'; // other slate
      if (cat.id === 'food') color = '#f59e0b'; // amber
      else if (cat.id === 'transport') color = '#475569'; // slate-600
      else if (cat.id === 'lodging') color = '#71717a'; // zinc-600
      else if (cat.id === 'activities') color = '#10b981'; // emerald
      else if (cat.id === 'shopping') color = '#f43f5e'; // rose

      const isFocused = selectedCategory === cat.id;

      return (
        <circle
          key={cat.id}
          cx={center}
          cy={center}
          r={radius}
          fill="transparent"
          stroke={color}
          strokeWidth={isFocused ? strokeWidth + 4 : strokeWidth}
          strokeDasharray={strokeDasharray}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          className="transition-all duration-300 cursor-pointer origin-center"
          onClick={() => setSelectedCategory(cat.id)}
          style={{ transform: `rotate(-90deg)`, transformOrigin: `${center}px ${center}px` }}
          id={`donut-arc-${cat.id}`}
        >
          <title>{`${cat.label}: ${trip.currency}${cat.amount.toFixed(2)} (${percentage.toFixed(1)}%)`}</title>
        </circle>
      );
    });
  };

  const getCategoryEmoji = (id: CategoryID): string => {
    switch (id) {
      case 'food':
        return '🛒';
      case 'transport':
        return '🚗';
      case 'lodging':
        return '🏨';
      case 'activities':
        return '🚤';
      case 'shopping':
        return '🧴';
      default:
        return '🏷️';
    }
  };

  const getCategoryThemeColor = (id: CategoryID) => {
    switch (id) {
      case 'food':
        return 'bg-amber-100 dark:bg-amber-950/40 text-amber-900 dark:text-amber-300 shadow-inner';
      case 'transport':
        return 'bg-slate-200 dark:bg-slate-750 text-slate-800 dark:text-slate-200 shadow-inner';
      case 'lodging':
        return 'bg-zinc-200 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 shadow-inner';
      case 'activities':
        return 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-300 shadow-inner';
      case 'shopping':
        return 'bg-rose-100 dark:bg-rose-950/40 text-rose-900 dark:text-rose-300 shadow-inner';
      default:
        return 'bg-slate-100 dark:bg-slate-800/60 text-slate-900 dark:text-slate-300 shadow-inner';
    }
  };

  const getCategoryBgHex = (id: CategoryID): string => {
    switch (id) {
      case 'food':
        return 'bg-amber-500';
      case 'transport':
        return 'bg-slate-600';
      case 'lodging':
        return 'bg-zinc-650';
      case 'activities':
        return 'bg-emerald-500';
      case 'shopping':
        return 'bg-rose-500';
      default:
        return 'bg-slate-500';
    }
  };

  return (
    <div className="space-y-6 text-slate-800 dark:text-slate-100">
      
      {/* 3-Pillar Budget Intelligence KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Top Spend Category */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[2rem] p-5 shadow-xl shadow-slate-100/40 dark:shadow-none flex items-center gap-4 transition-colors duration-200">
          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-2xl flex-shrink-0 ${getCategoryThemeColor(topCategoryId)}`}>
            {getCategoryEmoji(topCategoryId)}
          </div>
          <div>
            <div className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-550 tracking-wider">Most spent on</div>
            <div className="text-sm font-bold text-slate-800 dark:text-white font-sans mt-0.5">{topCategoryInfo.label}</div>
            <div className="text-xs font-bold text-slate-400 dark:text-slate-500 mt-0.5">
              {trip.currency}{topCategoryPair[1].toFixed(2)} spent
            </div>
          </div>
        </div>

        {/* Daily Spending Average */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[2rem] p-5 shadow-xl shadow-slate-100/40 dark:shadow-none flex items-center gap-4 transition-colors duration-200">
          <div className="w-12 h-12 bg-slate-100 dark:bg-slate-800 text-slate-650 dark:text-slate-300 rounded-2xl flex items-center justify-center text-2xl flex-shrink-0">
            📊
          </div>
          <div>
            <div className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-550 tracking-wider">Average spend</div>
            <div className="text-sm font-bold text-slate-800 dark:text-white font-mono mt-0.5">
              {trip.currency}{averageDailySpend.toFixed(2)}/day
            </div>
            <div className="text-xs font-bold text-slate-400 dark:text-slate-500 mt-0.5">
              Across {daysCount} entries
            </div>
          </div>
        </div>

        {/* Splitting Structure */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[2rem] p-5 shadow-xl shadow-slate-100/40 dark:shadow-none flex items-center gap-4 transition-colors duration-200">
          <div className="w-12 h-12 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 rounded-2xl flex items-center justify-center text-2xl flex-shrink-0 font-bold">
            🤝
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-550 tracking-wider">Split type</div>
            <div className="text-sm font-bold text-slate-800 dark:text-white mt-0.5">
              {sharedPercent.toFixed(0)}% Split Costs
            </div>
            {/* Split progression indicator bar */}
            <div className="w-full bg-slate-150 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden mt-1.5 flex">
              <div className="bg-slate-950 dark:bg-white h-full" style={{ width: `${sharedPercent}%` }} />
              <div className="bg-slate-300 dark:bg-slate-700 h-full" style={{ width: `${personalPercent}%` }} />
            </div>
          </div>
        </div>
      </div>

      {/* Donut Layout Area */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
        
        {/* The Graphic Wheel Card */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[2rem] p-6 sm:p-8 shadow-xl shadow-slate-100/40 dark:shadow-none flex flex-col items-center transition-colors duration-200">
          <h3 className="font-sans font-black text-slate-800 dark:text-white text-xs sm:text-sm uppercase tracking-wider mb-6 flex items-center gap-2 self-start">
            🌈 Category breakdown
          </h3>

          <div className="relative w-48 h-48 flex items-center justify-center">
            {/* Native clean vector donut */}
            <svg viewBox="0 0 160 160" className="w-full h-full transform -rotate-90">
              {renderDonutArcs()}
            </svg>

            {/* Inner dynamic content overlay */}
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-4 bg-white dark:bg-slate-900 rounded-full w-32 h-32 m-auto shadow-inner border border-slate-100 dark:border-slate-800">
              <span className="text-[10px] uppercase tracking-widest font-bold text-slate-450 dark:text-slate-500">Total Spend</span>
              <span className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">
                {trip.currency}{totalSpent.toFixed(0)}
              </span>
              <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 mt-0.5">
                {trip.expenses.length} Receipts
              </span>
            </div>
          </div>

          <div className="mt-8 text-center select-none">
            <p className="text-xs text-slate-400 dark:text-slate-500 font-bold max-w-xs leading-relaxed">
              Click categories to examine receipts.
            </p>
          </div>
        </div>

        {/* Categories Progress Breakdown */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[2rem] p-6 shadow-xl shadow-slate-100/40 dark:shadow-none space-y-5 transition-colors duration-200">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <h3 className="font-sans font-black text-slate-800 dark:text-white text-xs sm:text-sm uppercase tracking-wider">
              Spent by Category
            </h3>
            {selectedCategory !== 'all' && (
              <button
                onClick={() => setSelectedCategory('all')}
                className="text-[10px] bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-750 text-slate-600 dark:text-slate-350 px-2.5 py-1 rounded-lg font-black uppercase tracking-wider transition cursor-pointer"
              >
                Clear Filter
              </button>
            )}
          </div>

          <div className="space-y-4">
            {sortedCategories.map((cat) => {
              const isSelected = selectedCategory === cat.id;

              return (
                <div
                  key={cat.id}
                  onClick={() => setSelectedCategory(isSelected ? 'all' : cat.id)}
                  className={`p-3 rounded-2xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-slate-100/70 dark:bg-slate-800/50 border-slate-350 dark:border-slate-700 shadow-md scale-[1.01]'
                      : 'border-slate-50 dark:border-slate-800/40 hover:bg-slate-50/50 dark:hover:bg-slate-850/50 hover:border-slate-150 dark:hover:border-slate-750'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-lg ${isCategoryFocused(cat.id, getCategoryThemeColor(cat.id))}`}>
                        {getCategoryEmoji(cat.id)}
                      </div>
                      <span className="text-sm font-bold text-slate-850 dark:text-slate-100 truncate">{cat.label}</span>
                      <span className="text-[10px] bg-slate-150 dark:bg-slate-800 text-slate-500 dark:text-slate-400 px-2 py-0.5 rounded-full font-bold">
                        {cat.count}
                      </span>
                    </div>

                    <div className="text-right flex-shrink-0">
                      <span className="font-mono text-sm font-bold text-slate-900 dark:text-white">
                        {trip.currency}{cat.amount.toFixed(2)}
                      </span>
                      <span className="text-[10px] text-slate-400 dark:text-slate-500 block font-mono font-bold mt-0.5">
                        {cat.percentage.toFixed(1)}%
                      </span>
                    </div>
                  </div>

                  {/* Colored percentage horizontal bar indicator */}
                  <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${getCategoryBgHex(cat.id)}`}
                      style={{ width: `${cat.percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>

      {/* Drill-down cost receipts */}
      {selectedCategory !== 'all' && (
        <div className="bg-slate-50 dark:bg-slate-950/40 border-2 border-slate-150 dark:border-slate-800 rounded-[2rem] p-6 shadow-inner animate-in slide-in-from-bottom-4 duration-305">
          <div className="flex justify-between items-center pb-4 border-b border-slate-200 dark:border-slate-800 mb-4">
            <h4 className="font-sans font-black text-slate-800 dark:text-white text-xs uppercase tracking-widest flex items-center gap-2">
              📂 Active filtering: {getCategoryById(selectedCategory as CategoryID).label} Logs
            </h4>
            <button
              onClick={() => setSelectedCategory('all')}
              className="text-[10px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white font-extrabold px-3 py-1.5 rounded-xl transition cursor-pointer"
            >
              Close
            </button>
          </div>

          <div className="space-y-2.5">
            {trip.expenses
              .filter((exp) => exp.category === selectedCategory)
              .map((exp) => (
                <div
                  key={exp.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/80 p-4 rounded-xl flex items-center justify-between text-xs hover:shadow-sm dark:hover:shadow-none transition"
                >
                  <div className="truncate pr-3 text-slate-850 dark:text-slate-150">
                    <div className="font-bold text-slate-900 dark:text-white truncate text-sm">{exp.title}</div>
                    <div className="text-[10px] text-slate-400 dark:text-slate-500 font-semibold mt-0.5">
                      Date: {exp.date} • Paid by {trip.members.find((m) => m.id === exp.payerId)?.name || 'Guest'}
                    </div>
                  </div>
                  <span className="font-mono font-black text-slate-900 dark:text-white text-sm shrink-0">
                    {trip.currency}{exp.amount.toFixed(2)}
                  </span>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );

  function isCategoryFocused(id: CategoryID, defaultBg: string): string {
    return selectedCategory === 'all' || selectedCategory === id ? defaultBg : 'bg-slate-200 dark:bg-slate-850 text-slate-400 dark:text-slate-500';
  }
}
