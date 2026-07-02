import React, { useState, useEffect } from 'react';
import { Trip, Expense, Member, CategoryID } from './types';
import { INITIAL_TRIPS } from './utils/initialData';
import { calculateBalances, getRandomAvatarColor } from './utils/calculations';
import { TripsManager } from './components/TripsManager';
import { GroupTab } from './components/GroupTab';
import { ExpensesTab } from './components/ExpensesTab';
import { AnalyticsTab } from './components/AnalyticsTab';
import { EditTripInline } from './components/EditTripInline';
import { 
  Users, Wallet, PieChart, Coins, Navigation, ArrowRightLeft, 
  HelpCircle, Sparkles, Compass, Backpack, UserCheck, ChevronDown, Check, FolderSync
} from 'lucide-react';

const STORAGE_KEY = 'tripsplit_workspaces_v2';

export default function App() {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [activeTripId, setActiveTripId] = useState<string>('');
  const [activeSpectatorId, setActiveSpectatorId] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'group' | 'expenses' | 'analytics'>('expenses');
  const [isEditingTrip, setIsEditingTrip] = useState<boolean>(false);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    return localStorage.getItem('tripsplit_dark_mode') === 'true';
  });

  useEffect(() => {
    localStorage.setItem('tripsplit_dark_mode', String(darkMode));
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  // Load from local storage initially
  useEffect(() => {
    try {
      const cached = localStorage.getItem(STORAGE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setTrips(parsed);
          const activeCandidate = parsed.find((t) => !t.isArchived) || parsed[0];
          setActiveTripId(activeCandidate.id);
          setActiveSpectatorId('');
          return;
        }
      }
    } catch (e) {
      console.error('Failed to load tripsplit state from cache', e);
    }
    // Fallback seed
    setTrips(INITIAL_TRIPS);
    setActiveTripId(INITIAL_TRIPS[0].id);
    setActiveSpectatorId('');
  }, []);

  // Save to local storage on changes
  const saveState = (updatedTrips: Trip[]) => {
    setTrips(updatedTrips);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedTrips));
    } catch (e) {
      console.error('Failed to save to localStorage', e);
    }
  };

  const activeTrip = trips.find((t) => t.id === activeTripId && !t.isArchived) || trips.find((t) => !t.isArchived) || trips[0];

  // Synchronize trip selection when activeTrip switches (e.g. because of archiving/deletion)
  useEffect(() => {
    if (activeTrip && activeTrip.id !== activeTripId) {
      setActiveTripId(activeTrip.id);
      setActiveSpectatorId('');
    }
  }, [activeTrip, activeTripId]);

  const handleSwitchTrip = (id: string) => {
    setActiveTripId(id);
    setIsEditingTrip(false);
    setActiveSpectatorId('');
  };

  const handleCreateTrip = (newTrip: Trip) => {
    const nextTrips = [...trips, newTrip];
    saveState(nextTrips);
    setActiveTripId(newTrip.id);
    setIsEditingTrip(false);
    setActiveSpectatorId('');
    setActiveTab('expenses'); // Switch to home expense list automatically on new trip!
  };

  const handleUpdateTrip = (updatedTrip: Trip) => {
    const nextTrips = trips.map((t) => (t.id === updatedTrip.id ? updatedTrip : t));
    saveState(nextTrips);
    
    // Auto shift if current active trip got archived
    if (updatedTrip.id === activeTripId && updatedTrip.isArchived) {
      const remainingActive = nextTrips.filter((t) => !t.isArchived);
      if (remainingActive.length > 0) {
        handleSwitchTrip(remainingActive[0].id);
      } else if (nextTrips.length > 0) {
        handleSwitchTrip(nextTrips[0].id);
      }
    }
  };

  const handleDeleteTrip = (id: string) => {
    const nextTrips = trips.filter((t) => t.id !== id);
    if (nextTrips.length === 0) return;
    saveState(nextTrips);
    setIsEditingTrip(false);
    const fallbackId = nextTrips[0].id;
    setActiveTripId(fallbackId);
    setActiveSpectatorId('');
  };

  const handleAddExpense = (expenseData: Omit<Expense, 'id'>) => {
    if (!activeTrip) return;
    const newExpense: Expense = {
      ...expenseData,
      id: 'exp_' + Math.random().toString(36).substr(2, 9),
    };
    const updatedTrip = {
      ...activeTrip,
      expenses: [...activeTrip.expenses, newExpense],
    };
    handleUpdateTrip(updatedTrip);
  };

  const handleDeleteExpense = (expenseId: string) => {
    if (!activeTrip) return;
    const updatedTrip = {
      ...activeTrip,
      expenses: activeTrip.expenses.filter((e) => e.id !== expenseId),
    };
    handleUpdateTrip(updatedTrip);
  };

  const handleAddMember = (memberName: string) => {
    if (!activeTrip) return;
    const newMember: Member = {
      id: 'user_' + Math.random().toString(36).substr(2, 9),
      name: memberName,
      avatarColor: getRandomAvatarColor(activeTrip.members.length),
    };
    const updatedTrip = {
      ...activeTrip,
      members: [...activeTrip.members, newMember],
    };
    handleUpdateTrip(updatedTrip);
  };

  const handleDeleteMember = (memberId: string) => {
    if (!activeTrip) return;
    
    // 1. Remove the member
    const updatedMembers = activeTrip.members.filter((m) => m.id !== memberId);
    
    // 2. Clean up expense participant references and payer references.
    // If a member is deleted, we keep the expense but remove them from participants list.
    // Additionally, if they were the payee of an expense, we either remove the expense
    // or keep it but handle safety elegantly. Deleting their participant entry is safest.
    const updatedExpenses = activeTrip.expenses.map((exp) => ({
      ...exp,
      participants: exp.participants?.filter((id) => id !== memberId) || [],
    }));

    const updatedTrip = {
      ...activeTrip,
      members: updatedMembers,
      expenses: updatedExpenses,
    };
    
    handleUpdateTrip(updatedTrip);
    
    // Ensure active spectator remains a current member
    if (activeSpectatorId === memberId) {
      if (updatedMembers.length > 0) {
        setActiveSpectatorId(updatedMembers[0].id);
      } else {
        setActiveSpectatorId('');
      }
    }
  };

  const handleUpdateMemberName = (memberId: string, newName: string) => {
    if (!activeTrip) return;
    const updatedMembers = activeTrip.members.map((m) =>
      m.id === memberId ? { ...m, name: newName } : m
    );
    const updatedTrip = {
      ...activeTrip,
      members: updatedMembers,
    };
    handleUpdateTrip(updatedTrip);
  };

  // Perform transaction clearance using custom personal receipt log
  const handleRecordSettleUp = (fromId: string, toId: string, amount: number) => {
    if (!activeTrip) return;
    const debtor = activeTrip.members.find((m) => m.id === fromId);
    const creditor = activeTrip.members.find((m) => m.id === toId);

    if (!debtor || !creditor) return;

    // Build clearance receipt: Paid by debtor, shared ONLY by the creditor
    const newSettleExpense: Expense = {
      id: 'settle_' + Date.now(),
      title: `Settle: ${debtor.name} ➔ ${creditor.name}`,
      amount,
      payerId: fromId,
      date: new Date().toISOString().split('T')[0],
      type: 'DIVISIBLE_ALL',
      category: 'other',
      participants: [toId], // Settle changes debtor and creditor balances directly
    };

    const updatedTrip = {
      ...activeTrip,
      expenses: [...activeTrip.expenses, newSettleExpense],
    };
    handleUpdateTrip(updatedTrip);
  };

  // Spectator dropdown state in desktop sidebar
  const [isSidebarSpectatorOpen, setIsSidebarSpectatorOpen] = useState(false);

  // Calculations for desktop dashboard stats
  const activeTripMembers = activeTrip ? activeTrip.members : [];
  const activeTripExpenses = activeTrip ? activeTrip.expenses : [];
  
  const nonChipExpenses = activeTripExpenses.filter(e => !e.isChip);
  const chipExpenses = activeTripExpenses.filter(e => e.isChip);
  
  const totalSpent = nonChipExpenses.reduce((sum, e) => sum + e.amount, 0);
  const totalChipped = chipExpenses.reduce((sum, e) => sum + e.amount, 0);
  const paidFromPot = nonChipExpenses.filter(e => e.payerId === 'pot_money').reduce((sum, e) => sum + e.amount, 0);
  const potBalance = totalChipped - paidFromPot;
  
  // Viewer stats
  const balances = activeTrip ? calculateBalances(activeTripMembers, activeTripExpenses) : {};
  const spectatorBalance = activeSpectatorId ? (balances[activeSpectatorId] || 0) : 0;
  const spectatorUser = activeTripMembers.find(m => m.id === activeSpectatorId);

  if (trips.length === 0 || !activeTrip) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center p-6 text-center transition-colors duration-200">
        <p className="text-slate-800 dark:text-slate-100 font-extrabold text-lg font-sans">WeSplit</p>
        <p className="text-slate-450 dark:text-slate-500 text-xs mt-1">Please wait a moment...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 antialiased font-sans flex select-none transition-colors duration-200">
      
      {/* ========================================================================= */}
      {/* DESKTOP SIDEBAR NAVIGATION PANEL (Visible only on lg and above)           */}
      {/* ========================================================================= */}
      <div className="hidden lg:flex flex-col w-72 bg-white dark:bg-slate-900 border-r border-slate-150 dark:border-slate-800/80 fixed inset-y-0 left-0 z-20">
        {/* Brand Header */}
        <div className="p-6 border-b border-slate-150 dark:border-slate-800/60 flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 flex items-center justify-center font-bold text-lg shadow-sm">
            W
          </div>
          <div>
            <h1 className="font-sans font-black text-slate-950 dark:text-white text-base tracking-tight leading-none">
              WeSplit
            </h1>
            <span className="text-[10px] text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider">
              Workspace Portal
            </span>
          </div>
        </div>

        {/* Scrollable Sidebar Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-6 scrollbar-thin">
          
          {/* Workspace Switcher */}
          <div className="space-y-1.5">
            <span className="text-[10px] text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider px-2">
              Select Trip
            </span>
            <div className="w-full">
              <TripsManager
                trips={trips}
                activeTripId={activeTripId}
                onSwitchTrip={handleSwitchTrip}
                onCreateTrip={handleCreateTrip}
                onUpdateTrip={handleUpdateTrip}
                onDeleteTrip={handleDeleteTrip}
                onStartEditTrip={() => setIsEditingTrip(true)}
              />
            </div>
          </div>

          {/* Navigation Links */}
          <div className="space-y-1">
            <span className="text-[10px] text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider px-2">
              Menu
            </span>
            <button
              onClick={() => { setActiveTab('expenses'); setIsEditingTrip(false); }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition ${
                activeTab === 'expenses' && !isEditingTrip
                  ? 'bg-slate-100 dark:bg-slate-850 text-slate-900 dark:text-white'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-850'
              }`}
            >
              <ArrowRightLeft className="w-4 h-4 text-slate-500 dark:text-slate-400" />
              <span>Transactions</span>
              <span className="ml-auto bg-slate-200 dark:bg-slate-755 text-slate-600 dark:text-slate-400 font-mono text-[9px] px-1.5 py-0.5 rounded-md">
                {nonChipExpenses.length}
              </span>
            </button>

            <button
              onClick={() => { setActiveTab('group'); setIsEditingTrip(false); }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition ${
                activeTab === 'group' && !isEditingTrip
                  ? 'bg-slate-100 dark:bg-slate-850 text-slate-900 dark:text-white'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-850'
              }`}
            >
              <Users className="w-4 h-4 text-slate-500 dark:text-slate-400" />
              <span>Friends & Debts</span>
              <span className="ml-auto bg-slate-200 dark:bg-slate-755 text-slate-600 dark:text-slate-400 font-mono text-[9px] px-1.5 py-0.5 rounded-md">
                {activeTripMembers.length}
              </span>
            </button>

            <button
              onClick={() => { setActiveTab('analytics'); setIsEditingTrip(false); }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition ${
                activeTab === 'analytics' && !isEditingTrip
                  ? 'bg-slate-100 dark:bg-slate-850 text-slate-900 dark:text-white'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-850'
              }`}
            >
              <PieChart className="w-4 h-4 text-slate-500 dark:text-slate-400" />
              <span>Statistics</span>
            </button>
          </div>

          {/* Active Spectator Context Card */}
          <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-150 dark:border-slate-850 space-y-3">
            <div className="flex items-center gap-1.5">
              <UserCheck className="w-4 h-4 text-slate-600 dark:text-slate-400" />
              <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">
                Personal View context
              </span>
            </div>
            
            <div className="relative">
              <button
                onClick={() => setIsSidebarSpectatorOpen(!isSidebarSpectatorOpen)}
                className="w-full flex items-center justify-between gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px] font-bold text-slate-800 dark:text-slate-200 hover:bg-slate-100/50 dark:hover:bg-slate-850 cursor-pointer"
              >
                <span className="truncate">{spectatorUser ? spectatorUser.name : '🎬 Viewer Mode'}</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {isSidebarSpectatorOpen && (
                <>
                  <div className="fixed inset-0 z-35" onClick={() => setIsSidebarSpectatorOpen(false)} />
                  <div className="absolute left-0 right-0 mt-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-lg py-1.5 z-40 max-h-48 overflow-y-auto scrollbar-thin">
                    <button
                      onClick={() => {
                        setActiveSpectatorId('');
                        setIsSidebarSpectatorOpen(false);
                      }}
                      className={`w-full text-left px-3 py-1.5 text-[10.5px] font-bold uppercase tracking-wide transition-colors flex items-center justify-between cursor-pointer ${
                        activeSpectatorId === ''
                          ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white'
                          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-850'
                      }`}
                    >
                      <span>🎬 Viewer Mode</span>
                      {activeSpectatorId === '' && <Check className="w-3.5 h-3.5 text-slate-900 dark:text-white" />}
                    </button>
                    {activeTripMembers.map((m) => (
                      <button
                        key={m.id}
                        onClick={() => {
                          setActiveSpectatorId(m.id);
                          setIsSidebarSpectatorOpen(false);
                        }}
                        className={`w-full text-left px-3 py-1.5 text-[10.5px] font-bold uppercase tracking-wide transition-colors flex items-center justify-between cursor-pointer ${
                          activeSpectatorId === m.id
                            ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white'
                            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-850'
                        }`}
                      >
                        <span className="truncate">{m.name}</span>
                        {activeSpectatorId === m.id && <Check className="w-3.5 h-3.5 text-slate-900 dark:text-white" />}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {spectatorUser ? (
              <div className="text-[11px] pt-1">
                {spectatorBalance > 0 ? (
                  <span className="text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 rounded-lg block">
                    📈 You are owed: <span className="font-mono">{activeTrip.currency}{spectatorBalance.toFixed(2)}</span>
                  </span>
                ) : spectatorBalance < 0 ? (
                  <span className="text-rose-600 dark:text-rose-400 font-bold bg-rose-50 dark:bg-rose-950/40 px-2.5 py-1 rounded-lg block">
                    📉 You owe: <span className="font-mono">{activeTrip.currency}{Math.abs(spectatorBalance).toFixed(2)}</span>
                  </span>
                ) : (
                  <span className="text-slate-500 font-medium block text-center py-0.5">
                    ✅ You are completely settled!
                  </span>
                )}
              </div>
            ) : (
              <p className="text-[10px] text-slate-450 dark:text-slate-500 text-center font-medium leading-relaxed">
                Switch viewer context to display customized balances from your own perspective.
              </p>
            )}
          </div>

          {/* Trip Budget Progress */}
          {activeTrip.budget && (
            <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-150 dark:border-slate-850 space-y-2">
              <div className="flex justify-between items-center text-[10px] font-bold uppercase tracking-wider text-slate-500">
                <span>Trip Budget Limit</span>
                <span className="font-mono font-black">{Math.round((totalSpent / activeTrip.budget) * 100)}%</span>
              </div>
              <div className="w-full bg-slate-200 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                <div 
                  className={`h-full rounded-full transition-all duration-300 ${
                    totalSpent > activeTrip.budget ? 'bg-rose-500' : 'bg-emerald-500'
                  }`}
                  style={{ width: `${Math.min((totalSpent / activeTrip.budget) * 100, 100)}%` }}
                />
              </div>
              <div className="flex justify-between items-center text-[10px] font-semibold text-slate-450 dark:text-slate-500">
                <span>Spent: {activeTrip.currency}{totalSpent.toFixed(0)}</span>
                <span>Max: {activeTrip.currency}{activeTrip.budget}</span>
              </div>
            </div>
          )}

        </div>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-slate-150 dark:border-slate-800/60 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
              {darkMode ? "Dark Mode" : "Light Mode"}
            </span>
          </div>
          <button
            onClick={() => setDarkMode(!darkMode)}
            className="p-2 aspect-square flex items-center justify-center text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition cursor-pointer"
            title={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
          >
            {darkMode ? "☀️" : "🌙"}
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MAIN WEBSITE AREA (Adjusted padding on lg screens for the sidebar)        */}
      {/* ========================================================================= */}
      <div className="flex-1 lg:pl-72 flex flex-col min-h-screen">
        
        {/* Top Header navbar for mobile only (hidden on lg desktop) */}
        <header className="lg:hidden sticky top-0 z-30 bg-white/85 dark:bg-slate-900/85 backdrop-blur-md border-b border-slate-100 dark:border-slate-800 px-4 py-3 sm:px-6 transition-colors duration-200">
          <div className="max-w-2xl mx-auto flex items-center justify-between gap-4">
            
            {/* Logo Brand */}
            <div className="flex items-center gap-1.5 animate-fade-in">
              <span className="font-sans font-black text-slate-950 dark:text-white text-lg tracking-tight block">
                WeSplit
              </span>
            </div>

            <div className="flex items-center gap-3">
              {/* Theme Toggle Button */}
              <button
                onClick={() => setDarkMode(!darkMode)}
                className="p-2 aspect-square flex items-center justify-center text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition cursor-pointer"
                title={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
              >
                {darkMode ? (
                  <span className="text-base select-none">☀️</span>
                ) : (
                  <span className="text-base select-none">🌙</span>
                )}
              </button>

              {/* Upper Right Switcher */}
              <TripsManager
                trips={trips}
                activeTripId={activeTripId}
                onSwitchTrip={handleSwitchTrip}
                onCreateTrip={handleCreateTrip}
                onUpdateTrip={handleUpdateTrip}
                onDeleteTrip={handleDeleteTrip}
                onStartEditTrip={() => setIsEditingTrip(true)}
              />
            </div>

          </div>
        </header>

        {/* Spacious Dashboard Main Layout */}
        <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-28 lg:pb-12">
          
          {/* Welcome Dashboard Banner on Desktop (hidden on mobile) */}
          <div className="hidden lg:block mb-8 animate-in fade-in duration-300">
            <div className="bg-slate-900 dark:bg-slate-900/60 border border-slate-800 rounded-[2rem] p-6 relative overflow-hidden text-white shadow-xl">
              <div className="absolute right-0 top-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
              <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="bg-amber-500 text-slate-950 font-black text-[9px] uppercase tracking-widest px-2 py-0.5 rounded-full">
                      Interactive Portal
                    </span>
                    <span className="text-[10px] text-slate-300 font-bold uppercase tracking-wider">
                      WeSplit Cloud Workspace
                    </span>
                  </div>
                  <h2 className="text-3xl font-extrabold tracking-tight mt-1.5">
                    {activeTrip.name}
                  </h2>
                  <p className="text-xs text-slate-300 mt-1 font-medium leading-relaxed max-w-md">
                    Manage trip expenses, track dynamic "Pot Money" cash pools, and settle balance clearances effortlessly in a desktop-first dashboard.
                  </p>
                </div>
                
                {/* Real-time stats row */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  <div className="bg-white/10 backdrop-blur-sm border border-white/10 rounded-2xl p-4 min-w-[130px]">
                    <p className="text-[9px] text-slate-300 font-bold uppercase tracking-wider">Total Spent</p>
                    <p className="text-lg font-black font-mono mt-0.5 text-white">
                      {activeTrip.currency}{totalSpent.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                  </div>

                  <div className="bg-white/10 backdrop-blur-sm border border-white/10 rounded-2xl p-4 min-w-[130px]">
                    <p className="text-[9px] text-slate-300 font-bold uppercase tracking-wider">Pot Money Pool</p>
                    <p className="text-lg font-black font-mono mt-0.5 text-amber-300">
                      {activeTrip.currency}{potBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                  </div>

                  <div className="bg-white/10 backdrop-blur-sm border border-white/10 rounded-2xl p-4 col-span-2 sm:col-span-1 min-w-[130px]">
                    <p className="text-[9px] text-slate-300 font-bold uppercase tracking-wider">Viewer Context</p>
                    <p className="text-xs font-bold mt-1 text-slate-100 truncate">
                      {spectatorUser ? (
                        spectatorBalance > 0 ? (
                          <span className="text-emerald-300 font-mono">Owed: {activeTrip.currency}{spectatorBalance.toFixed(1)}</span>
                        ) : spectatorBalance < 0 ? (
                          <span className="text-rose-300 font-mono">Owes: {activeTrip.currency}{Math.abs(spectatorBalance).toFixed(1)}</span>
                        ) : (
                          <span className="text-slate-200">Settled up ✅</span>
                        )
                      ) : (
                        <span className="text-slate-300 text-[11px] font-semibold">🎬 Standard Observer</span>
                      )}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Core dynamic views */}
          {trips.filter((t) => !t.isArchived).length === 0 ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-850 rounded-[2.5rem] p-8 text-center shadow-md max-w-md mx-auto my-12 animate-in fade-in duration-200">
              <div className="w-16 h-16 bg-slate-50 dark:bg-slate-950 rounded-full flex items-center justify-center mx-auto mb-4 border border-slate-100 dark:border-slate-800/50">
                <span className="text-xl">💼</span>
              </div>
              <h2 className="font-sans font-bold text-slate-900 dark:text-white text-base tracking-tight uppercase">
                All Trips Archived
              </h2>
              <p className="text-xs text-slate-550 dark:text-slate-400 mt-2 font-medium leading-relaxed">
                Your active workspaces are archived. You can easily unarchive them or create a brand-new one using the <strong className="text-slate-800 dark:text-slate-200 font-bold">Trip Menu</strong> at the top of your screen.
              </p>
            </div>
          ) : isEditingTrip ? (
            <EditTripInline
              key={activeTrip.id}
              trip={activeTrip}
              tripsLength={trips.length}
              onUpdateTrip={handleUpdateTrip}
              onDeleteTrip={handleDeleteTrip}
              onClose={() => setIsEditingTrip(false)}
            />
          ) : (
            <>
              {activeTab === 'expenses' && (
                <ExpensesTab
                  key={activeTrip.id}
                  trip={activeTrip}
                  activeSpectatorId={activeSpectatorId}
                  onChangeSpectatorId={(id) => setActiveSpectatorId(id)}
                  onAddExpense={handleAddExpense}
                  onDeleteExpense={handleDeleteExpense}
                  onUpdateTrip={handleUpdateTrip}
                  onRecordSettleUp={handleRecordSettleUp}
                />
              )}

              {activeTab === 'group' && (
                <GroupTab
                  key={activeTrip.id}
                  trip={activeTrip}
                  onAddMember={handleAddMember}
                  onDeleteMember={handleDeleteMember}
                  onUpdateMemberName={handleUpdateMemberName}
                  onRecordSettleUp={handleRecordSettleUp}
                />
              )}

              {activeTab === 'analytics' && (
                <AnalyticsTab key={activeTrip.id} trip={activeTrip} />
              )}
            </>
          )}
        </main>
      </div>

      {/* FIXED BASE BOTTOM NAVIGATION TAB BAR (Mobile/Tablet Only) */}
      {trips.filter((t) => !t.isArchived).length > 0 && (
        <nav className="lg:hidden fixed bottom-0 inset-x-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800/80 shadow-xl py-3 px-4 z-40 transition-colors duration-200">
          <div className="max-w-md mx-auto grid grid-cols-3 gap-1">
            
            {/* Expenses Tab Button */}
            <button
              onClick={() => setActiveTab('expenses')}
              className={`flex flex-col items-center justify-center py-1.5 px-3 rounded-xl transition cursor-pointer ${
                activeTab === 'expenses'
                  ? 'text-slate-950 dark:text-white bg-slate-100 dark:bg-slate-800 font-bold'
                  : 'text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-350 hover:bg-slate-50 dark:hover:bg-slate-850'
              }`}
              id="tab-btn-expenses"
            >
              <ArrowRightLeft className="w-5 h-5 mb-1 animate-pulse" />
              <span className="text-[10px] uppercase font-bold tracking-wider">Transactions</span>
            </button>

            {/* Group Tab Button */}
            <button
              onClick={() => setActiveTab('group')}
              className={`flex flex-col items-center justify-center py-1.5 px-3 rounded-xl transition relative cursor-pointer ${
                activeTab === 'group'
                  ? 'text-slate-950 dark:text-white bg-slate-100 dark:bg-slate-800 font-bold'
                  : 'text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-350 hover:bg-slate-50 dark:hover:bg-slate-850'
              }`}
              id="tab-btn-group"
            >
              <Users className="w-5 h-5 mb-1" />
              <span className="text-[10px] uppercase font-bold tracking-wider">Friends</span>
              {activeTrip.members.length > 0 && (
                <span className="absolute top-2.5 right-6 bg-slate-900 dark:bg-slate-700 border border-white dark:border-slate-900 text-white text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center font-mono">
                  {activeTrip.members.length}
                </span>
              )}
            </button>

            {/* Analytics Tab Button */}
            <button
              onClick={() => setActiveTab('analytics')}
              className={`flex flex-col items-center justify-center py-1.5 px-3 rounded-xl transition cursor-pointer ${
                activeTab === 'analytics'
                  ? 'text-slate-950 dark:text-white bg-slate-100 dark:bg-slate-800 font-bold'
                  : 'text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-350 hover:bg-slate-50 dark:hover:bg-slate-850'
              }`}
              id="tab-btn-analytics"
            >
              <PieChart className="w-5 h-5 mb-1" />
              <span className="text-[10px] uppercase font-bold tracking-wider">Stats</span>
            </button>

          </div>
        </nav>
      )}

    </div>
  );
}

