import React, { useState } from 'react';
import { Trip } from '../types';
import { FileJson, Trash2, ArrowLeft, Save, HelpCircle, Coins, Archive } from 'lucide-react';

interface EditTripInlineProps {
  trip: Trip;
  tripsLength: number;
  onUpdateTrip: (updatedTrip: Trip) => void;
  onDeleteTrip: (id: string) => void;
  onClose: () => void;
}

export function EditTripInline({
  trip,
  tripsLength,
  onUpdateTrip,
  onDeleteTrip,
  onClose,
}: EditTripInlineProps) {
  const [name, setName] = useState(trip.name);
  const [budget, setBudget] = useState(trip.budget ? trip.budget.toString() : '');
  const [currency, setCurrency] = useState(trip.currency);
  const [statusMessage, setStatusMessage] = useState('');
  const [confirmingArchive, setConfirmingArchive] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setStatusMessage('⚠️ Trip name cannot be empty');
      return;
    }

    onUpdateTrip({
      ...trip,
      name: name.trim(),
      currency,
      budget: budget ? parseFloat(budget) : undefined,
    });
    setStatusMessage('✅ Changes saved successfully!');
    setTimeout(() => {
      setStatusMessage('');
      onClose();
    }, 1200);
  };

  const handleExport = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(trip, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `tripsplit_${name.toLowerCase().replace(/\s+/g, '_')}_backup.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleDelete = () => {
    if (tripsLength <= 1) {
      alert('Cannot delete the last remaining trip!');
      return;
    }
    setConfirmingDelete(true);
  };

  const handleArchive = () => {
    setConfirmingArchive(true);
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[2.5rem] p-6 sm:p-8 shadow-2xl text-slate-850 dark:text-slate-100 transition-all duration-250 animate-in slide-in-from-bottom-4">
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-5 mb-6">
        <button
          onClick={onClose}
          type="button"
          className="p-2 -ml-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition cursor-pointer"
          title="Back to Trip"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h2 className="font-sans font-black text-slate-900 dark:text-white text-lg sm:text-xl uppercase tracking-tight">
            ⚙️ Trip Settings
          </h2>
          <p className="text-xs text-slate-400 dark:text-slate-500 font-medium">
            Customize settings of your active workspace inline
          </p>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-5">
        {/* Name input */}
        <div>
          <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-450 dark:text-slate-500 mb-1.5 ml-1">
            Trip Name *
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-4 py-3 rounded-2xl border-2 border-slate-150 dark:border-slate-800 text-slate-950 dark:text-white bg-slate-50 dark:bg-slate-950 focus:bg-white dark:focus:bg-slate-900 focus:border-slate-900 dark:focus:border-white focus:outline-none text-xs sm:text-sm font-bold transition"
            placeholder="e.g. Vacation in Tokyo"
          />
        </div>

        {/* Currency & Budget row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-450 dark:text-slate-500 mb-1.5 ml-1">
              Base Currency Symbol
            </label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="w-full px-4 py-3 rounded-2xl border-2 border-slate-150 dark:border-slate-800 text-slate-950 dark:text-white bg-slate-50 dark:bg-slate-950 focus:bg-white dark:focus:bg-slate-900 focus:border-slate-900 dark:focus:border-white focus:outline-none text-xs sm:text-sm font-bold transition cursor-pointer"
            >
              <option value="$">$ USD / SGD / CAD ($)</option>
              <option value="₱">₱ PHP Peso (₱)</option>
              <option value="€">€ EUR Euro (€)</option>
              <option value="£">£ GBP Pound (£)</option>
              <option value="¥">¥ JPY Yen (¥)</option>
              <option value="₹">₹ INR Rupee (₹)</option>
              <option value="₩">₩ KRW Won (₩)</option>
            </select>
          </div>
          
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-450 dark:text-slate-500 mb-1.5 ml-1">
              Trip Budget ({currency})
            </label>
            <input
              type="number"
              min="0"
              placeholder="e.g., 2000 (Empty for unlimited)"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              className="w-full px-4 py-3 rounded-2xl border-2 border-slate-150 dark:border-slate-800 text-slate-950 dark:text-white bg-slate-50 dark:bg-slate-950 focus:bg-white dark:focus:bg-slate-900 focus:border-slate-900 dark:focus:border-white focus:outline-none text-xs sm:text-sm font-bold transition"
            />
          </div>
        </div>

        {/* Status / Feedback notification */}
        {statusMessage && (
          <div className="text-xs font-bold text-slate-800 dark:text-white bg-slate-100 dark:bg-slate-850 p-3 rounded-xl border border-slate-200 dark:border-slate-800 text-center animate-pulse">
            {statusMessage}
          </div>
        )}

        {/* Buttons section */}
        <div className="flex flex-col sm:flex-row gap-3 pt-3">
          <button
            type="submit"
            className="flex-1 bg-slate-900 hover:bg-black text-white dark:bg-white dark:text-slate-950 font-bold py-3.5 px-6 rounded-2xl shadow transition text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" /> Save Settings
          </button>
          <button
            type="button"
            onClick={onClose}
            className="bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-755 text-slate-600 dark:text-slate-350 font-extrabold px-6 py-3.5 rounded-2xl transition text-xs sm:text-sm cursor-pointer"
          >
            Cancel
          </button>
        </div>

        {/* Danger zone / Extras */}
        <div className="border-t border-slate-150 dark:border-slate-800/80 pt-6 mt-4 space-y-4">
          <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-400">
            Export & Data Actions
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              type="button"
              onClick={handleExport}
              className="bg-white dark:bg-slate-900 border-2 border-slate-150 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850/60 text-slate-700 dark:text-slate-350 font-bold p-3 rounded-xl transition text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <FileJson className="w-3.5 h-3.5 text-slate-500" /> Export Backup
            </button>
            <button
              type="button"
              onClick={handleArchive}
              className="bg-white dark:bg-slate-900 border-2 border-slate-150 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850/60 text-slate-700 dark:text-slate-350 font-bold p-3 rounded-xl transition text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Archive className="w-3.5 h-3.5 text-slate-500" /> Archive Trip
            </button>
            <button
              type="button"
              onClick={handleDelete}
              className="bg-red-50 dark:bg-red-950/20 border border-red-100 dark:border-red-900/40 hover:bg-red-100 dark:hover:bg-red-900/60 text-red-650 dark:text-red-400 font-bold p-3 rounded-xl transition text-xs flex items-center justify-center gap-1.5 cursor-pointer text-center"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete Trip
            </button>
          </div>
        </div>
      </form>
      {/* Custom Confirmation Overlays */}
      {confirmingArchive && (
        <div className="fixed inset-0 z-55 flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setConfirmingArchive(false)} />
          <div className="relative bg-white dark:bg-slate-900 border border-slate-205 dark:border-slate-800 rounded-3xl p-6 max-w-sm w-full shadow-2xl z-[100] animate-in zoom-in-95 duration-150 text-slate-850 dark:text-slate-100">
            <div className="flex items-start gap-3 mb-5">
              <div className="p-2.5 bg-amber-50 dark:bg-amber-950/20 text-amber-600 dark:text-amber-400 rounded-xl">
                <Archive className="w-5 h-5 stroke-[2.5]" />
              </div>
              <div>
                <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">Archive "{trip.name}"?</h4>
                <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-1 leading-normal font-medium">
                  You can archive this trip even if it has outstanding balances. You can retrieve it anytime from Archived Trips.
                </p>
              </div>
            </div>
            <div className="flex gap-2 justify-end pt-3 border-t border-slate-100 dark:border-slate-800/80">
              <button
                type="button"
                onClick={() => setConfirmingArchive(false)}
                className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-xl text-xs font-bold text-slate-650 dark:text-slate-300 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onUpdateTrip({
                    ...trip,
                    isArchived: true,
                  });
                  setConfirmingArchive(false);
                  onClose();
                }}
                className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold shadow transition cursor-pointer"
              >
                Yes, Archive Trip
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmingDelete && (
        <div className="fixed inset-0 z-55 flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setConfirmingDelete(false)} />
          <div className="relative bg-white dark:bg-slate-900 border border-slate-205 dark:border-slate-800 rounded-3xl p-6 max-w-sm w-full shadow-2xl z-[100] animate-in zoom-in-95 duration-150 text-slate-850 dark:text-slate-100">
            <div className="flex items-start gap-3 mb-5">
              <div className="p-2.5 bg-red-50 dark:bg-red-950/20 text-red-650 dark:text-red-400 rounded-xl">
                <Trash2 className="w-5 h-5 stroke-[2.5]" />
              </div>
              <div>
                <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">Delete "{trip.name}"?</h4>
                <p className="text-[11px] sm:text-xs text-slate-500 mt-1 leading-normal font-medium">
                  Are you sure? This action is permanent and cannot be undone. All friend balances, receipts, and histories will be deleted forever.
                </p>
              </div>
            </div>
            <div className="flex gap-2 justify-end pt-3 border-t border-slate-100 dark:border-slate-800/80">
              <button
                type="button"
                onClick={() => setConfirmingDelete(false)}
                className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-705 rounded-xl text-xs font-bold text-slate-655 dark:text-slate-350 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteTrip(trip.id);
                  setConfirmingDelete(false);
                  onClose();
                }}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold shadow transition cursor-pointer"
              >
                Yes, Delete Trip
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
