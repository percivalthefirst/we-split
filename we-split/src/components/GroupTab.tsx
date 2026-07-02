import React, { useState } from 'react';
import { Trip, Member } from '../types';
import { calculateBalances, calculateSettlements } from '../utils/calculations';
import { UserPlus, ArrowRightLeft, Sparkles, CheckCircle, Info, HeartHandshake, UserCheck, AlertCircle, Pencil, Trash2, Check, X, Utensils, Car, Hotel, Ticket, ShoppingBag, Layers, ChevronDown, ChevronUp, Coins } from 'lucide-react';

interface GroupTabProps {
  trip: Trip;
  onAddMember: (name: string) => void;
  onDeleteMember: (id: string) => void;
  onUpdateMemberName: (id: string, name: string) => void;
  onRecordSettleUp: (fromId: string, toId: string, amount: number) => void;
}

export function GroupTab({ 
  trip, 
  onAddMember, 
  onDeleteMember, 
  onUpdateMemberName, 
  onRecordSettleUp 
}: GroupTabProps) {
  const [newMemberName, setNewMemberName] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Editing states
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [editingError, setEditingError] = useState('');

  // Delete state
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Selected friend for balance ledger history drill-down
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);

  const balances = calculateBalances(trip.members, trip.expenses);
  const settlements = calculateSettlements(trip.members, balances);

  const handleAddNewMember = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newMemberName.trim();
    if (!cleanName) return;

    // Reject duplicate names
    if (trip.members.some((m) => m.name.toLowerCase() === cleanName.toLowerCase())) {
      setErrorMsg('This name is already taken.');
      return;
    }

    onAddMember(cleanName);
    setNewMemberName('');
    setIsAdding(false);
    setErrorMsg('');
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((part) => part[0])
      .join('')
      .substring(0, 2)
      .toUpperCase() || '?';
  };

  const handleStartEdit = (member: Member) => {
    setEditingId(member.id);
    setEditingName(member.name);
    setEditingError('');
    setConfirmDeleteId(null);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditingName('');
    setEditingError('');
  };

  const handleSaveEdit = (memberId: string) => {
    const cleanName = editingName.trim();
    if (!cleanName) {
      setEditingError('Name cannot be empty.');
      return;
    }

    if (
      trip.members.some(
        (m) => m.id !== memberId && m.name.toLowerCase() === cleanName.toLowerCase()
      )
    ) {
      setEditingError('Name has already been taken.');
      return;
    }

    onUpdateMemberName(memberId, cleanName);
    setEditingId(null);
    setEditingName('');
    setEditingError('');
  };

  const handleDeleteClick = (member: Member) => {
    setEditingId(null);
    setConfirmDeleteId(member.id);
  };

  const handleConfirmDelete = (memberId: string) => {
    onDeleteMember(memberId);
    setConfirmDeleteId(null);
  };

  return (
    <div className="space-y-6 text-slate-800 dark:text-slate-100">
      {/* Overview Block */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[2rem] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6 shadow-xl shadow-slate-100/40 dark:shadow-none transition-colors duration-200">
        <div>
          <h2 className="font-sans font-black text-slate-800 dark:text-white text-xl sm:text-2xl leading-none">Trip Friends</h2>
          <p className="text-slate-400 dark:text-slate-550 text-xs sm:text-sm mt-2">
            Add friends on this trip and record settle payouts easily.
          </p>
        </div>

        {/* Quick toggle/trigger to add a new member */}
        {!isAdding ? (
          <button
            onClick={() => setIsAdding(true)}
            className="flex-shrink-0 bg-slate-900 hover:bg-black text-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 font-bold text-xs py-3.5 px-6 rounded-2xl flex items-center justify-center gap-2 transition uppercase tracking-widest cursor-pointer animate-fade-in"
            id="btn-trigger-add-member"
          >
            <UserPlus className="w-4 h-4 stroke-[2.5]" /> Add Friend
          </button>
        ) : (
          <form onSubmit={handleAddNewMember} className="flex-shrink-0 flex items-center gap-2 max-w-sm w-full">
            <div className="relative flex-1">
              <input
                type="text"
                placeholder="Name (e.g. David)"
                value={newMemberName}
                onChange={(e) => {
                  setNewMemberName(e.target.value);
                  setErrorMsg('');
                }}
                className="w-full px-4 py-2.5 rounded-xl border-2 border-slate-200/80 dark:border-slate-800 text-xs bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-900 focus:border-slate-950 dark:focus:border-white focus:outline-none font-bold placeholder-slate-400 dark:placeholder-slate-600"
                autoFocus
              />
              {errorMsg && (
                <span className="absolute left-1 -bottom-5 text-[10px] text-rose-500 dark:text-rose-400 font-bold">
                  {errorMsg}
                </span>
              )}
            </div>
            <button
              type="submit"
              className="bg-emerald-500 hover:bg-emerald-600 text-white font-black text-xs px-4 py-3 rounded-xl transition shadow-md shadow-emerald-500/20 dark:shadow-none cursor-pointer"
            >
              Add
            </button>
            <button
              type="button"
              onClick={() => {
                setIsAdding(false);
                setErrorMsg('');
              }}
              className="bg-slate-100 dark:bg-slate-800 hover:bg-slate-250 dark:hover:bg-slate-755 text-slate-500 dark:text-slate-400 font-extrabold text-xs px-3.5 py-3 rounded-xl transition cursor-pointer"
            >
              Cancel
            </button>
          </form>
        )}
      </div>

      {/* Main Grid: Profiles List & Settlement Ledger */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Members Balance Sheet Section */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[2rem] p-6 shadow-xl shadow-slate-100/40 dark:shadow-none transition-colors duration-200">
          <div className="flex items-center gap-3 mb-5 border-b border-slate-100 dark:border-slate-800 pb-4">
            <div className="p-2.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-2xl shadow-inner">
              <UserCheck className="w-5 h-5 text-slate-500" />
            </div>
            <h3 className="font-sans font-bold text-slate-800 dark:text-white text-sm uppercase tracking-wider">
              Who owes what
            </h3>
          </div>

          <div className="space-y-3.5">
            {trip.members.map((member) => {
              const balance = balances[member.id] || 0;
              const isOwed = balance > 0;
              const owesMoney = balance < 0;

              // 1. Rendering EDIT MODE
              if (editingId === member.id) {
                return (
                  <div
                    key={member.id}
                    className="p-4 rounded-2xl border-2 border-slate-900 dark:border-white bg-white dark:bg-slate-900 shadow-lg space-y-3 transition-all duration-150 animate-in fade-in zoom-in-95"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-11 h-11 rounded-2xl font-sans font-black text-xs flex items-center justify-center border-2 border-white dark:border-slate-800 shadow-md uppercase flex-shrink-0 ${member.avatarColor}`}
                      >
                        {getInitials(editingName || '?')}
                      </div>
                      <div className="flex-1">
                        <input
                          type="text"
                          value={editingName}
                          onChange={(e) => {
                            setEditingName(e.target.value);
                            setEditingError('');
                          }}
                          className="w-full px-3.5 py-2 rounded-xl border-2 border-slate-200 dark:border-slate-800 text-xs bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-900 focus:border-slate-900 dark:focus:border-white focus:outline-none font-bold"
                          placeholder="Member Name"
                          autoFocus
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleSaveEdit(member.id);
                            if (e.key === 'Escape') handleCancelEdit();
                          }}
                        />
                      </div>
                    </div>
                    {editingError && (
                      <p className="text-[10px] text-rose-500 dark:text-rose-400 font-extrabold ml-14">
                        {editingError}
                      </p>
                    )}
                    <div className="flex justify-end gap-2 pt-1 border-t border-slate-100 dark:border-slate-850">
                      <button
                        type="button"
                        onClick={handleCancelEdit}
                        className="px-3 py-1.5 rounded-xl text-xs font-black text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveEdit(member.id)}
                        className="px-4 py-1.5 bg-slate-900 hover:bg-black dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 rounded-xl text-xs font-black shadow transition cursor-pointer"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                );
              }

              // 2. Rendering DELETE CONFIRMATION MODE
              if (confirmDeleteId === member.id) {
                return (
                  <div
                    key={member.id}
                    className="p-4 rounded-2xl border-2 border-red-500 bg-rose-50/50 dark:bg-red-950/10 shadow-md space-y-3 transition-all duration-150 animate-in slide-in-from-right-4"
                  >
                    <div className="flex items-start gap-3">
                      <div className="p-2 bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded-xl mt-0.5">
                        <AlertCircle className="w-5 h-5 stroke-[2.5]" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-red-900 dark:text-red-200 leading-tight">Remove {member.name}?</h4>
                        {Math.abs(balance) > 0.01 ? (
                          <p className="text-[10px] text-red-650 dark:text-red-400 mt-1 leading-normal font-medium">
                            Warning: This friend has an active balance of <strong>{trip.currency}{balance.toFixed(2)}</strong>. Removing them will delete them and recalculate the split among everyone else immediately!
                          </p>
                        ) : (
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 text-slate-600 dark:text-slate-400 leading-normal font-medium">
                            This removes them from the member list. Past shared costs will be recalculating without this person.
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex justify-end gap-2 pt-1 border-t border-red-100/30 dark:border-red-900/20">
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-3 py-1.5 rounded-xl text-xs font-bold text-slate-500 dark:text-slate-400 hover:bg-red-100/20 dark:hover:bg-red-900/10 transition cursor-pointer"
                      >
                        Keep
                      </button>
                      <button
                        type="button"
                        onClick={() => handleConfirmDelete(member.id)}
                        className="px-4 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold shadow-md shadow-red-500/10 cursor-pointer"
                      >
                        Remove Anyway
                      </button>
                    </div>
                  </div>
                );
              }

              // 3. Rendering STANDARD VIEW
              const getMemberTransactionsForMember = () => {
                interface MemberTransaction {
                  id: string;
                  title: string;
                  date: string;
                  category: string;
                  paid: number;
                  owed: number;
                  net: number;
                  isSettleUp: boolean;
                  isChip?: boolean;
                }
                const txs: MemberTransaction[] = [];

                trip.expenses.forEach((expense) => {
                  const { id, title, amount, payerId, type, participants, payersSplit, sharesSplit, date, category, isChip } = expense;

                  // 1. Calculate how much this specific member paid for this expense
                  let paidAmount = 0;
                  if (payersSplit && Object.keys(payersSplit).length > 0) {
                    if (payersSplit[member.id] !== undefined) {
                      paidAmount = payersSplit[member.id];
                    }
                  } else {
                    if (payerId === member.id) {
                      paidAmount = amount;
                    }
                  }

                  // 2. Calculate how much this specific member owed for this expense
                  let owedAmount = 0;
                  if (type === 'DIVISIBLE_ALL') {
                    if (sharesSplit && Object.keys(sharesSplit).length > 0) {
                      if (sharesSplit[member.id] !== undefined) {
                        owedAmount = sharesSplit[member.id];
                      }
                    } else {
                      // default divisible among participants (or all trip members if participants is empty)
                      const billingParticipants = (participants && participants.length > 0)
                        ? participants.filter(pid => trip.members.some(m => m.id === pid))
                        : trip.members.map(m => m.id);

                      if (billingParticipants.includes(member.id)) {
                        owedAmount = amount / billingParticipants.length;
                      }
                    }
                  } else if (type === 'SINGLE_PAYER') {
                    // Personal expense
                    if (payersSplit && Object.keys(payersSplit).length > 0) {
                      // Specific person (payerId) owes the whole amount, while payersSplit paid it.
                      if (payerId === member.id) {
                        owedAmount = amount;
                      }
                    }
                  }

                  const net = paidAmount - owedAmount;

                  // We only list the transaction if this member is involved
                  if (paidAmount > 0 || owedAmount > 0 || Math.abs(net) > 0.001) {
                    const isSettleUp = id.startsWith('settle_') || title.toLowerCase().includes('settle:');
                    txs.push({
                      id,
                      title,
                      date,
                      category,
                      paid: Number(paidAmount.toFixed(2)),
                      owed: Number(owedAmount.toFixed(2)),
                      net: Number(net.toFixed(2)),
                      isSettleUp,
                      isChip,
                    });
                  }
                });

                // Sort by date descending
                return txs.sort((a, b) => b.date.localeCompare(a.date));
              };

              const renderCategoryIconLocal = (id: string, className = "w-4 h-4") => {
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

              const getCategoryColorClassLocal = (category: string) => {
                switch (category) {
                  case 'food':
                    return 'bg-amber-100 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400';
                  case 'transport':
                    return 'bg-blue-100 dark:bg-blue-950/50 text-blue-700 dark:text-blue-400';
                  case 'lodging':
                    return 'bg-indigo-100 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-400';
                  case 'activities':
                    return 'bg-pink-100 dark:bg-pink-950/50 text-pink-700 dark:text-pink-400';
                  case 'shopping':
                    return 'bg-purple-100 dark:bg-purple-950/50 text-purple-700 dark:text-purple-400';
                  default:
                    return 'bg-slate-100 dark:bg-slate-850 text-slate-700 dark:text-slate-400';
                }
              };

              const memberTransactions = getMemberTransactionsForMember();

              return (
                <div
                  key={member.id}
                  onClick={() => {
                    setSelectedMemberId(selectedMemberId === member.id ? null : member.id);
                  }}
                  className={`group flex flex-col p-4 rounded-3xl border-2 transition-all duration-150 relative cursor-pointer select-none ${
                    selectedMemberId === member.id
                      ? 'border-slate-900/80 dark:border-white/80 bg-slate-50 dark:bg-slate-850/80 shadow-md scale-[1.01]'
                      : 'border-slate-50 dark:border-slate-800/60 bg-slate-50/50 dark:bg-slate-900/30 hover:bg-white dark:hover:bg-slate-850 hover:border-slate-150 dark:hover:border-slate-750'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <div className="flex items-center gap-3 truncate mr-2">
                      <div
                        className={`w-11 h-11 rounded-2xl font-sans font-black text-xs flex items-center justify-center border-2 border-white dark:border-slate-850 shadow-md uppercase flex-shrink-0 ${member.avatarColor}`}
                      >
                        {getInitials(member.name)}
                      </div>
                      <div className="truncate">
                        <div className="text-sm sm:text-base font-bold text-slate-800 dark:text-slate-205 truncate leading-tight">{member.name}</div>
                        <div className="text-[10px] sm:text-[11px] font-medium text-slate-400 dark:text-slate-500 mt-0.5">
                          {isOwed ? 'is owed' : owesMoney ? 'owes' : 'settled'}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      {/* Interactive Action buttons visible directly on mobile, and hovered on desktop */}
                      <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition duration-150">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleStartEdit(member);
                          }}
                          title="Rename Friend"
                          className="p-1.5 text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        
                        {trip.members.length > 1 && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteClick(member);
                            }}
                            title="Remove Friend"
                            className="p-1.5 text-slate-400 hover:text-red-500 dark:hover:text-red-400 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded-lg transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      <span
                        className={`font-mono text-xs sm:text-sm font-bold px-3 py-1.5 rounded-full shadow-sm select-none ${
                          isOwed
                            ? 'bg-emerald-500 text-white shadow-emerald-500/10'
                            : owesMoney
                            ? 'bg-rose-400 text-white shadow-rose-500/10'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-750'
                        }`}
                      >
                        {isOwed && '+'}
                        {trip.currency}
                        {Math.abs(balance).toFixed(2)}
                      </span>

                      <div className="text-slate-400 dark:text-slate-550 shrink-0">
                        {selectedMemberId === member.id ? (
                          <ChevronUp className="w-4 h-4 ml-0.5" />
                        ) : (
                          <ChevronDown className="w-4 h-4 ml-0.5" />
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Expandable Transaction History */}
                  {selectedMemberId === member.id && (
                    <div 
                      onClick={(e) => e.stopPropagation()}
                      className="mt-4 pt-4 border-t border-slate-200/80 dark:border-slate-800 w-full animate-in fade-in duration-200"
                    >
                      <div className="flex items-center justify-between mb-3 px-1">
                        <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 dark:text-slate-500">
                          Transaction History
                        </span>
                        <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 bg-slate-100 dark:bg-slate-900 px-2.5 py-0.5 rounded-full">
                          {memberTransactions.length} transaction{memberTransactions.length !== 1 ? 's' : ''}
                        </span>
                      </div>

                      {memberTransactions.length === 0 ? (
                        <div className="text-center py-6 text-slate-400 dark:text-slate-550 text-xs font-semibold bg-white dark:bg-slate-950 rounded-2xl border border-dashed border-slate-150 dark:border-slate-900">
                          No transactions recorded for {member.name} yet
                        </div>
                      ) : (
                        <div className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
                          {memberTransactions.map((tx) => (
                            <div
                              key={tx.id}
                              style={{ contentVisibility: 'auto' }}
                              className="flex items-center justify-between p-2.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-150/70 dark:border-slate-850 hover:border-slate-250 dark:hover:border-slate-800 transition-all shadow-sm"
                            >
                              <div className="flex items-center gap-2.5 min-w-0 pr-2">
                                {/* Category Icon Badge */}
                                <span className={`p-2 rounded-lg flex-shrink-0 border border-transparent ${
                                  tx.isSettleUp
                                    ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border-emerald-100/30'
                                    : tx.isChip
                                    ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border-amber-100/30'
                                    : getCategoryColorClassLocal(tx.category)
                                }`}>
                                  {tx.isSettleUp ? (
                                    <HeartHandshake className="w-3.5 h-3.5 text-emerald-555" />
                                  ) : tx.isChip ? (
                                    <Coins className="w-3.5 h-3.5 text-amber-550 dark:text-amber-400" />
                                  ) : (
                                    renderCategoryIconLocal(tx.category, "w-3.5 h-3.5")
                                  )}
                                </span>

                                {/* Title & Info */}
                                <div className="min-w-0">
                                  <p className="font-bold text-slate-800 dark:text-slate-205 text-xs truncate leading-snug">
                                    {tx.title}
                                  </p>
                                  <div className="flex flex-wrap items-center gap-1.5 text-[9px] font-semibold text-slate-400 dark:text-slate-500 mt-1">
                                    <span className="font-mono">{tx.date}</span>
                                    <span>•</span>
                                    <span className="font-sans">
                                      Paid: <span className="text-slate-500 dark:text-slate-400 font-mono">+{trip.currency}{tx.paid.toFixed(2)}</span>
                                    </span>
                                    <span>•</span>
                                    <span className="font-sans">
                                      Share: <span className="text-slate-500 dark:text-slate-400 font-mono">-{trip.currency}{tx.owed.toFixed(2)}</span>
                                    </span>
                                  </div>
                                </div>
                              </div>

                              {/* Net Impact Sign badge */}
                              <span className={`font-mono text-xs font-black py-0.5 px-2 rounded-lg text-right select-none shrink-0 ${
                                tx.net > 0
                                  ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400'
                                  : tx.net < 0
                                  ? 'bg-rose-50 dark:bg-rose-905/20 text-rose-500 dark:text-rose-400'
                                  : 'bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                              }`}>
                                {tx.net > 0 ? '+' : tx.net < 0 ? '-' : ''}
                                {trip.currency}
                                {Math.abs(tx.net).toFixed(2)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Dynamic Settlements Ledger Section */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[2rem] p-6 shadow-xl shadow-slate-100/40 dark:shadow-none transition-colors duration-200">
          <div className="flex items-center gap-3 mb-5 border-b border-slate-100 dark:border-slate-800 pb-4">
            <div className="p-2.5 bg-amber-50 dark:bg-amber-950/40 text-amber-750 dark:text-amber-400 rounded-2xl shadow-inner">
              <ArrowRightLeft className="w-5 h-5 text-amber-550" />
            </div>
            <h3 className="font-sans font-bold text-slate-800 dark:text-white text-sm uppercase tracking-wider">
              How to settle up
            </h3>
          </div>

          {settlements.length === 0 ? (
            <div className="flex flex-col items-center justify-center text-center py-16 px-6 border-2 border-dashed border-slate-100 dark:border-slate-800 rounded-3xl bg-slate-50/50 dark:bg-slate-950/20">
              <CheckCircle className="w-10 h-10 text-emerald-500 mb-3" />
              <p className="text-slate-800 dark:text-slate-200 text-sm sm:text-base font-bold">No one owes anything!</p>
              <p className="text-slate-400 dark:text-slate-550 text-xs max-w-[260px] mt-1 mx-auto leading-relaxed font-semibold">
                This trip is perfectly split and settled.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="bg-amber-50 dark:bg-amber-955/20 rounded-2xl p-4 flex gap-3 border border-amber-200/30 dark:border-amber-900/20 text-xs text-amber-950 dark:text-amber-100 leading-relaxed font-sans shadow-inner">
                <Info className="w-4 h-4 text-amber-600 dark:text-amber-500 mt-0.5 flex-shrink-0" />
                <span className="font-semibold">
                  <strong>To Settle Up:</strong> Pay directly in the fewest steps using coordinating coordinates.
                </span>
              </div>

              {settlements.map((settlement, index) => {
                const debtor = trip.members.find((m) => m.id === settlement.fromMemberId);
                const creditor = trip.members.find((m) => m.id === settlement.toMemberId);

                if (!debtor || !creditor) return null;

                return (
                  <div
                    key={index}
                    className="p-4 rounded-2xl border-2 border-slate-50 dark:border-slate-800/80 bg-slate-50 dark:bg-slate-950/40 hover:bg-white dark:hover:bg-slate-850 hover:shadow-md dark:hover:shadow-none border-l-4 border-l-slate-900 dark:border-l-white transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedMemberId(debtor.id);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="font-bold text-slate-850 dark:text-slate-200 bg-white dark:bg-slate-900 shadow-sm border border-slate-200 dark:border-slate-750 py-1 px-2.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 hover:border-slate-350 transition cursor-pointer"
                        title={`Click to see ${debtor.name}'s transactions`}
                      >
                        {debtor.name}
                      </button>
                      <span className="font-medium">pays</span>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedMemberId(creditor.id);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="font-bold text-slate-850 dark:text-slate-200 bg-white dark:bg-slate-900 shadow-sm border border-slate-200 dark:border-slate-750 py-1 px-2.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 hover:border-slate-350 transition cursor-pointer"
                        title={`Click to see ${creditor.name}'s transactions`}
                      >
                        {creditor.name}
                      </button>
                      <span className="font-mono text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-105 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-750 py-1 px-2.5 rounded-lg select-all">
                        {trip.currency}
                        {settlement.amount.toFixed(2)}
                      </span>
                    </div>

                    <button
                      onClick={() =>
                        onRecordSettleUp(debtor.id, creditor.id, settlement.amount)
                      }
                      className="flex-shrink-0 bg-slate-900 hover:bg-black text-white dark:bg-white dark:text-slate-950 font-bold text-[10px] uppercase tracking-widest py-2 px-4 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      Settle Up
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
