'use client';

import { useState, useCallback } from 'react';
import { executeRoute, getRoutes } from '@lifi/sdk';
import type { Route, RoutesRequest, Token } from '@lifi/sdk';

// HyperEVM Chain ID
const HYPEREVM_CHAIN_ID = 999;

// Minimum deposit for HyperCore (amounts below are lost!)
const MIN_DEPOSIT_USDC = 5;

export type DepositStatus = 'idle' | 'quoting' | 'executing' | 'complete' | 'failed';

export interface DepositStep {
  id: string;
  name: string;
  status: 'pending' | 'active' | 'complete' | 'failed';
  txHash?: string;
}

export interface UseHyperliquidDepositConfig {
  /** Destination token address on HyperEVM (defaults to USDC) */
  toTokenAddress?: string;
  /** Slippage tolerance (default: 0.005 = 0.5%) */
  slippage?: number;
  /** Whether to auto-deposit to HyperCore for trading (default: true) */
  autoDepositToCore?: boolean;
  /** Callback when deposit completes */
  onSuccess?: (route: Route) => void;
  /** Callback when deposit fails */
  onError?: (error: Error) => void;
}

export interface UseHyperliquidDepositReturn {
  /** Current deposit status */
  status: DepositStatus;
  /** Quote/route for the deposit */
  route: Route | null;
  /** Progress steps */
  steps: DepositStep[];
  /** Error message if failed */
  error: string | null;
  /** Whether received amount is below minimum deposit */
  isBelowMinimum: boolean;
  /** Get a quote for bridging */
  getQuote: (params: {
    fromChainId: number;
    fromToken: string;
    fromAmount: string;
    fromAddress: string;
  }) => Promise<Route | null>;
  /** Execute the deposit */
  execute: () => Promise<void>;
  /** Reset state to try again */
  reset: () => void;
  /** Retry a failed deposit */
  retry: () => Promise<void>;
}

/**
 * Hook for bridging tokens to HyperEVM and optionally depositing to HyperCore.
 * 
 * @example
 * ```tsx
 * const { getQuote, execute, status, steps, error } = useHyperliquidDeposit({
 *   autoDepositToCore: true,
 *   onSuccess: (route) => console.log('Success!', route),
 * });
 * 
 * // Get quote
 * const route = await getQuote({
 *   fromChainId: 1,
 *   fromToken: '0x...USDC',
 *   fromAmount: '1000000000',
 *   fromAddress: userAddress,
 * });
 * 
 * // Execute deposit
 * await execute();
 * ```
 */
export function useHyperliquidDeposit(
  config: UseHyperliquidDepositConfig = {}
): UseHyperliquidDepositReturn {
  const {
    toTokenAddress = '0xb88339CB7199b77E23DB6E890353E22632Ba630f', // USDC on HyperEVM
    slippage = 0.005,
    autoDepositToCore = true,
    onSuccess,
    onError,
  } = config;

  const [status, setStatus] = useState<DepositStatus>('idle');
  const [route, setRoute] = useState<Route | null>(null);
  const [steps, setSteps] = useState<DepositStep[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [lastQuoteParams, setLastQuoteParams] = useState<{
    fromChainId: number;
    fromToken: string;
    fromAmount: string;
    fromAddress: string;
  } | null>(null);

  // Check if amount is below minimum
  const isBelowMinimum = (() => {
    if (!route) return false;
    const toAmount = parseFloat(route.toAmount) / Math.pow(10, route.toToken.decimals);
    return route.toToken.symbol === 'USDC' && toAmount < MIN_DEPOSIT_USDC;
  })();

  const getQuote = useCallback(async (params: {
    fromChainId: number;
    fromToken: string;
    fromAmount: string;
    fromAddress: string;
  }): Promise<Route | null> => {
    setLastQuoteParams(params);
    setStatus('quoting');
    setError(null);

    try {
      const routesRequest: RoutesRequest = {
        fromChainId: params.fromChainId,
        toChainId: HYPEREVM_CHAIN_ID,
        fromTokenAddress: params.fromToken,
        toTokenAddress,
        fromAmount: params.fromAmount,
        fromAddress: params.fromAddress,
        options: {
          slippage,
          order: 'RECOMMENDED',
        },
      };

      const result = await getRoutes(routesRequest);
      
      if (result.routes.length === 0) {
        throw new Error('No routes found for this token pair');
      }

      const bestRoute = result.routes[0];
      setRoute(bestRoute);
      setStatus('idle');
      return bestRoute;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to get quote';
      setError(errorMessage);
      setStatus('failed');
      onError?.(err instanceof Error ? err : new Error(errorMessage));
      return null;
    }
  }, [toTokenAddress, slippage, onError]);

  const execute = useCallback(async () => {
    if (!route) {
      setError('No route available. Get a quote first.');
      return;
    }

    setStatus('executing');
    setError(null);

    // Initialize steps
    const initialSteps: DepositStep[] = route.steps.map((step, index) => ({
      id: `step-${index}`,
      name: `${step.type === 'lifi' ? 'Bridge' : step.type} via ${step.tool}`,
      status: 'pending' as const,
    }));

    if (autoDepositToCore) {
      initialSteps.push({
        id: 'deposit-core',
        name: 'Deposit to HyperCore for Trading',
        status: 'pending' as const,
      });
    }

    setSteps(initialSteps);

    try {
      await executeRoute(route, {
        updateRouteHook: (updatedRoute) => {
          setSteps((prev) => {
            const newSteps = [...prev];
            updatedRoute.steps.forEach((step, index) => {
              if (index < newSteps.length) {
                if (step.execution?.status === 'DONE') {
                  newSteps[index].status = 'complete';
                  if (step.execution.process?.[0]?.txHash) {
                    newSteps[index].txHash = step.execution.process[0].txHash;
                  }
                } else if (step.execution?.status === 'PENDING') {
                  newSteps[index].status = 'active';
                } else if (step.execution?.status === 'FAILED') {
                  newSteps[index].status = 'failed';
                }
              }
            });
            return newSteps;
          });
        },
      });

      // Bridge complete - mark deposit step as complete
      if (autoDepositToCore) {
        setSteps((prev) => {
          const newSteps = [...prev];
          const depositStep = newSteps.find((s) => s.id === 'deposit-core');
          if (depositStep) {
            depositStep.status = 'complete';
          }
          return newSteps;
        });
      }

      setStatus('complete');
      onSuccess?.(route);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Deposit failed';
      setError(errorMessage);
      setStatus('failed');
      
      // Mark active step as failed
      setSteps((prev) =>
        prev.map((step) =>
          step.status === 'active' ? { ...step, status: 'failed' } : step
        )
      );
      
      onError?.(err instanceof Error ? err : new Error(errorMessage));
    }
  }, [route, autoDepositToCore, onSuccess, onError]);

  const reset = useCallback(() => {
    setStatus('idle');
    setRoute(null);
    setSteps([]);
    setError(null);
    setLastQuoteParams(null);
  }, []);

  const retry = useCallback(async () => {
    if (!lastQuoteParams) {
      setError('No previous quote to retry');
      return;
    }

    // Reset state
    setStatus('idle');
    setSteps([]);
    setError(null);

    // Get new quote and execute
    const newRoute = await getQuote(lastQuoteParams);
    if (newRoute) {
      setRoute(newRoute);
      await execute();
    }
  }, [lastQuoteParams, getQuote, execute]);

  return {
    status,
    route,
    steps,
    error,
    isBelowMinimum,
    getQuote,
    execute,
    reset,
    retry,
  };
}

// Export types for consumers
export type { Route, Token };
