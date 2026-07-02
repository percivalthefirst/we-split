import React, { useState, useEffect } from 'react';
import { Trip, Expense, Member, CategoryID, CategoryInfo } from '../types';
import { calculateBalances, calculateSettlements } from '../utils/calculations';
import { CATEGORIES, getCategoryById } from '../utils/categories';
import { 
  Plus, Search, Calendar, User, ToggleLeft, ToggleRight, Trash2, Tag, 
  HelpCircle, Utensils, Car, Hotel, Ticket, ShoppingBag, Layers, 
  Coins, Wallet, Sparkles, Filter, ChevronDown, ChevronUp, UserCheck, Check,
  ChevronLeft, ChevronRight, CheckCircle, AlertCircle, ArrowRightLeft,
  Inbox, X, Pencil
} from 'lucide-react';

interface ExpensesTabProps {
  trip: Trip;
  activeSpectatorId: string;
  onChangeSpectatorId: (id: string) => void;
  onAddExpense: (expense: Omit<Expense, 'id'>) => void;
  onDeleteExpense: (id: string) => void;
  onUpdateTrip?: (updatedTrip: Trip) => void;
  onRecordSettleUp?: (fromId: string, toId: string, amount: number) => void;
}

export function ExpensesTab({
  trip,
  activeSpectatorId,
  onChangeSpectatorId,
  onAddExpense,
  onDeleteExpense,
  onUpdateTrip,
  onRecordSettleUp,
}: ExpensesTabProps) {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isSpectatorDropdownOpen, setIsSpectatorDropdownOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');

  // Calendar States
  const [calendarYear, setCalendarYear] = useState(() => new Date().getFullYear());
  const [calendarMonth, setCalendarMonth] = useState(() => new Date().getMonth());
  const [selectedDay, setSelectedDay] = useState<number>(() => new Date().getDate());

  const getPaddedDateString = (year: number, month: number, day: number): string => {
    const mm = String(month + 1).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    return `${year}-${mm}-${dd}`;
  };

  const MONTH_NAMES = [
    "January", "February", "March", "April", "May", "June", 
    "July", "August", "September", "October", "November", "December"
  ];

  // Form Field States
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [payerId, setPayerId] = useState(trip.members[0]?.id || '');
  const [category, setCategory] = useState<CategoryID>('food');
  const [splitType, setSplitType] = useState<'DIVISIBLE_ALL' | 'SINGLE_PAYER'>('DIVISIBLE_ALL');
  const [date, setDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  });

  // Multi-payer and Custom splits states
  const [isMultiPayer, setIsMultiPayer] = useState(false);
  const [payerAmounts, setPayerAmounts] = useState<Record<string, string>>({});
  const [hasCustomSplit, setHasCustomSplit] = useState(false);
  const [shareAmounts, setShareAmounts] = useState<Record<string, string>>({});
  const [selectedDetailExpense, setSelectedDetailExpense] = useState<Expense | null>(null);

  // Edit / Multiselect state additions
  const [editingExpenseId, setEditingExpenseId] = useState<string | null>(null);
  const [chipContributors, setChipContributors] = useState<string[]>(() => trip.members.map((m) => m.id));
  const [isChipContributorsOpen, setIsChipContributorsOpen] = useState(false);

  useEffect(() => {
    if (!editingExpenseId) {
      setChipContributors(trip.members.map((m) => m.id));
    }
  }, [trip.members, editingExpenseId]);

  // Chip form states
  const [formMode, setFormMode] = useState<'expense' | 'chip'>('expense');
  const [chipType, setChipType] = useState<'everyone' | 'single'>('everyone');
  const [chipPayerId, setChipPayerId] = useState(trip.members[0]?.id || '');
  const [chipAmount, setChipAmount] = useState('');
  const [chipDate, setChipDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  });

  // Filter/Search States
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('all');
  const [selectedSplitFilter, setSelectedSplitFilter] = useState<string>('all');

  // Compute stats
  const totalPotChips = trip.expenses
    .filter((e) => e.isChip)
    .reduce((sum, e) => sum + e.amount, 0);

  const totalPotSpent = trip.expenses
    .filter((e) => !e.isChip && e.payerId === 'pot_money')
    .reduce((sum, e) => sum + e.amount, 0);

  const potBalance = totalPotChips - totalPotSpent;

  // Exclude chips from the trip's direct total spending representation
  const totalSpent = trip.expenses
    .filter((e) => !e.isChip)
    .reduce((sum, exp) => sum + exp.amount, 0);

  const balances = calculateBalances(trip.members, trip.expenses);
  const spectatorUser = trip.members.find((m) => m.id === activeSpectatorId);
  const spectatorBalance = spectatorUser ? (balances[spectatorUser.id] || 0) : 0;

  // Budget calculations
  const budgetUsagePercent = trip.budget ? Math.min(100, (totalSpent / trip.budget) * 100) : 0;

  // Helper for dynamic vector Icons
  const renderCategoryIcon = (id: CategoryID, className = "w-5 h-5") => {
    switch (id) {
      case 'food':
        return <Utensils className={className} />;
      case 'transport':
        return <Car className={className} />;
      case 'lodging':
        return <Hotel className={className} />;
      case 'activities':
        return <Ticket className={className} />;
      case 'shopping':
        return <ShoppingBag className={className} />;
      default:
        return <Layers className={className} />;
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

  const handleCloseForm = () => {
    setIsFormOpen(false);
    setEditingExpenseId(null);
    setTitle('');
    setAmount('');
    setPayerId(trip.members[0]?.id || '');
    setCategory('food');
    setSplitType('DIVISIBLE_ALL');
    setDate(new Date().toISOString().split('T')[0]);
    setIsMultiPayer(false);
    setPayerAmounts({});
    setHasCustomSplit(false);
    setShareAmounts({});
    setChipAmount('');
    setChipDate(new Date().toISOString().split('T')[0]);
    setChipContributors(trip.members.map((m) => m.id));
  };

  const handleStartEdit = (exp: Expense) => {
    setSelectedDetailExpense(null);
    setEditingExpenseId(exp.id);
    
    if (exp.isChip) {
      setFormMode('chip');
      const contributors = exp.payersSplit ? Object.keys(exp.payersSplit) : trip.members.map(m => m.id);
      const isCount = contributors.length || 1;
      setChipAmount((exp.amount / isCount).toFixed(2));
      setChipContributors(contributors);
      setChipDate(exp.date);
    } else {
      setFormMode('expense');
      setTitle(exp.title);
      setAmount(exp.amount.toString());
      setPayerId(exp.payerId);
      setCategory(exp.category || 'food');
      setSplitType(exp.type);
      setDate(exp.date);
      
      if (exp.payersSplit && Object.keys(exp.payersSplit).length > 0) {
        setIsMultiPayer(true);
        const amounts: Record<string, string> = {};
        Object.entries(exp.payersSplit).forEach(([pId, val]) => {
          amounts[pId] = val.toString();
        });
        setPayerAmounts(amounts);
      } else {
        setIsMultiPayer(false);
        setPayerAmounts({});
      }

      if (exp.sharesSplit && Object.keys(exp.sharesSplit).length > 0) {
        setHasCustomSplit(true);
        const amounts: Record<string, string> = {};
        Object.entries(exp.sharesSplit).forEach(([pId, val]) => {
          amounts[pId] = val.toString();
        });
        setShareAmounts(amounts);
      } else {
        setHasCustomSplit(false);
        setShareAmounts({});
      }
    }
    
    setIsFormOpen(true);
    
    setTimeout(() => {
      const accordionEl = document.getElementById('btn-add-expense-accordion');
      if (accordionEl) {
        accordionEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 80);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (formMode === 'chip') {
      const parsedAmount = parseFloat(chipAmount);
      if (isNaN(parsedAmount) || parsedAmount <= 0) return;
      if (chipContributors.length === 0) return;

      const payersSplit: Record<string, number> = {};
      chipContributors.forEach((cId) => {
        payersSplit[cId] = parsedAmount;
      });

      const contributorNames = chipContributors
        .map((id) => trip.members.find((m) => m.id === id)?.name)
        .filter(Boolean);

      const titleStr = chipContributors.length === trip.members.length
        ? 'Chip-in: Everyone'
        : `Chip-in: ${contributorNames.slice(0, 2).join(', ')}${contributorNames.length > 2 ? ` (+${contributorNames.length - 2} more)` : ''}`;

      if (editingExpenseId) {
        const updatedExpenses = trip.expenses.map((exp) => {
          if (exp.id === editingExpenseId) {
            return {
              ...exp,
              title: titleStr,
              amount: parsedAmount * chipContributors.length,
              payerId: 'pot_money',
              date: chipDate,
              type: 'SINGLE_PAYER',
              category: 'other',
              participants: [],
              isChip: true,
              payersSplit,
            } as Expense;
          }
          return exp;
        });
        if (onUpdateTrip) {
          onUpdateTrip({
            ...trip,
            expenses: updatedExpenses,
          });
        }
      } else {
        onAddExpense({
          title: titleStr,
          amount: parsedAmount * chipContributors.length,
          payerId: 'pot_money',
          date: chipDate,
          type: 'SINGLE_PAYER',
          category: 'other',
          participants: [],
          isChip: true,
          payersSplit,
        });
      }

      handleCloseForm();
      return;
    }

    const parsedAmount = parseFloat(amount);
    if (!title.trim() || isNaN(parsedAmount) || parsedAmount <= 0) return;

    // Process payers split
    let finalPayersSplit: Record<string, number> | undefined = undefined;
    if (isMultiPayer) {
      finalPayersSplit = {};
      Object.entries(payerAmounts).forEach(([mId, strVal]) => {
        const val = parseFloat(strVal) || 0;
        if (val > 0) {
          finalPayersSplit![mId] = val;
        }
      });
      if (Object.keys(finalPayersSplit).length === 0) {
        finalPayersSplit = undefined;
      }
    }

    // Process shares split
    let finalSharesSplit: Record<string, number> | undefined = undefined;
    let finalParticipants = splitType === 'DIVISIBLE_ALL' 
      ? trip.members.map((m) => m.id) 
      : [payerId];

    if (splitType === 'DIVISIBLE_ALL' && hasCustomSplit) {
      finalSharesSplit = {};
      const activeParts: string[] = [];
      Object.entries(shareAmounts).forEach(([mId, strVal]) => {
        const val = parseFloat(strVal) || 0;
        if (val > 0) {
          finalSharesSplit![mId] = val;
          activeParts.push(mId);
        }
      });
      if (Object.keys(finalSharesSplit).length > 0) {
        finalParticipants = activeParts;
      } else {
        finalSharesSplit = undefined;
      }
    }

    if (editingExpenseId) {
      const updatedExpenses = trip.expenses.map((exp) => {
        if (exp.id === editingExpenseId) {
          return {
            ...exp,
            title: title.trim(),
            amount: parsedAmount,
            payerId: isMultiPayer ? (trip.members[0]?.id || '') : payerId,
            date,
            type: splitType,
            category,
            participants: finalParticipants,
            payersSplit: finalPayersSplit,
            sharesSplit: finalSharesSplit,
            isChip: false,
          } as Expense;
        }
        return exp;
      });
      if (onUpdateTrip) {
        onUpdateTrip({
          ...trip,
          expenses: updatedExpenses,
        });
      }
    } else {
      onAddExpense({
        title: title.trim(),
        amount: parsedAmount,
        payerId: isMultiPayer ? (trip.members[0]?.id || '') : payerId,
        date,
        type: splitType,
        category,
        participants: finalParticipants,
        payersSplit: finalPayersSplit,
        sharesSplit: finalSharesSplit,
      });
    }

    handleCloseForm();
  };

  // Filter logic
  const filteredExpenses = trip.expenses
    .filter((exp) => {
      const matchSearch = exp.title.toLowerCase().includes(searchQuery.toLowerCase());
      const matchCategory = selectedCategoryFilter === 'all' || exp.category === selectedCategoryFilter;
      const matchSplit = selectedSplitFilter === 'all' 
        || (selectedSplitFilter === 'shared' && exp.type === 'DIVISIBLE_ALL')
        || (selectedSplitFilter === 'individual' && exp.type === 'SINGLE_PAYER');
      return matchSearch && matchCategory && matchSplit;
    })
    .sort((a, b) => b.date.localeCompare(a.date)); // descending dates

  return (
    <div className="space-y-6 text-slate-800 dark:text-slate-100">
      
      {/* Dynamic Dashboard Banner with Active Spectator Check */}
      <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-zinc-900 text-white rounded-3xl p-6 sm:p-8 relative overflow-hidden shadow-xl dark:shadow-none">
        <div className="absolute right-0 top-0 translate-x-12 -translate-y-12 w-64 h-64 bg-white/5 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight uppercase text-white">{trip.name}</h1>
            </div>
            
            {/* Spectator profile switcher in primary header banner */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[10px] text-slate-300 dark:text-slate-400 font-bold uppercase tracking-wider mr-1.5 flex items-center gap-1">
                <UserCheck className="w-3.5 h-3.5" /> Who are you?
              </span>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setIsSpectatorDropdownOpen(!isSpectatorDropdownOpen)}
                  className="flex items-center gap-1.5 text-[10px] sm:text-xs px-3.5 py-1.5 rounded-full transition font-bold uppercase tracking-wider border cursor-pointer bg-white text-slate-950 border-white shadow-sm hover:bg-slate-100"
                >
                  <span>{spectatorUser ? spectatorUser.name : '🎬 Viewer Mode'}</span>
                  <ChevronDown className="w-3 h-3 stroke-[2.5]" />
                </button>

                {isSpectatorDropdownOpen && (
                  <>
                    <div 
                      className="fixed inset-0 z-40 bg-transparent" 
                      onClick={() => setIsSpectatorDropdownOpen(false)}
                    />
                    
                    <div className="absolute left-0 mt-1.5 w-44 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl py-1.5 z-55 text-slate-950 dark:text-slate-100 animate-in fade-in slide-in-from-top-1 duration-100 max-h-60 overflow-y-auto scrollbar-thin">
                      <button
                        type="button"
                        onClick={() => {
                          onChangeSpectatorId('');
                          setIsSpectatorDropdownOpen(false);
                        }}
                        className={`w-full text-left px-4 py-2 text-[10.5px] font-bold uppercase tracking-wide transition-colors flex items-center justify-between cursor-pointer ${
                          activeSpectatorId === ''
                            ? 'bg-slate-100 dark:bg-slate-800 text-slate-955 dark:text-white'
                            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-850 hover:text-slate-955 dark:hover:text-white'
                        }`}
                      >
                        <span>🎬 Viewer Mode</span>
                        {activeSpectatorId === '' && (
                          <Check className="w-3.5 h-3.5 text-slate-950 dark:text-white flex-shrink-0" />
                        )}
                      </button>

                      <div className="border-t border-slate-100 dark:border-slate-800 my-1" />

                      {trip.members.map((member) => (
                        <button
                          key={member.id}
                          type="button"
                          onClick={() => {
                            onChangeSpectatorId(member.id);
                            setIsSpectatorDropdownOpen(false);
                          }}
                          className={`w-full text-left px-4 py-2 text-[10.5px] font-bold uppercase tracking-wide transition-colors flex items-center justify-between cursor-pointer ${
                            activeSpectatorId === member.id
                              ? 'bg-slate-100 dark:bg-slate-800 text-slate-950 dark:text-white'
                              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-850 hover:text-slate-955 dark:hover:text-white'
                          }`}
                        >
                          <span>{member.name}</span>
                          {activeSpectatorId === member.id && (
                            <Check className="w-3.5 h-3.5 text-slate-950 dark:text-white flex-shrink-0" />
                          )}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Quick monetary widgets of the Vibrant Theme */}
          <div className="flex flex-wrap items-center gap-4">
            {/* Total Spent widget */}
            <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/20 shadow-inner flex-1 min-w-[130px] md:flex-initial">
              <p className="text-[9px] uppercase font-bold tracking-wider text-slate-300 mb-1">Total Spent</p>
              <p className="text-xl sm:text-2xl font-black">
                {trip.currency}{totalSpent.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            </div>

            {/* Pot Money Pool widget */}
            <div className="bg-amber-550/20 backdrop-blur-md p-4 rounded-2xl border border-amber-500/30 shadow-inner flex-1 min-w-[130px] md:flex-initial text-amber-200">
              <p className="text-[9px] uppercase font-bold tracking-wider text-amber-300/85 mb-1 flex items-center gap-1 font-semibold leading-tight">
                <span>💰 Pot Money Pool</span>
              </p>
              <p className="text-xl sm:text-2xl font-black text-amber-400">
                {trip.currency}{potBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            </div>

            {/* Spectator Owe/Owed status widget */}
            {spectatorUser ? (
              <>
                {spectatorBalance > 0 ? (
                  <div className="bg-emerald-500 p-4 rounded-2xl shadow-lg border border-emerald-400/20 text-white flex-1 min-w-[130px] md:flex-initial">
                    <p className="text-[9px] uppercase font-bold tracking-wider text-emerald-100 mb-1">{spectatorUser.name}'s Share</p>
                    <p className="text-xl sm:text-2xl font-black">
                      +{trip.currency}{spectatorBalance.toFixed(2)}
                    </p>
                  </div>
                ) : spectatorBalance < 0 ? (
                  <div className="bg-rose-550 p-4 rounded-2xl shadow-lg border border-rose-500/25 text-white flex-1 min-w-[130px] md:flex-initial">
                    <p className="text-[9px] uppercase font-bold tracking-wider text-rose-100 mb-1">{spectatorUser.name}'s Share</p>
                    <p className="text-xl sm:text-2xl font-black">
                      -{trip.currency}{Math.abs(spectatorBalance).toFixed(2)}
                    </p>
                  </div>
                ) : (
                  <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/20 shadow-inner flex-1 min-w-[130px] md:flex-initial">
                    <p className="text-[9px] uppercase font-bold tracking-wider text-slate-300 mb-1">{spectatorUser.name}'s Share</p>
                    <p className="text-xl sm:text-2xl font-black text-white/90">
                      Settled
                    </p>
                  </div>
                )}
              </>
            ) : (
              <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/20 shadow-inner flex-1 min-w-[130px] md:flex-initial">
                <p className="text-[9px] uppercase font-bold tracking-wider text-slate-300 mb-1">Active Viewer</p>
                <p className="text-base sm:text-lg font-black text-white mt-1">
                  Spectator
                </p>
                <p className="text-[8px] text-slate-400 mt-1 font-semibold leading-none">No friend selected</p>
              </div>
            )}
          </div>
        </div>

        {/* Dynamic Budget Slider */}
        {trip.budget && (
          <div className="border-t border-slate-800 mt-5 pt-4">
            <div className="flex justify-between items-center text-xs text-slate-300 mb-1.5 font-sans">
              <span className="flex items-center gap-1 font-semibold">
                Spent: <strong className="text-white">{trip.currency}{totalSpent.toFixed(0)}</strong>
              </span>
              <span className="font-semibold">Max Budget: <strong className="text-white">{trip.currency}{trip.budget}</strong></span>
              <span className="font-bold">{budgetUsagePercent.toFixed(0)}% Used</span>
            </div>
            <div className="w-full bg-white/20 h-2 rounded-full overflow-hidden">
              <div 
                className={`h-full rounded-full transition-all duration-300 ${
                  budgetUsagePercent > 90 ? 'bg-red-400' : budgetUsagePercent > 70 ? 'bg-amber-400' : 'bg-emerald-400'
                }`}
                style={{ width: `${budgetUsagePercent}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Accordion Expandable Cost Adder Panel */}
      <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-[2rem] shadow-xl shadow-slate-100/40 dark:shadow-none overflow-hidden transition-all duration-200">
        <button
          onClick={() => setIsFormOpen(!isFormOpen)}
          className="w-full px-6 py-5 flex items-center justify-between text-left hover:bg-slate-50 dark:hover:bg-slate-850/60 transition focus:outline-none cursor-pointer"
          id="btn-add-expense-accordion"
        >
          <div className="flex items-center gap-4">
            <div className="p-3 bg-slate-950 dark:bg-white text-white dark:text-slate-950 rounded-2xl font-bold shadow-md dark:shadow-none">
              <Plus className="w-5 h-5 stroke-[3]" />
            </div>
            <div>
              <h3 className="font-sans font-black text-slate-800 dark:text-white text-base">{editingExpenseId ? 'Edit Transaction' : 'Add Transaction'}</h3>
              <p className="text-xs text-slate-400 mt-0.5">{editingExpenseId ? 'Correct details of this transaction' : 'Add a new sheet or chip-in to share with friends'}</p>
            </div>
          </div>
          {isFormOpen ? (
            <ChevronUp className="w-6 h-6 text-slate-400" />
          ) : (
            <ChevronDown className="w-6 h-6 text-slate-400" />
          )}
        </button>

        {isFormOpen && (
          <form onSubmit={handleFormSubmit} className="p-6 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-5 animate-in slide-in-from-top-4 duration-200">
            
            {/* Form Mode Tabs: Expense / Log Chip */}
            <div className="flex border-b border-slate-100 dark:border-slate-800 pb-3 mb-4">
              <button
                type="button"
                onClick={() => setFormMode('expense')}
                className={`flex-1 py-2 text-center text-xs font-black uppercase tracking-wider transition-all duration-155 border-b-2 cursor-pointer ${
                  formMode === 'expense'
                    ? 'text-slate-900 dark:text-white border-slate-950 dark:border-white font-extrabold'
                    : 'text-slate-400 dark:text-slate-500 hover:text-slate-755 border-transparent font-semibold'
                }`}
              >
                💸 Expense
              </button>
              <button
                type="button"
                onClick={() => setFormMode('chip')}
                className={`flex-1 py-2 text-center text-xs font-black uppercase tracking-wider transition-all duration-155 border-b-2 cursor-pointer ${
                  formMode === 'chip'
                    ? 'text-amber-500 dark:text-amber-400 border-amber-500 dark:border-amber-400 font-extrabold'
                    : 'text-slate-400 dark:text-slate-500 hover:text-slate-755 border-transparent font-semibold'
                }`}
              >
                🪙 Log Chip-in (Pot Money)
              </button>
            </div>

            {formMode === 'chip' ? (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 ml-1 mb-1.5">Who is contributing? *</label>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setIsChipContributorsOpen(!isChipContributorsOpen)}
                      className="w-full px-4 py-3 rounded-2xl border-2 border-slate-150 dark:border-slate-800 text-slate-900 dark:text-white bg-slate-50 dark:bg-slate-955 focus:bg-white dark:focus:bg-slate-900 focus:border-slate-950 dark:focus:border-white focus:outline-none text-xs sm:text-sm font-semibold transition flex items-center justify-between cursor-pointer"
                    >
                      <span className="truncate">
                        {chipContributors.length === 0
                          ? 'Choose contributors'
                          : chipContributors.length === trip.members.length
                          ? '👥 Everyone'
                          : `👤 ${chipContributors.length} Friend${chipContributors.length > 1 ? 's' : ''}`}
                      </span>
                      <ChevronDown className="w-4 h-4 ml-1.5 text-slate-550" />
                    </button>

                    {isChipContributorsOpen && (
                      <>
                        <div
                          className="fixed inset-0 z-40 bg-transparent"
                          onClick={() => setIsChipContributorsOpen(false)}
                        />
                        <div className="absolute top-full left-0 right-0 mt-2 p-3 bg-white dark:bg-slate-900 border-2 border-slate-150 dark:border-slate-800 rounded-2xl shadow-xl z-50 space-y-2 max-h-[220px] overflow-y-auto">
                          {/* Toggle All / "Everyone" check item */}
                          <label className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-950 cursor-pointer transition select-none text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider border-b border-slate-100 dark:border-slate-800 pb-2.5">
                            <input
                              type="checkbox"
                              checked={chipContributors.length === trip.members.length}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setChipContributors(trip.members.map((m) => m.id));
                                } else {
                                  setChipContributors([]);
                                }
                              }}
                              className="rounded border-slate-300 dark:border-slate-700 text-amber-500 focus:ring-amber-500 w-4 h-4 cursor-pointer"
                            />
                            👥 Everyone (All Members)
                          </label>

                          {/* Member list checks */}
                          <div className="space-y-1 pt-1">
                            {trip.members.map((m) => {
                              const isChecked = chipContributors.includes(m.id);
                              return (
                                <label
                                  key={m.id}
                                  className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-950 cursor-pointer transition select-none text-xs font-bold text-slate-650 dark:text-slate-355"
                                >
                                  <input
                                    type="checkbox"
                                    checked={isChecked}
                                    onChange={() => {
                                      if (isChecked) {
                                        setChipContributors(chipContributors.filter((id) => id !== m.id));
                                      } else {
                                        setChipContributors([...chipContributors, m.id]);
                                      }
                                    }}
                                    className="rounded border-slate-300 dark:border-slate-700 text-amber-500 focus:ring-amber-500 w-4 h-4 cursor-pointer"
                                  />
                                  <span className="flex-1 truncate">{m.name}</span>
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 ml-1 mb-1.5">
                    Contribution per head *
                  </label>
                  <div className="flex gap-2">
                    <span className="px-3.5 py-3 rounded-2xl border border-slate-150 dark:border-slate-800 text-slate-900 dark:text-white bg-slate-50 dark:bg-slate-955 font-bold text-xs sm:text-sm flex items-center justify-center">
                      {trip.currency}
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      placeholder="0.00"
                      value={chipAmount}
                      onChange={(e) => setChipAmount(e.target.value)}
                      className="flex-1 px-4 py-3 rounded-2xl border-2 border-slate-150 dark:border-slate-800 text-slate-955 dark:text-white bg-slate-50 dark:bg-slate-955 focus:bg-white dark:focus:bg-slate-900 focus:border-slate-950 dark:focus:border-white focus:outline-none text-xs sm:text-sm font-mono font-bold transition"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500 tracking-wider ml-1 mb-1.5">Contribution Date</label>
                    <input
                      type="date"
                      value={chipDate}
                      onChange={(e) => setChipDate(e.target.value)}
                      className="w-full px-4 py-3 rounded-2xl border-2 border-slate-150 dark:border-slate-800 text-slate-905 dark:text-white bg-slate-50 dark:bg-slate-950 focus:bg-white dark:focus:bg-slate-900 focus:border-slate-950 dark:focus:border-white focus:outline-none text-xs sm:text-sm font-semibold transition"
                    />
                  </div>
                </div>

                {chipContributors.length > 0 && chipAmount && !isNaN(parseFloat(chipAmount)) && (
                  <div className="bg-amber-100/30 dark:bg-amber-955/20 p-4 rounded-2xl border border-amber-200/40 text-xs text-amber-800 dark:text-amber-400 font-bold font-sans">
                    💰 Summary Checklist: {chipContributors.length === trip.members.length ? 'Everyone' : `${chipContributors.length} member(s)`} will contribute {trip.currency}{parseFloat(chipAmount).toFixed(2)} each. A total pooled sum of {trip.currency}{(parseFloat(chipAmount) * chipContributors.length).toFixed(2)} will be logged in the "Pot Money"!
                  </div>
                )}
              </div>
            ) : (
              <>
                {/* Title & Amount row */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500 tracking-wider ml-1 mb-1.5">What did you buy? *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Scooter rentals, Dinner..."
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-4 py-3 rounded-2xl border-2 border-slate-150 dark:border-slate-800 text-slate-900 dark:text-white bg-slate-50 dark:bg-slate-950 focus:bg-white dark:focus:bg-slate-900 focus:border-slate-950 dark:focus:border-white focus:outline-none text-xs sm:text-sm font-semibold transition"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500 tracking-wider ml-1 mb-1.5">Amount & Currency *</label>
                <div className="flex gap-2">
                  <select
                    value={trip.currency}
                    onChange={(e) => {
                      if (onUpdateTrip) {
                        onUpdateTrip({
                          ...trip,
                          currency: e.target.value
                        });
                      }
                    }}
                    title="Change Trip Currency"
                    className="px-2 py-3 rounded-2xl border-2 border-slate-150 dark:border-slate-800 text-slate-955 dark:text-white bg-slate-55 dark:bg-slate-950 focus:bg-white dark:focus:bg-slate-900 focus:border-slate-950 dark:focus:border-white focus:outline-none text-xs sm:text-sm font-bold font-sans text-center cursor-pointer w-16"
                  >
                    <option value="$">$ ($)</option>
                    <option value="₱">₱ (₱)</option>
                    <option value="€">€ (€)</option>
                    <option value="£">£ (£)</option>
                    <option value="¥">¥ (¥)</option>
                    <option value="₹ font-sans">₹ (₹)</option>
                    <option value="₩">₩ (₩)</option>
                  </select>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    placeholder="0.00"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="flex-1 px-4 py-3 rounded-2xl border-2 border-slate-150 dark:border-slate-800 text-slate-950 dark:text-white bg-slate-50 dark:bg-slate-950 focus:bg-white dark:focus:bg-slate-900 focus:border-slate-950 dark:focus:border-white focus:outline-none text-xs sm:text-sm font-mono font-bold transition"
                  />
                </div>
              </div>
            </div>

            {/* Payee Selection & Cost Categorization */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500 tracking-wider ml-1 mb-2">Who paid? *</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {trip.members.map((m) => {
                    const isSelected = !isMultiPayer && payerId === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setIsMultiPayer(false);
                          setPayerId(m.id);
                        }}
                        className={`py-2 px-3 rounded-xl border text-xs text-center transition cursor-pointer ${
                          isSelected
                            ? 'bg-slate-950 dark:bg-white text-white dark:text-slate-950 border-slate-950 dark:border-white font-bold shadow'
                            : 'bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300 border-slate-100 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-850 font-bold'
                        }`}
                      >
                        {m.name}
                      </button>
                    );
                  })}

                  {/* Pot Money button option */}
                  <button
                    type="button"
                    onClick={() => {
                      setIsMultiPayer(false);
                      setPayerId('pot_money');
                    }}
                    className={`col-span-2 py-2 px-3 rounded-xl border text-xs text-center transition cursor-pointer flex items-center justify-center gap-1.5 ${
                      !isMultiPayer && payerId === 'pot_money'
                        ? 'bg-amber-500 text-white border-amber-500 font-bold shadow animate-pulse'
                        : 'bg-amber-50/50 dark:bg-amber-950/20 text-amber-600 dark:text-amber-400 border-amber-200/50 dark:border-amber-900/35 hover:bg-amber-100 font-bold'
                    }`}
                  >
                    <span>💰 Pot Money {potBalance <= 0 && '(Empty)'}</span>
                  </button>
                </div>

                {payerId !== 'pot_money' && (
                  <div className="mt-3 flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="toggle-multi-payer"
                      checked={isMultiPayer}
                      onChange={(e) => {
                        setIsMultiPayer(e.target.checked);
                        const initial: Record<string, string> = {};
                        trip.members.forEach((m, idx) => {
                          if (e.target.checked && amount) {
                            const halfVal = (parseFloat(amount) / 2).toFixed(2);
                            initial[m.id] = idx < 2 ? halfVal : '0.00';
                          } else {
                            initial[m.id] = '';
                          }
                        });
                        setPayerAmounts(initial);
                      }}
                      className="rounded border-slate-350 text-slate-950 focus:ring-slate-950 w-4 h-4 cursor-pointer"
                    />
                    <label htmlFor="toggle-multi-payer" className="text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer select-none">
                      Multiple people paid for this item
                    </label>
                  </div>
                )}

                {isMultiPayer && (
                  <div className="mt-3 bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-150 dark:border-slate-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Amount Paid</span>
                      <button
                        type="button"
                        onClick={() => {
                          const amtVal = parseFloat(amount);
                          if (!isNaN(amtVal) && amtVal > 0) {
                            const splitAmt = (amtVal / 2).toFixed(2);
                            const updated: Record<string, string> = {};
                            trip.members.forEach((m, idx) => {
                              updated[m.id] = idx < 2 ? splitAmt : '0.00';
                            });
                            setPayerAmounts(updated);
                          }
                        }}
                        className="text-[10px] font-extrabold text-slate-900 dark:text-white hover:underline cursor-pointer"
                      >
                        Set default (Half/Half first 2)
                      </button>
                    </div>
                    <div className="space-y-2">
                      {trip.members.map((m) => (
                        <div key={m.id} className="flex items-center justify-between gap-3 bg-white dark:bg-slate-900 px-3 py-2 rounded-lg border border-slate-100 dark:border-slate-800">
                          <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{m.name}</span>
                          <div className="flex items-center gap-1">
                            <span className="text-xs font-mono font-bold text-slate-400">{trip.currency}</span>
                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              placeholder="0.00"
                              value={payerAmounts[m.id] || ''}
                              onChange={(e) => {
                                setPayerAmounts({
                                  ...payerAmounts,
                                  [m.id]: e.target.value
                                });
                              }}
                              className="w-20 px-2 py-1 text-xs font-mono text-right rounded border border-slate-200 dark:border-slate-800 focus:outline-none focus:border-slate-950 dark:focus:border-white bg-slate-50 dark:bg-slate-950 font-bold"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                    {(() => {
                      const sum = Object.values(payerAmounts).reduce((acc, val) => acc + (parseFloat(val) || 0), 0);
                      const diff = parseFloat(amount) - sum;
                      if (Math.abs(diff) > 0.01 && !isNaN(parseFloat(amount))) {
                        return (
                           <p className="text-[10px] text-amber-600 font-bold">
                            Notice: Payments sum ({trip.currency}{sum.toFixed(2)}) must equal cost ({trip.currency}{parseFloat(amount).toFixed(2)})
                          </p>
                        );
                      }
                      return null;
                    })()}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500 tracking-wider ml-1 mb-2">Category *</label>
                <div className="grid grid-cols-3 gap-2">
                  {CATEGORIES.map((cat) => {
                    const isSelected = category === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setCategory(cat.id)}
                        className={`py-2 px-1.5 rounded-xl border text-[10px] sm:text-xs flex items-center justify-center gap-1 transition truncate cursor-pointer ${
                          isSelected
                            ? 'bg-slate-950 dark:bg-white text-white dark:text-slate-950 border-slate-950 dark:border-white font-bold shadow-md'
                            : 'bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300 border-slate-100 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-850 font-bold'
                        }`}
                        title={cat.label}
                      >
                        <span className="text-sm text-slate-500 dark:text-slate-400">{renderCategoryIcon(cat.id, "w-4 h-4")}</span>
                        <span>{cat.label.split(' ')[0]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Cost split logic picker */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-1">
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500 tracking-wider ml-1 mb-2">Split type *</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                  <button
                    type="button"
                    onClick={() => {
                      setSplitType('DIVISIBLE_ALL');
                      setHasCustomSplit(false);
                    }}
                    className={`p-4 rounded-2xl border-2 text-left transition duration-150 flex flex-col justify-between cursor-pointer ${
                      splitType === 'DIVISIBLE_ALL' && !hasCustomSplit
                        ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white border-slate-900 dark:border-white shadow-sm'
                        : 'bg-slate-50 dark:bg-slate-950 border-transparent text-slate-600 dark:text-slate-300 hover:bg-slate-105'
                    }`}
                  >
                    <div className="font-bold text-xs">Split with everyone</div>
                    <div className="text-[10px] text-slate-400 mt-1.5 leading-normal">
                      Split evenly among all {trip.members.length} trip friends
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSplitType('SINGLE_PAYER');
                      setHasCustomSplit(false);
                    }}
                    className={`p-4 rounded-2xl border-2 text-left transition duration-150 flex flex-col justify-between cursor-pointer ${
                      splitType === 'SINGLE_PAYER'
                        ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white border-slate-900 dark:border-white shadow-sm'
                        : 'bg-slate-50 dark:bg-slate-950 border-transparent text-slate-600 dark:text-slate-300 hover:bg-slate-105'
                    }`}
                  >
                    <div className="font-bold text-xs">Only me</div>
                    <div className="text-[10px] text-slate-400 mt-1.5 leading-normal">
                      Track this personal purchase without affecting balances
                    </div>
                  </button>
                </div>

                {splitType === 'DIVISIBLE_ALL' && (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id="toggle-custom-split"
                        checked={hasCustomSplit}
                        onChange={(e) => {
                          setHasCustomSplit(e.target.checked);
                          const initial: Record<string, string> = {};
                          trip.members.forEach((m, idx) => {
                            if (e.target.checked && amount) {
                              const halfVal = (parseFloat(amount) / 2).toFixed(2);
                              initial[m.id] = idx < 2 ? halfVal : '0.00';
                            } else {
                              initial[m.id] = '';
                            }
                          });
                          setShareAmounts(initial);
                        }}
                        className="rounded border-slate-350 text-slate-950 focus:ring-slate-950 w-4 h-4 cursor-pointer"
                      />
                      <label htmlFor="toggle-custom-split" className="text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer select-none">
                        Use specific share split (custom or half-cost)
                      </label>
                    </div>

                    {hasCustomSplit && (
                      <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-150 dark:border-slate-800 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Amount Owed</span>
                          <button
                            type="button"
                            onClick={() => {
                              const amtVal = parseFloat(amount);
                              if (!isNaN(amtVal) && amtVal > 0) {
                                const splitAmt = (amtVal / 2).toFixed(2);
                                const updated: Record<string, string> = {};
                                trip.members.forEach((m, idx) => {
                                  updated[m.id] = idx < 2 ? splitAmt : '0.00';
                                });
                                setShareAmounts(updated);
                              }
                            }}
                            className="text-[10px] font-extrabold text-slate-930 dark:text-white hover:underline cursor-pointer"
                          >
                            Set default (Half/Half first 2)
                          </button>
                        </div>
                        <div className="space-y-2">
                          {trip.members.map((m) => (
                             <div key={m.id} className="flex items-center justify-between gap-3 bg-white dark:bg-slate-900 px-3 py-2 rounded-lg border border-slate-100 dark:border-slate-800">
                              <span className="text-xs font-bold text-slate-705 dark:text-slate-200">{m.name}</span>
                              <div className="flex items-center gap-1">
                                <span className="text-xs font-mono font-bold text-slate-400">{trip.currency}</span>
                                <input
                                  type="number"
                                  step="0.01"
                                  min="0"
                                  placeholder="0.00"
                                  value={shareAmounts[m.id] || ''}
                                  onChange={(e) => {
                                    setShareAmounts({
                                      ...shareAmounts,
                                      [m.id]: e.target.value
                                    });
                                  }}
                                  className="w-20 px-2 py-1 text-xs font-mono text-right rounded border border-slate-200 dark:border-slate-850 focus:outline-none focus:border-slate-950 dark:focus:border-white bg-slate-50 dark:bg-slate-950 font-bold"
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                        {(() => {
                          const sum = Object.values(shareAmounts).reduce((acc, val) => acc + (parseFloat(val) || 0), 0);
                          const diff = parseFloat(amount) - sum;
                          if (Math.abs(diff) > 0.01 && !isNaN(parseFloat(amount))) {
                            return (
                              <p className="text-[10px] text-amber-600 font-bold">
                                Notice: Shares sum ({trip.currency}{sum.toFixed(2)}) must equal cost ({trip.currency}{parseFloat(amount).toFixed(2)})
                              </p>
                            );
                          }
                          return null;
                        })()}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500 tracking-wider ml-1 mb-1.5">Purchase Date</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-4 py-3 rounded-2xl border-2 border-slate-150 dark:border-slate-800 text-slate-900 dark:text-white bg-slate-50 dark:bg-slate-950 focus:bg-white dark:focus:bg-slate-900 focus:border-slate-950 dark:focus:border-white focus:outline-none text-xs sm:text-sm font-semibold transition"
                />
              </div>
            </div>
          </>)}

            <div className="flex gap-3 pt-3">
              <button
                type="submit"
                className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-4 px-6 rounded-2xl shadow-lg shadow-emerald-500/20 dark:shadow-none transition text-xs uppercase tracking-widest cursor-pointer"
              >
                {editingExpenseId
                  ? (formMode === 'chip' ? 'Update Pot Chip-in' : 'Update Cost')
                  : (formMode === 'chip' ? 'Record Pot Chip-in' : 'Log Cost')}
              </button>
              <button
                type="button"
                onClick={handleCloseForm}
                className="bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-755 text-slate-600 dark:text-slate-300 font-extrabold px-6 rounded-2xl transition text-xs uppercase tracking-wider cursor-pointer"
              >
                {editingExpenseId ? 'Cancel' : 'Close'}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* VIEW STATE SWITCHER (List vs Calendar Tracker) */}
      <div className="flex bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-1.5 rounded-2xl max-w-sm mx-auto shadow-sm transition-colors duration-200">
        <button
          type="button"
          onClick={() => setViewMode('list')}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold uppercase transition-all duration-150 cursor-pointer ${
            viewMode === 'list'
              ? 'bg-amber-500 text-white shadow-md'
              : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-850'
          }`}
        >
          <Wallet className="w-4 h-4" /> List View
        </button>
        <button
          type="button"
          onClick={() => setViewMode('calendar')}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold uppercase transition-all duration-150 cursor-pointer ${
            viewMode === 'calendar'
              ? 'bg-slate-900 text-white shadow-md'
              : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-850'
          }`}
          id="btn-calendar-view-trigger"
        >
          <Calendar className="w-4 h-4" /> Calendar Tracker
        </button>
      </div>

      {viewMode === 'list' ? (
        /* Group Costs & Ledger stream LIST VIEW */
        <div className="space-y-4">
          {/* Cost Stream Header with Search Filters */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[2rem] p-6 shadow-xl shadow-slate-150/40 dark:shadow-none space-y-4 transition-colors duration-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <h3 className="font-sans font-black text-slate-800 dark:text-white text-base sm:text-lg uppercase tracking-wider flex items-center gap-2">
                <span className="p-2 bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-150 rounded-xl select-none">
                  <Coins className="w-5 h-5 animate-pulse" />
                </span>
                Expenses Statement
              </h3>

              {/* Filter controls */}
              <div className="flex items-center gap-2">
                <select
                  value={selectedCategoryFilter}
                  onChange={(e) => setSelectedCategoryFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl border-2 border-slate-100 dark:border-slate-800 text-[10px] sm:text-xs font-bold text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-950 focus:bg-white dark:focus:bg-slate-900 focus:border-slate-950 dark:focus:border-white focus:outline-none transition"
                >
                  <option value="all">All Categories</option>
                  {CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.id} className="dark:bg-slate-900">{cat.label}</option>
                  ))}
                </select>

                <select
                  value={selectedSplitFilter}
                  onChange={(e) => setSelectedSplitFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl border-2 border-slate-100 dark:border-slate-800 text-[10px] sm:text-xs font-bold text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-950 focus:bg-white dark:focus:bg-slate-900 focus:border-slate-950 dark:focus:border-white focus:outline-none transition"
                >
                  <option value="all">All Splits</option>
                  <option value="shared" className="dark:bg-slate-900 font-bold">Split Costs</option>
                  <option value="individual" className="dark:bg-slate-905 font-bold">Personal Only</option>
                </select>
              </div>
            </div>

            {/* Search text field input */}
            <div className="relative">
              <Search className="w-5 h-5 text-slate-400 dark:text-slate-600 absolute left-4 top-3 ml-0.5" />
              <input
                type="text"
                placeholder="Search expenses (e.g., Scooter rentals, Dinner)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-12 pr-4 py-2.5 rounded-2xl border-2 border-slate-150 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-905 dark:text-white dark:placeholder-slate-500 focus:bg-white dark:focus:bg-slate-900 focus:border-slate-950 dark:focus:border-white focus:outline-none text-xs sm:text-sm font-semibold transition animate-in fade-in"
              />
            </div>
          </div>

          {/* The Expense List scroll stream */}
          <div className="space-y-3.5 max-h-[500px] overflow-y-auto pr-1">
            {filteredExpenses.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[2rem] py-16 px-6 text-center shadow-md dark:shadow-none">
                <div className="w-16 h-16 bg-slate-100 dark:bg-slate-850 rounded-full flex items-center justify-center mb-3 mx-auto text-slate-400 dark:text-slate-600">
                  <Search className="w-6 h-6 stroke-[2.5]" />
                </div>
                <p className="text-slate-800 dark:text-slate-200 text-sm sm:text-base font-black">No expenses found</p>
                <p className="text-slate-450 dark:text-slate-500 text-xs mt-1 max-w-sm mx-auto font-medium">
                  Try modifying your filter or log a new trip expense.
                </p>
              </div>
            ) : (
              filteredExpenses.map((exp) => {
                const payerMember = trip.members.find((m) => m.id === exp.payerId);
                const isShared = exp.type === 'DIVISIBLE_ALL';
                const isChip = exp.isChip;
                const isPotExpense = exp.payerId === 'pot_money';

                return (
                  <div
                    key={exp.id}
                    onClick={() => setSelectedDetailExpense(exp)}
                    className="bg-white dark:bg-slate-900 border-2 border-slate-100 dark:border-slate-800/60 border-b-4 border-b-slate-200 dark:border-b-slate-850 p-5 rounded-[1.75rem] flex items-center justify-between gap-4 hover:border-slate-350 dark:hover:border-slate-700 hover:scale-[1.01] transition-all duration-150 group shadow-sm hover:shadow-md dark:shadow-none cursor-pointer"
                  >
                    <div className="flex items-center gap-4 truncate">
                      {/* Dynamic Icon Badge */}
                      {isChip ? (
                        <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center flex-shrink-0 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-250/50 dark:border-emerald-900/30 text-emerald-500 dark:text-emerald-400">
                          <Coins className="w-6 h-6 stroke-[2.25]" />
                        </div>
                      ) : isPotExpense ? (
                        <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center flex-shrink-0 bg-amber-50/60 dark:bg-amber-950/20 border border-amber-205/50 dark:border-amber-900/30 text-amber-500 dark:text-amber-400">
                          {renderCategoryIcon(exp.category, "w-6 h-6 stroke-[2.25] text-amber-500 dark:text-amber-400")}
                        </div>
                      ) : (
                        <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center flex-shrink-0 text-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700 text-slate-900 dark:text-slate-100">
                          {renderCategoryIcon(exp.category, "w-6 h-6 stroke-[2.25]")}
                        </div>
                      )}

                      <div className="truncate">
                        <div className="text-sm sm:text-base font-bold text-slate-850 dark:text-slate-100 tracking-tight leading-snug truncate">
                          {exp.title}
                        </div>
                        <div className="flex items-center gap-1.5 text-[10px] sm:text-xs text-slate-400 dark:text-slate-500 font-sans mt-0.5">
                          {isChip ? (
                            <span className="font-semibold text-slate-500 dark:text-slate-400">
                              By <strong className="text-black dark:text-white font-black">{payerMember?.name || "Everyone"}</strong> • Contributed to Pot
                            </span>
                          ) : isPotExpense ? (
                            <span className="font-semibold text-amber-600 dark:text-amber-400">
                              Withdrawn from <strong className="font-black">Group Pot Money</strong>
                            </span>
                          ) : (
                            <span className="font-semibold text-slate-500 dark:text-slate-400">
                              Paid by <strong className="text-black dark:text-white font-black">{payerMember?.name || 'Deleted Friend'}</strong>
                            </span>
                          )}
                          <span>•</span>
                          <span className="font-semibold">{exp.date}</span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right flex items-center gap-2 sm:gap-4 flex-shrink-0">
                      <div className="flex flex-col items-end">
                        {isChip ? (
                          <span className="font-mono text-base sm:text-xl font-bold text-emerald-620 dark:text-emerald-400 tracking-tight">
                            + {trip.currency}{exp.amount.toFixed(2)}
                          </span>
                        ) : isPotExpense ? (
                          <span className="font-mono text-base sm:text-xl font-bold text-amber-620 dark:text-amber-500 tracking-tight">
                            - {trip.currency}{exp.amount.toFixed(2)}
                          </span>
                        ) : (
                          <span className="font-mono text-base sm:text-xl font-bold text-slate-900 dark:text-white tracking-tight">
                            - {trip.currency}{exp.amount.toFixed(2)}
                          </span>
                        )}

                        {isChip ? (
                          <span className="text-[8px] sm:text-[9px] font-black uppercase tracking-widest bg-emerald-100 dark:bg-emerald-950 text-emerald-650 dark:text-emerald-400 border border-emerald-250/30 px-2 sm:px-2.5 py-0.5 rounded-full mt-1">
                            Deposit
                          </span>
                        ) : isPotExpense ? (
                          <span className="text-[8px] sm:text-[9px] font-black uppercase tracking-widest bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400 border border-amber-250/40 px-2 sm:px-2.5 py-0.5 rounded-full mt-1 flex items-center gap-1">
                            Pot Expense
                          </span>
                        ) : isShared ? (
                          <span className="text-[8px] sm:text-[9px] font-black uppercase tracking-widest bg-black dark:bg-white text-white dark:text-black border border-black dark:border-white px-2 sm:px-2.5 py-0.5 rounded-full mt-1">
                            Shared
                          </span>
                        ) : (
                          <span className="text-[8px] sm:text-[9px] font-black uppercase tracking-widest bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-350 border border-transparent px-2 sm:px-2.5 py-0.5 rounded-full mt-1">
                            Personal
                          </span>
                        )}
                      </div>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleStartEdit(exp);
                        }}
                        type="button"
                        title="Edit Transaction"
                        className="p-2 text-slate-350 hover:text-amber-500 hover:bg-slate-100 dark:hover:bg-slate-805 rounded-xl transition duration-150 cursor-pointer"
                      >
                        <Pencil className="w-4 h-4 stroke-[2.5]" />
                      </button>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteExpense(exp.id);
                        }}
                        type="button"
                        title="Remove Expense"
                        className="p-2 text-slate-350 hover:text-red-550 hover:bg-slate-100 dark:hover:bg-slate-805 rounded-xl transition duration-150 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4 stroke-[2.5]" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      ) : (
        /* INTERACTIVE CALENDAR TRACKER AND SETTLEMENT CONTROLLER */
        <div className="space-y-6 animate-in fade-in duration-200">
          
          {/* Monthly navigation controller */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[2.25rem] p-6 shadow-xl shadow-slate-100/50 dark:shadow-none space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800/80">
              <button
                type="button"
                onClick={() => {
                  if (calendarMonth === 0) {
                    setCalendarMonth(11);
                    setCalendarYear(y => y - 1);
                  } else {
                    setCalendarMonth(m => m - 1);
                  }
                }}
                className="p-2 text-slate-400 hover:text-slate-750 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition cursor-pointer"
                title="Previous Month"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              
              <div className="text-center">
                <span className="text-sm font-black tracking-widest uppercase text-amber-500 dark:text-amber-500 block">
                  {calendarYear}
                </span>
                <h3 className="font-sans font-black text-slate-905 dark:text-white text-lg -mt-1">
                  {MONTH_NAMES[calendarMonth]}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (calendarMonth === 11) {
                    setCalendarMonth(0);
                    setCalendarYear(y => y + 1);
                  } else {
                    setCalendarMonth(m => m + 1);
                  }
                }}
                className="p-2 text-slate-400 hover:text-slate-750 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition cursor-pointer"
                title="Next Month"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            {/* Custom Grid View */}
            <div>
              {/* Weekday Labels */}
              <div className="grid grid-cols-7 gap-1 text-center mb-2">
                {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((dayLabel, idx) => (
                  <span key={idx} className="text-[10px] font-black uppercase text-slate-405 dark:text-slate-500 tracking-wider">
                    {dayLabel}
                  </span>
                ))}
              </div>

              {/* Day cells */}
              <div className="grid grid-cols-7 gap-1.5 font-mono text-sm">
                {(() => {
                  const daysInMonth = new Date(calendarYear, calendarMonth + 1, 0).getDate();
                  const startDayOfWeek = new Date(calendarYear, calendarMonth, 1).getDay();
                  const cells: React.ReactNode[] = [];

                  // Prefix padding cells
                  for (let i = 0; i < startDayOfWeek; i++) {
                    cells.push(<div key={`empty-${i}`} className="aspect-square" />);
                  }

                  // Days loop
                  for (let d = 1; d <= daysInMonth; d++) {
                    const rowDateStr = getPaddedDateString(calendarYear, calendarMonth, d);
                    const dayExpensesList = trip.expenses.filter((exp) => exp.date === rowDateStr);
                    const dayExpensesSum = dayExpensesList.reduce((sum, exp) => sum + exp.amount, 0);
                    const isSelected = selectedDay === d;
                    
                    // Check if there are un-settled elements on this day
                    const hasDues = dayExpensesList.some(e => e.type === 'DIVISIBLE_ALL');

                    cells.push(
                      <button
                        key={`day-${d}`}
                        type="button"
                        onClick={() => setSelectedDay(d)}
                        className={`aspect-square rounded-2xl relative flex flex-col items-center justify-center p-1 transition cursor-pointer ${
                          isSelected
                            ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950 font-extrabold shadow-md shadow-slate-900/30'
                            : dayExpensesSum > 0
                            ? 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-800 dark:text-emerald-300 font-bold border border-emerald-100 dark:border-emerald-900/40 hover:bg-emerald-100'
                            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-850'
                        }`}
                      >
                        <span className="text-xs">{d}</span>
                        
                        {/* Day sum badge indicator */}
                        {dayExpensesSum > 0 && (
                          <span className={`text-[8px] tracking-tighter mt-0.5 truncate max-w-full block padding-x-0.5 ${
                            isSelected ? 'text-white/80 dark:text-slate-700' : 'text-slate-500 dark:text-slate-400 font-medium'
                          }`}>
                            {trip.currency}{dayExpensesSum.toFixed(0)}
                          </span>
                        )}

                        {/* Unsettled orange alert notification dot */}
                        {hasDues && !isSelected && (
                          <span className="absolute top-1 right-1 w-1.5 h-1.5 bg-amber-550 dark:bg-amber-500 rounded-full animate-ping" />
                        )}
                        {hasDues && !isSelected && (
                          <span className="absolute top-1 right-1 w-1.5 h-1.5 bg-amber-550 dark:bg-amber-500 rounded-full" />
                        )}
                      </button>
                    );
                  }

                  return cells;
                })()}
              </div>
            </div>
          </div>

          {/* Selections / Daily Detail Panel */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[2.25rem] p-6 shadow-xl shadow-slate-150/40 dark:shadow-none space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800/80">
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-slate-900 dark:text-slate-400" />
                <div>
                  <h4 className="font-sans font-black text-slate-900 dark:text-slate-55 text-sm uppercase tracking-wide">
                    Leaflet of {MONTH_NAMES[calendarMonth]} {selectedDay}
                  </h4>
                  <p className="text-[10px] text-slate-400 font-medium font-mono">
                    {getPaddedDateString(calendarYear, calendarMonth, selectedDay)}
                  </p>
                </div>
              </div>

              {(() => {
                const queryDate = getPaddedDateString(calendarYear, calendarMonth, selectedDay);
                const queryExpenses = trip.expenses.filter((exp) => exp.date === queryDate);
                const querySum = queryExpenses.reduce((sum, exp) => sum + exp.amount, 0);
                return querySum > 0 ? (
                  <span className="bg-slate-950 dark:bg-slate-800 text-white font-mono font-extrabold text-[10px] px-3 py-1 rounded-full">
                    Day Total: {trip.currency}{querySum.toFixed(2)}
                  </span>
                ) : null;
              })()}
            </div>

            {/* List of day expenses */}
            <div className="space-y-3">
              {(() => {
                const queryDate = getPaddedDateString(calendarYear, calendarMonth, selectedDay);
                const queryExpenses = trip.expenses.filter((exp) => exp.date === queryDate);

                if (queryExpenses.length === 0) {
                  return (
                    <div className="text-center py-8 text-slate-400 dark:text-slate-500">
                      <Inbox className="w-8 h-8 text-slate-300 dark:text-slate-700 mx-auto mb-2" />
                      <p className="text-xs font-semibold mt-1">No expenses logged for this day.</p>
                    </div>
                  );
                }

                return queryExpenses.map((exp) => {
                  const payer = trip.members.find((m) => m.id === exp.payerId);
                  const isShared = exp.type === 'DIVISIBLE_ALL';

                  return (
                    <div
                      key={exp.id}
                      onClick={() => setSelectedDetailExpense(exp)}
                      className="flex items-center justify-between p-3.5 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-150 dark:border-slate-850 gap-4 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-900 hover:scale-[1.01] transition-all duration-150"
                    >
                      <div className="flex items-center gap-2.5 truncate">
                        <span className="p-2 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-205 rounded-xl block border border-slate-100 dark:border-slate-800 flex-shrink-0">
                          {renderCategoryIcon(exp.category, "w-5 h-5")}
                        </span>
                        <div className="truncate">
                          <p className="font-bold text-slate-850 dark:text-slate-100 text-xs sm:text-sm truncate">
                            {exp.title}
                          </p>
                          <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">
                            Paid by <strong className="text-black dark:text-white font-bold">{payer?.name || 'Friend'}</strong>
                          </p>
                        </div>
                      </div>

                      <div className="text-right flex items-center gap-3">
                        <div>
                          <p className="font-mono font-bold text-xs sm:text-sm text-slate-900 dark:text-white">
                            {trip.currency}{exp.amount.toFixed(2)}
                          </p>
                          <span className={`text-[8px] font-extrabold uppercase tracking-widest px-1.5 py-0.5 rounded-full block text-center mt-0.5 ${
                            isShared 
                              ? 'bg-black text-white dark:bg-white dark:text-black border border-transparent' 
                              : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400 border border-transparent'
                          }`}>
                            {isShared ? 'Shared' : 'Personal'}
                          </span>
                        </div>

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleStartEdit(exp);
                          }}
                          type="button"
                          className="p-1.5 text-slate-400 hover:text-amber-500 transition cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-900 rounded-lg"
                          title="Edit cost"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteExpense(exp.id);
                          }}
                          type="button"
                          className="p-1.5 text-slate-400 hover:text-red-555 transition cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-900 rounded-lg"
                          title="Remove cost"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                });
              })()}
            </div>
          </div>

          {/* SETTLEMENT CHECKPOINT FOR TRIPS (Are we settled?) */}
          <div className="bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800 rounded-[2.25rem] p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200/60 dark:border-slate-850">
              <div>
                <h4 className="font-sans font-black text-slate-905 dark:text-white text-sm sm:text-base uppercase tracking-wider flex items-center gap-1.5">
                  <ArrowRightLeft className="w-4 h-4 text-emerald-555" /> Debt Settlement Status
                </h4>
                <p className="text-[10px] text-slate-400 font-medium">
                  Dynamic balance check for outstanding shared trip expenses
                </p>
              </div>

              {(() => {
                const balancesObj = calculateBalances(trip.members, trip.expenses);
                const list = calculateSettlements(trip.members, balancesObj);
                return list.length === 0 ? (
                  <span className="bg-emerald-500 text-white font-bold text-[9px] uppercase tracking-widest px-3 py-1 rounded-full text-center">
                    Trip Settled
                  </span>
                ) : (
                  <span className="bg-amber-600 text-white font-bold text-[9px] uppercase tracking-widest px-3 py-1 rounded-full text-center">
                    Unsettled Dues
                  </span>
                );
              })()}
            </div>

            {(() => {
              const balancesObj = calculateBalances(trip.members, trip.expenses);
              const list = calculateSettlements(trip.members, balancesObj);

              if (list.length === 0) {
                return (
                  <div className="bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-850 p-6 rounded-2xl flex items-center gap-4 shadow-sm">
                    <div className="p-3 bg-emerald-100 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 rounded-full">
                      <CheckCircle className="w-7 h-7 stroke-[2.5]" />
                    </div>
                    <div>
                      <p className="font-bold text-slate-850 dark:text-white text-sm">Everyone is settled!</p>
                      <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                        High five! No outstanding transaction balances exist in this workspace.
                      </p>
                    </div>
                  </div>
                );
              }

              return (
                <div className="space-y-3">
                  <p className="text-[10px] uppercase font-bold text-amber-600 dark:text-amber-500">
                    Bilateral transactions needed to clear all debts:
                  </p>
                  
                  <div className="grid grid-cols-1 gap-2.5">
                    {list.map((settlement, idx) => {
                      const debtor = trip.members.find((m) => m.id === settlement.fromMemberId);
                      const creditor = trip.members.find((m) => m.id === settlement.toMemberId);

                      if (!debtor || !creditor) return null;

                      return (
                        <div
                          key={idx}
                          className="bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-850 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs"
                        >
                          <div className="flex items-center gap-2 text-xs sm:text-sm">
                            <span className="font-extrabold text-slate-900 dark:text-slate-200">{debtor.name}</span>
                            <span className="text-slate-400 font-medium">owes</span>
                            <span className="font-extrabold text-slate-900 dark:text-slate-100">{creditor.name}</span>
                            <span className="font-mono font-bold text-rose-500 dark:text-rose-450 text-xs bg-rose-50 dark:bg-rose-950/20 py-0.5 px-2 rounded-lg">
                              {trip.currency}{settlement.amount.toFixed(2)}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              if (onRecordSettleUp) {
                                onRecordSettleUp(settlement.fromMemberId, settlement.toMemberId, settlement.amount);
                              }
                            }}
                            className="bg-slate-900 hover:bg-slate-950 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-950 font-sans text-[11px] font-bold uppercase tracking-wider py-1.5 px-3 rounded-xl transition cursor-pointer self-start sm:self-center"
                          >
                            Quick Settle
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* Selected Expense Detail Modal */}
      {selectedDetailExpense && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-slate-205 dark:border-slate-800 rounded-[2.25rem] w-full max-w-lg p-6 sm:p-8 shadow-2xl relative animate-in zoom-in-95 duration-200">
            
            {/* Close Button */}
            <button
              onClick={() => setSelectedDetailExpense(null)}
              type="button"
              className="absolute top-5 right-5 p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Modal Info */}
            <div className="space-y-6">
              <div className="flex items-center gap-3">
                <span className="p-3 rounded-2xl flex-shrink-0 text-2xl bg-slate-100 dark:bg-slate-805 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200">
                  {renderCategoryIcon(selectedDetailExpense.category, "w-6 h-6 stroke-[2.25]")}
                </span>
                <div className="truncate pr-8">
                  <h3 className="font-sans font-black text-slate-900 dark:text-white text-lg sm:text-xl uppercase tracking-tight truncate">
                    {selectedDetailExpense.title}
                  </h3>
                  <p className="text-xs text-slate-450 dark:text-slate-500 font-bold mt-0.5">
                    {selectedDetailExpense.date} • {selectedDetailExpense.type === 'DIVISIBLE_ALL' ? 'Shared Expense' : 'Personal Expense'}
                  </p>
                </div>
              </div>

              <div className="bg-slate-50 dark:bg-slate-950 p-6 rounded-[1.75rem] border border-slate-150 dark:border-slate-900 text-center">
                <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400 block">Total Cost</span>
                <span className="font-mono text-3xl sm:text-4xl font-black text-slate-900 dark:text-white mt-1 block">
                  {trip.currency}{selectedDetailExpense.amount.toFixed(2)}
                </span>
              </div>

              <div className="space-y-4">
                <h4 className="text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
                  Split Debt Breakdown
                </h4>

                <div className="space-y-2.5 max-h-[220px] overflow-y-auto pr-1">
                  {trip.members.map((m) => {
                    // Determine paid value
                    let paidVal = 0;
                    if (selectedDetailExpense.payersSplit) {
                      paidVal = selectedDetailExpense.payersSplit[m.id] || 0;
                    } else if (selectedDetailExpense.payerId === m.id) {
                      paidVal = selectedDetailExpense.amount;
                    }

                    // Determine owed value
                    let owedVal = 0;
                    if (selectedDetailExpense.type === 'SINGLE_PAYER') {
                      const isPart = selectedDetailExpense.participants ? selectedDetailExpense.participants.includes(m.id) : (selectedDetailExpense.payerId === m.id);
                      if (isPart) {
                        owedVal = selectedDetailExpense.amount;
                      }
                    } else {
                      if (selectedDetailExpense.sharesSplit) {
                        owedVal = selectedDetailExpense.sharesSplit[m.id] || 0;
                      } else {
                        const parts = selectedDetailExpense.participants && selectedDetailExpense.participants.length > 0 
                          ? selectedDetailExpense.participants 
                          : trip.members.map(mem => mem.id);
                        if (parts.includes(m.id)) {
                          owedVal = selectedDetailExpense.amount / parts.length;
                        }
                      }
                    }

                    // Net balance for this friend under this item
                    const net = paidVal - owedVal;

                    return (
                      <div key={m.id} className="flex items-center justify-between gap-3 bg-slate-50/50 dark:bg-slate-950 px-4 py-3 rounded-2xl border border-slate-100 dark:border-slate-850/80">
                        <div className="flex items-center gap-2.5 truncate">
                          <div className={`w-8 h-8 rounded-xl font-bold text-xs uppercase flex items-center justify-center text-slate-700 dark:text-slate-300 ${m.avatarColor || 'bg-slate-205'}`}>
                            {m.name.slice(0, 2)}
                          </div>
                          <div className="truncate">
                            <span className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 block truncate">
                              {m.name}
                            </span>
                            <span className="text-[9px] text-slate-450 dark:text-slate-500 block">
                              Paid: {trip.currency}{paidVal.toFixed(2)} • Owed: {trip.currency}{owedVal.toFixed(2)}
                            </span>
                          </div>
                        </div>

                        <div className="text-right">
                          {net > 0.01 ? (
                            <span className="text-xs sm:text-sm font-bold text-emerald-600 dark:text-emerald-400">
                              +{trip.currency}{net.toFixed(2)}
                            </span>
                          ) : net < -0.01 ? (
                            <span className="text-xs sm:text-sm font-bold text-rose-600 dark:text-rose-450">
                              -{trip.currency}{Math.abs(net).toFixed(2)}
                            </span>
                          ) : (
                            <span className="text-xs sm:text-sm font-medium text-slate-400">
                              Settled
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="pt-3 flex gap-3">
                <button
                  onClick={() => handleStartEdit(selectedDetailExpense)}
                  type="button"
                  className="flex-1 bg-amber-500 hover:bg-amber-600 text-white font-extrabold py-3.5 rounded-2xl transition text-xs sm:text-sm duration-155 cursor-pointer uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-amber-500/10 dark:shadow-none"
                >
                  <Pencil className="w-4 h-4 stroke-[2.5]" />
                  <span>Edit Transaction</span>
                </button>
                <button
                  onClick={() => setSelectedDetailExpense(null)}
                  type="button"
                  className="bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-755 text-slate-700 dark:text-slate-300 font-extrabold px-6 rounded-2xl transition text-xs sm:text-sm duration-155 cursor-pointer uppercase tracking-wide"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
