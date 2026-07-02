export interface Member {
  id: string;
  name: string;
  avatarColor: string; // Tailwind bg-color (e.g., 'bg-indigo-100 text-indigo-700')
}

export interface Expense {
  id: string;
  title: string;
  amount: number;
  payerId: string;
  date: string;
  type: 'DIVISIBLE_ALL' | 'SINGLE_PAYER';
  category: CategoryID;
  participants: string[]; // Member IDs who share this expense (normally all, or a subset)
  payersSplit?: Record<string, number>; // memberId -> amount paid (for multi-payer support)
  sharesSplit?: Record<string, number>; // memberId -> amount owed (for custom splits)
  isChip?: boolean; // True if it's a Chip/deposit into the Pot Money pool
}

export type CategoryID = 'food' | 'transport' | 'lodging' | 'activities' | 'shopping' | 'other';

export interface CategoryInfo {
  id: CategoryID;
  label: string;
  iconName: string; // Lucide icon
  colorClass: string; // Tailwind brand color
}

export interface Trip {
  id: string;
  name: string;
  currency: string; // Symbol (e.g., "$", "₱", "€", "£")
  members: Member[];
  expenses: Expense[];
  budget?: number; // Optional trip budget to show progress bars
  isArchived?: boolean;
}

export interface Settlement {
  fromMemberId: string;
  toMemberId: string;
  amount: number;
}
