import { CategoryID, CategoryInfo } from '../types';

export const CATEGORIES: CategoryInfo[] = [
  {
    id: 'food',
    label: 'Food & Dining',
    iconName: 'Utensils',
    colorClass: 'bg-amber-500/10 text-amber-600 border border-amber-500/20',
  },
  {
    id: 'transport',
    label: 'Transportation',
    iconName: 'Car',
    colorClass: 'bg-slate-505/10 text-slate-600 border border-slate-505/20',
  },
  {
    id: 'lodging',
    label: 'Accommodation',
    iconName: 'Hotel',
    colorClass: 'bg-cyan-500/10 text-cyan-600 border border-cyan-500/20',
  },
  {
    id: 'activities',
    label: 'Activities',
    iconName: 'Ticket',
    colorClass: 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20',
  },
  {
    id: 'shopping',
    label: 'Shopping',
    iconName: 'ShoppingBag',
    colorClass: 'bg-rose-500/10 text-rose-600 border border-rose-500/20',
  },
  {
    id: 'other',
    label: 'Miscellaneous',
    iconName: 'Layers',
    colorClass: 'bg-slate-500/10 text-slate-600 border border-slate-500/20',
  },
];

export function getCategoryById(id: CategoryID): CategoryInfo {
  return CATEGORIES.find((cat) => cat.id === id) || CATEGORIES[5];
}
