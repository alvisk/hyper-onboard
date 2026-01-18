'use client';

import { ArrowRight, Clock, Fuel, TrendingDown, AlertTriangle } from 'lucide-react';
import type { Route } from '@lifi/sdk';
import { formatTokenAmount, estimateBridgeTime } from '@/lib/lifi';
import { MIN_DEPOSIT_USDC } from '@/lib/constants';
import { cn } from '@/lib/utils';

interface QuoteDisplayProps {
  route: Route | null;
  isLoading?: boolean;
  error?: string | null;
}

export function QuoteDisplay({ route, isLoading, error }: QuoteDisplayProps) {
  if (isLoading) {
    return (
      <div className="rounded-xl border border-zinc-700 bg-zinc-800/30 p-4">
        <div className="flex items-center justify-center gap-3 py-4">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-green-500 border-t-transparent" />
          <span className="text-zinc-400">Finding best route...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 flex-shrink-0 text-red-400" />
          <div>
            <p className="font-medium text-red-400">Route Error</p>
            <p className="mt-1 text-sm text-red-300/80">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  if (!route) {
    return null;
  }

  const fromToken = route.fromToken;
  const toToken = route.toToken;
  const estimatedMinutes = estimateBridgeTime(route);
  const toAmountFormatted = formatTokenAmount(route.toAmount, toToken.decimals);
  const toAmountNumber = parseFloat(toAmountFormatted);
  
  // Check minimum deposit warning
  const isBelowMinimum = toToken.symbol === 'USDC' && toAmountNumber < MIN_DEPOSIT_USDC;

  // Calculate total fees
  const gasCostUsd = route.steps.reduce((acc, step) => {
    return acc + parseFloat(step.estimate.gasCosts?.[0]?.amountUSD || '0');
  }, 0);

  return (
    <div className="space-y-4">
      {/* Route Summary */}
      <div className="rounded-xl border border-zinc-700 bg-zinc-800/30 p-4">
        <h3 className="mb-3 text-sm font-medium text-zinc-400">Route Summary</h3>
        
        <div className="flex items-center justify-between">
          {/* From */}
          <div className="flex items-center gap-2">
            {fromToken.logoURI && (
              <img src={fromToken.logoURI} alt={fromToken.symbol} className="h-8 w-8 rounded-full" />
            )}
            <div>
              <p className="font-semibold text-white">
                {formatTokenAmount(route.fromAmount, fromToken.decimals)} {fromToken.symbol}
              </p>
              <p className="text-sm text-zinc-400">{route.fromChainId}</p>
            </div>
          </div>

          <ArrowRight className="h-5 w-5 text-green-500" />

          {/* To */}
          <div className="flex items-center gap-2">
            <div className="text-right">
              <p className="font-semibold text-white">
                {toAmountFormatted} {toToken.symbol}
              </p>
              <p className="text-sm text-zinc-400">HyperEVM</p>
            </div>
            {toToken.logoURI && (
              <img src={toToken.logoURI} alt={toToken.symbol} className="h-8 w-8 rounded-full" />
            )}
          </div>
        </div>
      </div>

      {/* Minimum Deposit Warning */}
      {isBelowMinimum && (
        <div className="rounded-xl border border-yellow-500/30 bg-yellow-500/10 p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 flex-shrink-0 text-yellow-400" />
            <div>
              <p className="font-medium text-yellow-400">Minimum Deposit Warning</p>
              <p className="mt-1 text-sm text-yellow-300/80">
                The received amount ({toAmountFormatted} USDC) is below the minimum deposit of {MIN_DEPOSIT_USDC} USDC.
                Amounts below this threshold will be <strong>lost forever</strong> when depositing to HyperCore.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Route Details - Horizontal scroll on mobile, grid on desktop */}
      <div className="flex gap-3 overflow-x-auto pb-2 sm:grid sm:grid-cols-3 sm:overflow-visible sm:pb-0 -mx-1 px-1">
        <div className="flex-shrink-0 w-[120px] sm:w-auto rounded-xl border border-zinc-700 bg-zinc-800/30 p-3">
          <div className="flex items-center gap-2 text-zinc-400">
            <Clock className="h-4 w-4" />
            <span className="text-xs">Est. Time</span>
          </div>
          <p className="mt-1 text-lg font-semibold text-white">{estimatedMinutes} min</p>
        </div>

        <div className="flex-shrink-0 w-[120px] sm:w-auto rounded-xl border border-zinc-700 bg-zinc-800/30 p-3">
          <div className="flex items-center gap-2 text-zinc-400">
            <Fuel className="h-4 w-4" />
            <span className="text-xs">Gas Cost</span>
          </div>
          <p className="mt-1 text-lg font-semibold text-white">${gasCostUsd.toFixed(2)}</p>
        </div>

        <div className="flex-shrink-0 w-[120px] sm:w-auto rounded-xl border border-zinc-700 bg-zinc-800/30 p-3">
          <div className="flex items-center gap-2 text-zinc-400">
            <TrendingDown className="h-4 w-4" />
            <span className="text-xs">Slippage</span>
          </div>
          <p className="mt-1 text-lg font-semibold text-white">0.5%</p>
        </div>
      </div>

      {/* Route Steps */}
      <div className="rounded-xl border border-zinc-700 bg-zinc-800/30 p-4">
        <h3 className="mb-3 text-sm font-medium text-zinc-400">Route Steps</h3>
        <div className="space-y-3">
          {route.steps.map((step, index) => (
            <div key={index} className="flex items-center gap-3">
              <div className={cn(
                'flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium',
                'bg-green-500/20 text-green-400'
              )}>
                {index + 1}
              </div>
              <div className="flex-1">
              <p className="text-sm font-medium text-white">
                  {step.type === 'lifi' ? 'Bridge' : 'Swap'} via {step.tool}
                </p>
                <p className="text-xs text-zinc-400">
                  {step.action.fromToken.symbol} → {step.action.toToken.symbol}
                </p>
              </div>
              {step.toolDetails?.logoURI && (
                <img
                  src={step.toolDetails.logoURI}
                  alt={step.tool}
                  className="h-6 w-6 rounded-full"
                />
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
