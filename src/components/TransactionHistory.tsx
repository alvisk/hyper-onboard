'use client';

import { useState, useEffect } from 'react';
import { useAccount } from 'wagmi';
import {
  History,
  ExternalLink,
  Check,
  X,
  Clock,
  Loader2,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Trash2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  getTransactionHistoryForAddress,
  deleteTransaction,
  clearTransactionHistory,
  formatTimestamp,
  type TransactionRecord,
  type TransactionStatus,
} from '@/lib/transactionHistory';

interface TransactionHistoryProps {
  className?: string;
  maxItems?: number;
  onSelectTransaction?: (tx: TransactionRecord) => void;
}

const statusConfig: Record<
  TransactionStatus,
  { icon: React.ReactNode; label: string; color: string }
> = {
  pending: {
    icon: <Clock className="h-4 w-4" />,
    label: 'Pending',
    color: 'text-yellow-400',
  },
  bridging: {
    icon: <Loader2 className="h-4 w-4 animate-spin" />,
    label: 'Bridging',
    color: 'text-blue-400',
  },
  depositing: {
    icon: <Loader2 className="h-4 w-4 animate-spin" />,
    label: 'Depositing',
    color: 'text-purple-400',
  },
  complete: {
    icon: <Check className="h-4 w-4" />,
    label: 'Complete',
    color: 'text-green-400',
  },
  failed: {
    icon: <X className="h-4 w-4" />,
    label: 'Failed',
    color: 'text-red-400',
  },
};

export function TransactionHistory({
  className,
  maxItems = 10,
  onSelectTransaction,
}: TransactionHistoryProps) {
  const { address } = useAccount();
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [isExpanded, setIsExpanded] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  // Load transactions on mount and when address changes
  useEffect(() => {
    if (address) {
      const history = getTransactionHistoryForAddress(address);
      setTransactions(history.slice(0, maxItems));
    } else {
      setTransactions([]);
    }
  }, [address, maxItems]);

  // Refresh periodically for pending transactions
  useEffect(() => {
    const hasPending = transactions.some(
      (tx) => tx.status === 'pending' || tx.status === 'bridging' || tx.status === 'depositing'
    );

    if (!hasPending || !address) return;

    const interval = setInterval(() => {
      const history = getTransactionHistoryForAddress(address);
      setTransactions(history.slice(0, maxItems));
    }, 5000);

    return () => clearInterval(interval);
  }, [transactions, address, maxItems]);

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (deleteTransaction(id) && address) {
      const history = getTransactionHistoryForAddress(address);
      setTransactions(history.slice(0, maxItems));
    }
  };

  const handleClearAll = () => {
    clearTransactionHistory();
    setTransactions([]);
    setShowClearConfirm(false);
  };

  if (!address || transactions.length === 0) {
    return null;
  }

  return (
    <div className={cn('rounded-xl border border-zinc-800 bg-zinc-900/50', className)}>
      {/* Header */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex w-full items-center justify-between p-4 text-left"
      >
        <div className="flex items-center gap-2">
          <History className="h-5 w-5 text-zinc-400" />
          <span className="font-medium text-white">Recent Transactions</span>
          <span className="rounded-full bg-zinc-700 px-2 py-0.5 text-xs text-zinc-300">
            {transactions.length}
          </span>
        </div>
        {isExpanded ? (
          <ChevronUp className="h-5 w-5 text-zinc-400" />
        ) : (
          <ChevronDown className="h-5 w-5 text-zinc-400" />
        )}
      </button>

      {/* Transaction List */}
      {isExpanded && (
        <div className="border-t border-zinc-800">
          <div className="max-h-80 overflow-y-auto">
            {transactions.map((tx) => {
              const status = statusConfig[tx.status];

              return (
                <div
                  key={tx.id}
                  onClick={() => onSelectTransaction?.(tx)}
                  className={cn(
                    'flex items-center gap-3 border-b border-zinc-800/50 p-4 last:border-0',
                    'hover:bg-zinc-800/50 transition-colors',
                    onSelectTransaction && 'cursor-pointer'
                  )}
                >
                  {/* Status Icon */}
                  <div
                    className={cn(
                      'flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full',
                      tx.status === 'complete' && 'bg-green-500/20',
                      tx.status === 'failed' && 'bg-red-500/20',
                      (tx.status === 'bridging' || tx.status === 'depositing') && 'bg-blue-500/20',
                      tx.status === 'pending' && 'bg-yellow-500/20'
                    )}
                  >
                    <span className={status.color}>{status.icon}</span>
                  </div>

                  {/* Transaction Details */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 text-sm">
                      <span className="font-medium text-white truncate">
                        {tx.fromToken.amount} {tx.fromToken.symbol}
                      </span>
                      <ArrowRight className="h-3 w-3 text-zinc-500 flex-shrink-0" />
                      <span className="font-medium text-white truncate">
                        {tx.toToken.amount} {tx.toToken.symbol}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-zinc-400 mt-0.5">
                      <span>{tx.fromChainName}</span>
                      <ArrowRight className="h-2 w-2" />
                      <span>{tx.toChainName}</span>
                      <span>•</span>
                      <span>{formatTimestamp(tx.timestamp)}</span>
                    </div>
                    {tx.error && (
                      <p className="text-xs text-red-400 mt-1 truncate">{tx.error}</p>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2">
                    {tx.txHashes.bridge && (
                      <a
                        href={tx.explorerUrls.bridge}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="p-1.5 rounded-lg hover:bg-zinc-700 transition-colors"
                        title="View bridge transaction"
                      >
                        <ExternalLink className="h-4 w-4 text-zinc-400" />
                      </a>
                    )}
                    <button
                      onClick={(e) => handleDelete(tx.id, e)}
                      className="p-1.5 rounded-lg hover:bg-zinc-700 transition-colors"
                      title="Remove from history"
                    >
                      <Trash2 className="h-4 w-4 text-zinc-500 hover:text-red-400" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Clear All */}
          <div className="border-t border-zinc-800 p-3">
            {showClearConfirm ? (
              <div className="flex items-center justify-between">
                <span className="text-sm text-zinc-400">Clear all history?</span>
                <div className="flex gap-2">
                  <button
                    onClick={() => setShowClearConfirm(false)}
                    className="px-3 py-1 text-sm text-zinc-400 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleClearAll}
                    className="px-3 py-1 text-sm bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30"
                  >
                    Clear
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => setShowClearConfirm(true)}
                className="text-sm text-zinc-500 hover:text-zinc-300"
              >
                Clear history
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
