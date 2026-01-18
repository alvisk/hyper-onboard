'use client';

import { Check, Loader2, X, ExternalLink, RefreshCw, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';

export type StepStatus = 'pending' | 'active' | 'complete' | 'failed';

export interface TransactionStep {
  id: string;
  name: string;
  status: StepStatus;
  txHash?: string;
  explorerUrl?: string;
}

interface TransactionProgressProps {
  steps: TransactionStep[];
  currentStep: number;
  isComplete: boolean;
  error?: string | null;
  onRetry?: () => void;
  isRetrying?: boolean;
}

// Map common error messages to user-friendly descriptions
function getErrorHint(error: string): string | null {
  const lowerError = error.toLowerCase();
  
  if (lowerError.includes('rejected') || lowerError.includes('denied')) {
    return 'You declined the transaction. Click retry to try again.';
  }
  if (lowerError.includes('insufficient funds') || lowerError.includes('insufficient balance')) {
    return 'You don\'t have enough funds to cover gas fees. Please add more to your wallet.';
  }
  if (lowerError.includes('slippage') || lowerError.includes('price movement')) {
    return 'Price moved too much during the transaction. Try again with a fresh quote.';
  }
  if (lowerError.includes('timeout') || lowerError.includes('timed out')) {
    return 'The transaction took too long. The network may be congested. Please try again.';
  }
  if (lowerError.includes('network') || lowerError.includes('connection')) {
    return 'Network connection issue. Please check your internet and try again.';
  }
  return null;
}

export function TransactionProgress({
  steps,
  isComplete,
  error,
  onRetry,
  isRetrying = false,
}: TransactionProgressProps) {
  const hasFailedStep = steps.some((s) => s.status === 'failed');
  const errorHint = error ? getErrorHint(error) : null;

  return (
    <div className="rounded-xl border border-zinc-700 bg-zinc-800/30 p-4 sm:p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-white">
          {isComplete ? '🎉 Bridge Complete!' : error || hasFailedStep ? 'Bridge Failed' : 'Bridging in Progress...'}
        </h3>
        {(error || hasFailedStep) && onRetry && (
          <button
            onClick={onRetry}
            disabled={isRetrying}
            className={cn(
              'flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-all',
              'bg-green-500/20 text-green-400 hover:bg-green-500/30 active:scale-95',
              'disabled:opacity-50 disabled:cursor-not-allowed'
            )}
          >
            <RefreshCw className={cn('h-4 w-4', isRetrying && 'animate-spin')} />
            {isRetrying ? 'Retrying...' : 'Retry'}
          </button>
        )}
      </div>

      <div className="space-y-3">
        {steps.map((step, index) => (
          <div key={step.id} className="flex items-start gap-3 sm:gap-4">
            {/* Status Icon */}
            <div
              className={cn(
                'flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full transition-colors',
                step.status === 'complete' && 'bg-green-500/20',
                step.status === 'active' && 'bg-blue-500/20',
                step.status === 'failed' && 'bg-red-500/20',
                step.status === 'pending' && 'bg-zinc-700'
              )}
            >
              {step.status === 'complete' && (
                <Check className="h-4 w-4 text-green-400" />
              )}
              {step.status === 'active' && (
                <Loader2 className="h-4 w-4 animate-spin text-blue-400" />
              )}
              {step.status === 'failed' && (
                <X className="h-4 w-4 text-red-400" />
              )}
              {step.status === 'pending' && (
                <span className="text-sm text-zinc-500">{index + 1}</span>
              )}
            </div>

            {/* Step Info */}
            <div className="flex-1 min-w-0">
              <p
                className={cn(
                  'font-medium truncate',
                  step.status === 'complete' && 'text-green-400',
                  step.status === 'active' && 'text-blue-400',
                  step.status === 'failed' && 'text-red-400',
                  step.status === 'pending' && 'text-zinc-500'
                )}
              >
                {step.name}
              </p>
              {step.txHash && (
                <a
                  href={step.explorerUrl || `https://explorer.hyperliquid.xyz/tx/${step.txHash}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-flex items-center gap-1 text-sm text-zinc-400 hover:text-zinc-300 transition-colors"
                >
                  View transaction
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Error Message with Hint */}
      {error && (
        <div className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 sm:p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-red-400 flex-shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-red-400">Error</p>
              <p className="mt-1 text-sm text-red-300/80 break-words">{error}</p>
              {errorHint && (
                <p className="mt-2 text-sm text-zinc-400">
                  💡 {errorHint}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Success Message */}
      {isComplete && (
        <div className="mt-4 rounded-lg border border-green-500/30 bg-green-500/10 p-3 sm:p-4">
          <p className="text-sm text-green-400">
            Your tokens have been successfully bridged to HyperEVM!
          </p>
        </div>
      )}
    </div>
  );
}
