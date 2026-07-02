import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Trip, Member } from '../types';
import { getRandomAvatarColor } from '../utils/calculations';
import { Briefcase, Plus, FolderSync, Trash2, Edit3, X, Sparkles, Check, Download, AlertCircle, Archive } from 'lucide-react';

interface TripsManagerProps {
  trips: Trip[];
  activeTripId: string;
  onSwitchTrip: (id: string) => void;
  onCreateTrip: (newTrip: Trip) => void;
  onUpdateTrip: (updatedTrip: Trip) => void;
  onDeleteTrip: (id: string) => void;
  onStartEditTrip?: () => void;
}

export function TripsManager({
  trips,
  activeTripId,
  onSwitchTrip,
  onCreateTrip,
  onUpdateTrip,
  onDeleteTrip,
  onStartEditTrip,
}: TripsManagerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [showArchivedOnly, setShowArchivedOnly] = useState(false);
  const [confirmArchiveId, setConfirmArchiveId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // New Trip form state
  const [newTripName, setNewTripName] = useState('');
  const [newTripCurrency, setNewTripCurrency] = useState('₱');
  const [newTripBudget, setNewTripBudget] = useState('2000');
  const [memberInputs, setMemberInputs] = useState<string[]>(['', '']); // Start with 2 empty fields
  const [formError, setFormError] = useState('');

  // Editing current trip state
  const [editTripName, setEditTripName] = useState('');
  const [editTripBudget, setEditTripBudget] = useState('');

  const currentTrip = trips.find((t) => t.id === activeTripId) || trips[0];

  const renderPortal = (content: React.ReactNode) => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return null;
    return createPortal(content, document.body);
  };

  const handleOpenCreate = () => {
    setNewTripName('');
    setNewTripCurrency('₱');
    setNewTripBudget('2500');
    setMemberInputs(['', '']);
    setFormError('');
    setIsCreating(true);
    setIsEditing(false);
  };

  const handleOpenEdit = () => {
    if (onStartEditTrip) {
      onStartEditTrip();
      setIsOpen(false);
    } else {
      if (!currentTrip) return;
      setEditTripName(currentTrip.name);
      setEditTripBudget(currentTrip.budget ? currentTrip.budget.toString() : '');
      setIsEditing(true);
      setIsCreating(false);
    }
  };

  const addMemberField = () => {
    setMemberInputs([...memberInputs, '']);
  };

  const removeMemberField = (index: number) => {
    if (memberInputs.length <= 1) return;
    const next = [...memberInputs];
    next.splice(index, 1);
    setMemberInputs(next);
  };

  const handleMemberInputChange = (index: number, val: string) => {
    const next = [...memberInputs];
    next[index] = val;
    setMemberInputs(next);
  };

  const handleSaveNewTrip = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTripName.trim()) {
      setFormError('Trip name is required');
      return;
    }

    const filteredMemberNames = memberInputs
      .map((name) => name.trim())
      .filter((name) => name !== '');

    if (filteredMemberNames.length < 1) {
      setFormError('Please add at least one member.');
      return;
    }

    // Build unique ID and members
    const tripId = 'trip_' + Date.now();
    const formattedMembers: Member[] = filteredMemberNames.map((name, i) => ({
      id: 'user_' + Math.random().toString(36).substr(2, 9),
      name,
      avatarColor: getRandomAvatarColor(i),
    }));

    const newTrip: Trip = {
      id: tripId,
      name: newTripName.trim(),
      currency: newTripCurrency,
      budget: newTripBudget ? parseFloat(newTripBudget) : undefined,
      members: formattedMembers,
      expenses: [],
    };

    onCreateTrip(newTrip);
    setIsCreating(false);
    setIsOpen(false);
  };

  const handleSaveEditTrip = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentTrip || !editTripName.trim()) return;

    onUpdateTrip({
      ...currentTrip,
      name: editTripName.trim(),
      budget: editTripBudget ? parseFloat(editTripBudget) : undefined,
    });
    setIsEditing(false);
  };

  const handleArchiveCurrentTrip = () => {
    if (!currentTrip) return;
    const confirmed = window.confirm(`Are you sure you want to archive "${currentTrip.name}"? You can unarchive it anytime.`);
    if (confirmed) {
      onUpdateTrip({
        ...currentTrip,
        isArchived: true,
      });
      setIsEditing(false);
      setIsOpen(false);
    }
  };

  const handleDeleteCurrentTrip = () => {
    if (!currentTrip || trips.length <= 1) {
      alert('Cannot delete the last remaining trip!');
      return;
    }
    const confirmed = window.confirm(`Are you sure you want to delete "${currentTrip.name}"? All expenses will be lost permanently.`);
    if (confirmed) {
      onDeleteTrip(currentTrip.id);
      setIsEditing(false);
      setIsOpen(false);
    }
  };

  const handleExportTrip = () => {
    if (!currentTrip) return;
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(currentTrip, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `tripsplit_${currentTrip.name.toLowerCase().replace(/\s+/g, '_')}_backup.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="relative">
      {/* Active Trip Header Badge Trigger */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        <button
          onClick={() => { setIsOpen(!isOpen); setShowArchivedOnly(false); }}
          className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 text-slate-100 hover:bg-slate-800 dark:bg-slate-950 dark:border-slate-850 dark:hover:bg-slate-900 transition px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-medium shadow-sm focus:outline-none cursor-pointer"
          id="btn-workspace-selector"
        >
          <Briefcase className="w-3.5 h-3.5 text-amber-500" />
          <span className="truncate max-w-[100px] sm:max-w-[155px] font-bold">{currentTrip?.name || 'Select Trip'}</span>
          <FolderSync className="w-3.5 h-3.5 text-slate-400 ml-0.5" />
        </button>

        {currentTrip && !currentTrip.isArchived && (
          <button
            onClick={() => {
              setIsOpen(true);
              setShowArchivedOnly(false);
              setConfirmArchiveId(currentTrip.id);
            }}
            title="Archive Active Trip"
            className="p-2 text-slate-500 hover:text-amber-600 dark:text-slate-400 dark:hover:text-amber-500 hover:bg-slate-100 dark:hover:bg-slate-850 rounded-full transition cursor-pointer"
            id="btn-archive-trip-header-direct"
          >
            <Archive className="w-4 h-4" />
          </button>
        )}

        <button
          onClick={handleOpenEdit}
          title="Edit Trip Settings"
          className="p-2 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-850 rounded-full transition cursor-pointer"
          id="btn-edit-trip-trigger"
        >
          <Edit3 className="w-4 h-4" />
        </button>
      </div>

      {/* Slide-out/Dropdown Trips List overlay */}
      {isOpen && renderPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setIsOpen(false)}
          />
          <div className="relative w-full max-w-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl z-50 p-6 animate-in zoom-in-95 duration-150 text-slate-850 dark:text-slate-100">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800 mb-4">
              <h3 className="font-sans font-bold text-slate-900 dark:text-slate-50 flex items-center gap-1.5 text-xs uppercase tracking-wider">
                <Briefcase className="w-3.5 h-3.5 text-slate-500" /> My Trips
              </h3>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-755 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            
            {showArchivedOnly ? (
              <div>
                <div className="flex items-center justify-between mb-3 border-b border-slate-100 dark:border-slate-800 pb-2">
                  <button
                    onClick={() => setShowArchivedOnly(false)}
                    className="flex items-center gap-0.5 text-[10px] uppercase font-bold text-slate-550 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition cursor-pointer"
                  >
                    ← Back to Active
                  </button>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Archived ({trips.filter(t => t.isArchived).length})
                  </span>
                </div>

                <div className="space-y-1.5 max-h-56 overflow-y-auto mb-4 pr-1">
                  {trips.filter(t => t.isArchived).length === 0 ? (
                    <div className="p-6 text-center text-slate-450 dark:text-slate-500">
                      <span className="text-2xl block mb-2">📁</span>
                      <p className="text-xs font-bold font-sans">No archived trips yet.</p>
                    </div>
                  ) : (
                    trips.filter(t => t.isArchived).map((tour) => {
                      if (confirmDeleteId === tour.id) {
                        return (
                          <div
                            key={tour.id}
                            className="w-full p-3 rounded-xl border-2 border-red-500 bg-rose-50/50 dark:bg-red-950/10 shadow-md space-y-2 text-xs transition-all duration-150 animate-in slide-in-from-right-4"
                          >
                            <div className="flex gap-2">
                              <Trash2 className="w-4 h-4 text-red-600 dark:text-red-400 mt-0.5 flex-shrink-0 animate-pulse" />
                              <div>
                                <div className="text-xs font-bold text-red-900 dark:text-red-200">Delete "{tour.name}"?</div>
                                <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 font-medium leading-normal">
                                  This action has no undo! Expenses, members & history will be deleted forever.
                                </div>
                              </div>
                            </div>
                            <div className="flex gap-2 justify-end pt-2 border-t border-red-105/30 dark:border-red-900/20">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setConfirmDeleteId(null);
                                }}
                                className="px-2 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-705 rounded text-[10px] font-bold text-slate-650 dark:text-slate-350 transition cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDeleteTrip(tour.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded text-[10px] font-bold transition cursor-pointer"
                              >
                                Yes, Delete
                              </button>
                            </div>
                          </div>
                        );
                      }

                      return (
                        <div
                          key={tour.id}
                          className="w-full text-left flex items-center justify-between p-2.5 rounded-xl bg-slate-50/50 dark:bg-slate-950/20 border border-slate-100 dark:border-slate-800/80"
                        >
                          <div className="truncate pr-2 opacity-70">
                            <div className="text-xs sm:text-sm font-semibold truncate text-slate-900 dark:text-slate-200">{tour.name}</div>
                            <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                              {tour.members.length} members • {tour.currency}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 flex-shrink-0">
                            {/* Unarchive Button */}
                            <button
                              onClick={() => {
                                onUpdateTrip({
                                  ...tour,
                                  isArchived: false
                                });
                                onSwitchTrip(tour.id);
                                setIsOpen(false);
                              }}
                              className="px-2.5 py-1.5 border border-slate-205 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-lg text-[10px] font-bold text-slate-650 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                            >
                              Unarchive
                            </button>
                            {/* Permanent Delete Button */}
                            <button
                              onClick={() => {
                                setConfirmDeleteId(tour.id);
                              }}
                              className="p-1.5 text-red-650 hover:text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg transition cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            ) : (
              <div>
                {/* Active List of trips */}
                <div className="text-[10px] font-bold uppercase text-slate-400 tracking-wider mb-2">Active Trips</div>
                <div className="space-y-2 max-h-52 overflow-y-auto mb-3 pr-1">
                  {trips.filter(t => !t.isArchived).length === 0 ? (
                    <div className="p-3 text-xs text-slate-550 text-center font-bold">No active trips.</div>
                  ) : (
                    trips.filter(t => !t.isArchived).map((tour) => {
                      const isActive = tour.id === activeTripId;
                      
                      if (confirmArchiveId === tour.id) {
                        return (
                          <div
                            key={tour.id}
                            className="w-full p-3 rounded-xl border-2 border-amber-500 bg-amber-55/70 dark:bg-amber-950/20 text-slate-850 dark:text-slate-100 flex flex-col gap-2.5 animate-in slide-in-from-right-4"
                          >
                            <div className="flex gap-2">
                              <Archive className="w-4 h-4 text-amber-600 dark:text-amber-400 mt-0.5 flex-shrink-0" />
                              <div>
                                <div className="text-xs font-bold text-amber-900 dark:text-amber-200">Archive "{tour.name}"?</div>
                                <div className="text-[10px] text-slate-555 dark:text-slate-400 mt-0.5 leading-normal">
                                  You can archive this trip even if it has outstanding balances. Retrieve it anytime from Archived Trips.
                                </div>
                              </div>
                            </div>
                            <div className="flex gap-2 justify-end border-t border-slate-150 dark:border-slate-800/80 pt-2">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setConfirmArchiveId(null);
                                }}
                                className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 rounded-lg text-[10px] font-bold text-slate-650 dark:text-slate-300 transition cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onUpdateTrip({
                                    ...tour,
                                    isArchived: true
                                  });
                                  setConfirmArchiveId(null);
                                }}
                                className="px-2.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-[10px] font-bold transition cursor-pointer"
                              >
                                Yes, Archive
                              </button>
                            </div>
                          </div>
                        );
                      }

                      return (
                        <div
                          key={tour.id}
                          className={`w-full flex items-center justify-between p-2 rounded-xl transition border ${
                            isActive
                              ? 'bg-slate-100/90 dark:bg-slate-800/90 border-slate-250 dark:border-slate-700 text-slate-900 dark:text-slate-105'
                              : 'border-slate-100 dark:border-slate-850/50 hover:bg-slate-50/60 dark:hover:bg-slate-850/40 text-slate-600 dark:text-slate-350'
                          }`}
                        >
                          <button
                            onClick={() => {
                              onSwitchTrip(tour.id);
                              setIsOpen(false);
                            }}
                            className="flex-1 text-left truncate pr-2 cursor-pointer"
                          >
                            <div className="text-xs sm:text-sm font-semibold truncate text-slate-900 dark:text-slate-200">{tour.name}</div>
                            <div className="text-[10px] text-slate-555 dark:text-slate-400 font-mono mt-0.5">
                              {tour.members.length} members • {tour.currency}
                              {tour.budget ? ` • Budget: ${tour.currency}${tour.budget}` : ''}
                            </div>
                          </button>
                          
                          <div className="flex items-center gap-1.5 flex-shrink-0">
                            {/* Archive Button next to Trip name in dialog */}
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setConfirmArchiveId(tour.id);
                              }}
                              title="Archive Trip"
                              className="p-1.5 border border-slate-205 dark:border-slate-750 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-850 text-slate-500 hover:text-amber-600 dark:text-slate-400 dark:hover:text-amber-500 rounded-lg transition cursor-pointer"
                            >
                              <Archive className="w-3.5 h-3.5" />
                            </button>
                            {isActive && (
                              <Check className="w-4 h-4 text-slate-900 dark:text-slate-100 flex-shrink-0" />
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Archived Trips toggle button below active trips list */}
                <button
                  onClick={() => setShowArchivedOnly(true)}
                  className="w-full mb-2 bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300 hover:bg-slate-105/90 dark:hover:bg-slate-900 border border-slate-200 dark:border-slate-800 font-bold text-xs py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer"
                  id="btn-show-archived-trips"
                >
                  📁 Archived Trips ({trips.filter(t => t.isArchived).length})
                </button>
              </div>
            )}

            <button
              onClick={handleOpenCreate}
              className="w-full bg-slate-950 dark:bg-white text-white dark:text-slate-950 hover:bg-slate-900 dark:hover:bg-slate-100 font-bold text-xs py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer"
              id="btn-create-trip-workspace"
            >
              <Plus className="w-4 h-4" /> Create New Trip
            </button>
          </div>
        </div>
      )}

      {/* CREATE NEW TRIP MODAL PANEL */}
      {isCreating && renderPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setIsCreating(false)}
          />
          <div className="relative bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl z-50 animate-in zoom-in-95 duration-150 text-slate-850 dark:text-slate-100">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800 mb-5">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-500 animate-pulse" />
                <h3 className="font-sans font-bold text-slate-900 dark:text-white text-lg">New Trip</h3>
              </div>
              <button
                onClick={() => setIsCreating(false)}
                className="p-1.5 text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveNewTrip} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                  Trip Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Summer in Boracay"
                  value={newTripName}
                  onChange={(e) => setNewTripName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-950 dark:text-white bg-slate-50 dark:bg-slate-950 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-950 dark:focus:ring-white text-xs sm:text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                    Currency Symbol
                  </label>
                  <select
                    value={newTripCurrency}
                    onChange={(e) => setNewTripCurrency(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-950 dark:text-white bg-slate-50 dark:bg-slate-950 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-950 dark:focus:ring-white text-xs sm:text-sm"
                  >
                    <option value="$" className="dark:bg-slate-900">$ USD / PHP ($)</option>
                    <option value="₱" className="dark:bg-slate-900">₱ Peso (₱)</option>
                    <option value="€" className="dark:bg-slate-900">€ Euro (€)</option>
                    <option value="£" className="dark:bg-slate-900">£ Pound (£)</option>
                    <option value="¥" className="dark:bg-slate-900">¥ Yen (¥)</option>
                    <option value="₹" className="dark:bg-slate-900">₹ Rupee (₹)</option>
                    <option value="₩" className="dark:bg-slate-900">₩ Won (₩)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                    Trip Budget (Optional)
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="e.g., 2000"
                    value={newTripBudget}
                    onChange={(e) => setNewTripBudget(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-950 dark:text-white bg-slate-50 dark:bg-slate-950 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-950 dark:focus:ring-white text-xs sm:text-sm"
                  />
                </div>
              </div>

              {/* Members input sections */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Trip Friends *
                  </label>
                  <button
                    type="button"
                    onClick={addMemberField}
                    className="text-xs text-slate-900 dark:text-white hover:underline font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" /> Add Friend
                  </button>
                </div>

                <div className="space-y-2 max-h-36 overflow-y-auto pr-1">
                  {memberInputs.map((memberName, idx) => (
                    <div key={idx} className="flex gap-2 items-center">
                      <div className="w-6 h-6 bg-slate-150 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-750 rounded-full flex items-center justify-center font-mono text-[10px]">
                        {idx + 1}
                      </div>
                      <input
                        type="text"
                        required
                        placeholder={`Friend ${idx + 1} name`}
                        value={memberName}
                        onChange={(e) => handleMemberInputChange(idx, e.target.value)}
                        className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white bg-white dark:bg-slate-950 text-xs sm:text-sm focus:outline-none focus:border-slate-950 dark:focus:border-white"
                      />
                      {memberInputs.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeMemberField(idx)}
                          className="p-1.5 text-slate-400 hover:text-red-650 rounded-lg cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {formError && (
                <div className="text-xs text-red-600 dark:text-red-400 flex items-center gap-1.5 bg-red-50 dark:bg-red-950/20 p-2.5 rounded-xl border border-red-100 dark:border-red-900/30">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <button
                type="submit"
                className="w-full bg-slate-900 hover:bg-black text-white dark:bg-white dark:text-slate-950 font-bold py-3 px-4 rounded-xl transition mt-2 text-xs sm:text-sm shadow cursor-pointer"
              >
                Create Trip
              </button>
            </form>
          </div>
        </div>
      )}

      {/* EDIT CURRENT TRIP MODAL */}
      {isEditing && currentTrip && renderPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setIsEditing(false)}
          />
          <div className="relative bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 max-w-sm w-full shadow-2xl z-50 animate-in zoom-in-95 duration-150 text-slate-850 dark:text-slate-100">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800 mb-5">
              <h3 className="font-sans font-bold text-slate-900 dark:text-white text-lg">Trip Settings</h3>
              <button
                onClick={() => setIsEditing(false)}
                className="p-1.5 text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditTrip} className="space-y-4 text-slate-850 dark:text-slate-150">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                  Trip Name
                </label>
                <input
                  type="text"
                  required
                  value={editTripName}
                  onChange={(e) => setEditTripName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-950 dark:text-white bg-slate-50 dark:bg-slate-950 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-950 dark:focus:ring-white text-xs sm:text-sm font-semibold"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                  Trip Budget ({currentTrip.currency})
                </label>
                <input
                  type="number"
                  min="0"
                  placeholder="No budget limit"
                  value={editTripBudget}
                  onChange={(e) => setEditTripBudget(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-950 dark:text-white bg-slate-50 dark:bg-slate-950 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-950 dark:focus:ring-white text-xs sm:text-sm font-semibold"
                />
              </div>

              <div className="pt-2 flex flex-col gap-2">
                <button
                  type="submit"
                  className="w-full bg-slate-900 hover:bg-black text-white dark:bg-white dark:text-slate-950 font-bold py-2.5 px-3 rounded-xl transition text-xs sm:text-sm shadow cursor-pointer"
                >
                  Save Settings
                </button>

                <button
                  type="button"
                  onClick={handleExportTrip}
                  className="w-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-300 font-bold py-2 px-3 rounded-xl transition text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> Export Trip Backup (JSON)
                </button>

                <div className="border-t border-slate-100 dark:border-slate-800 my-1 pt-3 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={handleArchiveCurrentTrip}
                    className="w-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-755 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-750 font-bold py-2.5 px-3 rounded-xl transition text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    📁 Archive Trip
                  </button>

                  <button
                    type="button"
                    onClick={handleDeleteCurrentTrip}
                    className="w-full bg-red-50 dark:bg-red-950/20 hover:bg-red-100 dark:hover:bg-red-900/30 text-red-650 dark:text-red-400 border border-red-100 dark:border-red-900/30 font-bold py-2.5 px-3 rounded-xl transition text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" /> Delete Trip Permanently
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
