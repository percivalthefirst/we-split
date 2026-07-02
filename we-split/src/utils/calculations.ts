import { Member, Expense, Settlement } from '../types';

/**
 * Calculates individual balances for all members in a trip.
 * Positive balance: The member is owed money.
 * Negative balance: The member owes money.
 */
export function calculateBalances(
  members: Member[],
  expenses: Expense[]
): Record<string, number> {
  const balances: Record<string, number> = {};
  
  // Initialize everybody with 0
  members.forEach((m) => {
    balances[m.id] = 0;
  });

  expenses.forEach((expense) => {
    const { amount, payerId, type, participants, payersSplit, sharesSplit } = expense;
    
    // 1. Credit the payers for what they paid
    if (payersSplit && Object.keys(payersSplit).length > 0) {
      Object.entries(payersSplit).forEach(([pId, paidAmount]) => {
        if (balances[pId] === undefined) {
          balances[pId] = 0;
        }
        balances[pId] += paidAmount;
      });
    } else {
      if (balances[payerId] === undefined) {
        balances[payerId] = 0;
      }
      balances[payerId] += amount;
    }

    // 2. Debit the participants for what they owe
    if (type === 'DIVISIBLE_ALL') {
      if (sharesSplit && Object.keys(sharesSplit).length > 0) {
        Object.entries(sharesSplit).forEach(([pId, oweAmount]) => {
          if (balances[pId] === undefined) {
            balances[pId] = 0;
          }
          balances[pId] -= oweAmount;
        });
      } else {
        // Determine participants. If empty, default to everyone in the trip
        const billingParticipants = (participants && participants.length > 0)
          ? participants.filter(id => members.some(m => m.id === id))
          : members.map(m => m.id);

        if (billingParticipants.length > 0) {
          const share = amount / billingParticipants.length;
          billingParticipants.forEach((pId) => {
            if (balances[pId] === undefined) {
              balances[pId] = 0;
            }
            balances[pId] -= share;
          });
        }
      }
    } else if (type === 'SINGLE_PAYER') {
      // Personal expense. Debt only exists if paid by others on your behalf
      if (payersSplit && Object.keys(payersSplit).length > 0) {
        // Specific person (payerId) owes the whole amount, but others paid.
        // So those who paid (payersSplit) get credited, and payerId gets debited the whole amount
        if (balances[payerId] === undefined) {
          balances[payerId] = 0;
        }
        balances[payerId] -= amount;
      }
    }
  });

  // Clean rounding errors (e.g. -0.00 to 0.00)
  Object.keys(balances).forEach((id) => {
    if (Math.abs(balances[id]) < 0.01) {
      balances[id] = 0;
    }
  });

  return balances;
}

/**
 * Calculates total spent by categories
 */
export function calculateCategoryTotals(expenses: Expense[]): Record<string, number> {
  const totals: Record<string, number> = {
    food: 0,
    transport: 0,
    lodging: 0,
    activities: 0,
    shopping: 0,
    other: 0,
  };

  expenses.forEach((expense) => {
    if (totals[expense.category] !== undefined) {
      totals[expense.category] += expense.amount;
    } else {
      totals.other += expense.amount;
    }
  });

  return totals;
}

/**
 * Resolves balances greedily into a list of bilateral settlements.
 * Minimizes the total number of transactions required to settle the debts.
 */
export function calculateSettlements(
  members: Member[],
  balances: Record<string, number>
): Settlement[] {
  // Deep copy relevant balances
  const userBalances = members.map((m) => ({
    id: m.id,
    balance: balances[m.id] || 0,
  }));

  const settlements: Settlement[] = [];

  let runs = 0;
  // Guard loop to protect against infinite running in tricky floating edge cases
  while (runs < 100) {
    runs++;
    
    // Sort balances
    // Debtors (balance < -0.01) and Creditors (balance > 0.01)
    userBalances.sort((a, b) => a.balance - b.balance);

    const worstDebtor = userBalances[0];
    const bestCreditor = userBalances[userBalances.length - 1];

    if (!worstDebtor || !bestCreditor) break;
    
    // If the largest debts and largest credits are negligible, we're done
    if (worstDebtor.balance >= -0.01 && bestCreditor.balance <= 0.01) {
      break;
    }

    // Amount to settle is the minimum of debtor's remaining debt and creditor's remaining credit
    const debtAmount = Math.abs(worstDebtor.balance);
    const creditAmount = bestCreditor.balance;
    const settleAmount = Math.min(debtAmount, creditAmount);

    if (settleAmount < 0.01) {
      break;
    }

    settlements.push({
      fromMemberId: worstDebtor.id,
      toMemberId: bestCreditor.id,
      amount: Number(settleAmount.toFixed(2)),
    });

    // Update balances
    worstDebtor.balance += settleAmount;
    bestCreditor.balance -= settleAmount;
  }

  return settlements;
}

/**
 * Predefined Tailwind dynamic colors to assign to new members
 */
export const AVATAR_COLORS = [
  'bg-amber-100 text-amber-700 border-amber-200',
  'bg-slate-100 text-slate-700 border-slate-200',
  'bg-emerald-100 text-emerald-700 border-emerald-200',
  'bg-rose-100 text-rose-700 border-rose-200',
  'bg-sky-100 text-sky-700 border-sky-200',
  'bg-fuchsia-100 text-fuchsia-700 border-fuchsia-200',
  'bg-violet-100 text-violet-700 border-violet-200',
  'bg-teal-100 text-teal-700 border-teal-200',
];

export function getRandomAvatarColor(index: number): string {
  return AVATAR_COLORS[index % AVATAR_COLORS.length];
}
