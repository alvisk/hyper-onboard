/**
 * Transaction history management with localStorage persistence
 */

export type TransactionStatus = 'pending' | 'bridging' | 'depositing' | 'complete' | 'failed';

export interface TransactionRecord {
  id: string;
  timestamp: number;
  fromChainId: number;
  fromChainName: string;
  toChainId: number;
  toChainName: string;
  fromToken: {
    symbol: string;
    address: string;
    amount: string;
    decimals: number;
  };
  toToken: {
    symbol: string;
    address: string;
    amount: string;
    decimals: number;
  };
  status: TransactionStatus;
  txHashes: {
    bridge?: string;
    deposit?: string;
  };
  explorerUrls: {
    bridge?: string;
    deposit?: string;
  };
  error?: string;
  autoDepositToCore: boolean;
  userAddress: string;
}

const STORAGE_KEY = 'hyper-onboard-tx-history';
const MAX_HISTORY_ITEMS = 50;

/**
 * Get all transaction records from localStorage
 */
export function getTransactionHistory(): TransactionRecord[] {
  if (typeof window === 'undefined') return [];

  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return [];
    return JSON.parse(stored) as TransactionRecord[];
  } catch (error) {
    console.error('Error reading transaction history:', error);
    return [];
  }
}

/**
 * Get transaction history for a specific address
 */
export function getTransactionHistoryForAddress(address: string): TransactionRecord[] {
  const history = getTransactionHistory();
  return history.filter(
    (tx) => tx.userAddress.toLowerCase() === address.toLowerCase()
  );
}

/**
 * Save a new transaction record
 */
export function saveTransaction(tx: TransactionRecord): void {
  if (typeof window === 'undefined') return;

  try {
    const history = getTransactionHistory();

    // Check if transaction already exists
    const existingIndex = history.findIndex((t) => t.id === tx.id);

    if (existingIndex >= 0) {
      // Update existing
      history[existingIndex] = tx;
    } else {
      // Add new at the beginning
      history.unshift(tx);
    }

    // Keep only the last MAX_HISTORY_ITEMS
    const trimmed = history.slice(0, MAX_HISTORY_ITEMS);

    localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
  } catch (error) {
    console.error('Error saving transaction:', error);
  }
}

/**
 * Update an existing transaction
 */
export function updateTransaction(
  id: string,
  updates: Partial<TransactionRecord>
): TransactionRecord | null {
  if (typeof window === 'undefined') return null;

  try {
    const history = getTransactionHistory();
    const index = history.findIndex((t) => t.id === id);

    if (index < 0) return null;

    const updated = { ...history[index], ...updates };
    history[index] = updated;

    localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
    return updated;
  } catch (error) {
    console.error('Error updating transaction:', error);
    return null;
  }
}

/**
 * Delete a transaction from history
 */
export function deleteTransaction(id: string): boolean {
  if (typeof window === 'undefined') return false;

  try {
    const history = getTransactionHistory();
    const filtered = history.filter((t) => t.id !== id);

    if (filtered.length === history.length) return false;

    localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
    return true;
  } catch (error) {
    console.error('Error deleting transaction:', error);
    return false;
  }
}

/**
 * Clear all transaction history
 */
export function clearTransactionHistory(): void {
  if (typeof window === 'undefined') return;

  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.error('Error clearing transaction history:', error);
  }
}

/**
 * Generate a unique transaction ID
 */
export function generateTransactionId(): string {
  return `tx-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

/**
 * Get explorer URL for a chain
 */
export function getExplorerUrl(chainId: number, txHash: string): string {
  const explorers: Record<number, string> = {
    1: `https://etherscan.io/tx/${txHash}`,
    42161: `https://arbiscan.io/tx/${txHash}`,
    10: `https://optimistic.etherscan.io/tx/${txHash}`,
    137: `https://polygonscan.com/tx/${txHash}`,
    8453: `https://basescan.org/tx/${txHash}`,
    43114: `https://snowtrace.io/tx/${txHash}`,
    56: `https://bscscan.com/tx/${txHash}`,
    999: `https://explorer.hyperliquid.xyz/tx/${txHash}`,
  };

  return explorers[chainId] || `https://explorer.hyperliquid.xyz/tx/${txHash}`;
}

/**
 * Format timestamp for display
 */
export function formatTimestamp(timestamp: number): string {
  const date = new Date(timestamp);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
  });
}
