import { createConfig, getRoutes, getTokens, getChains, executeRoute, getStatus, getTokenBalances, EVM } from '@lifi/sdk';
import type { RoutesRequest, Route, Token, ExtendedChain, StatusResponse, TokenAmount } from '@lifi/sdk';
import { getWalletClient, switchChain } from '@wagmi/core';
import { HYPEREVM_CHAIN_ID, LIFI_CONFIG } from './constants';
import { wagmiConfig } from './wagmi';

// Initialize LI.FI SDK with EVM provider
createConfig({
  integrator: LIFI_CONFIG.integrator,
  providers: [
    EVM({
      getWalletClient: () => getWalletClient(wagmiConfig),
      switchChain: async (chainId) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        await switchChain(wagmiConfig, { chainId: chainId as any });
        return getWalletClient(wagmiConfig);
      },
    }),
  ],
});

// Cache for HyperEVM tokens
let hyperEvmTokensCache: Token[] | null = null;

// Get supported chains from LI.FI
export async function getSupportedChains(): Promise<ExtendedChain[]> {
  try {
    const chains = await getChains();
    return chains;
  } catch (error) {
    console.error('Error fetching chains:', error);
    return [];
  }
}

// Get tokens for a specific chain
export async function getChainTokens(chainId: number): Promise<Token[]> {
  try {
    const result = await getTokens({ chains: [chainId] });
    return result.tokens[chainId] || [];
  } catch (error) {
    console.error('Error fetching tokens:', error);
    return [];
  }
}

// Get supported tokens on HyperEVM from LI.FI
export async function getHyperEvmTokens(): Promise<Token[]> {
  if (hyperEvmTokensCache) {
    return hyperEvmTokensCache;
  }
  try {
    const result = await getTokens({ chains: [HYPEREVM_CHAIN_ID] });
    hyperEvmTokensCache = result.tokens[HYPEREVM_CHAIN_ID] || [];
    console.log('HyperEVM tokens from LI.FI:', hyperEvmTokensCache);
    return hyperEvmTokensCache;
  } catch (error) {
    console.error('Error fetching HyperEVM tokens:', error);
    return [];
  }
}

// Get the default destination token (USDC) on HyperEVM
export async function getDefaultDestinationToken(): Promise<Token | null> {
  const tokens = await getHyperEvmTokens();
  // Try to find USDC first
  const usdc = tokens.find(
    (t) => t.symbol.toUpperCase() === 'USDC' || t.symbol.toUpperCase() === 'USDC.E'
  );
  if (usdc) {
    console.log('Found USDC on HyperEVM:', usdc.address);
    return usdc;
  }
  // Fall back to first available token
  if (tokens.length > 0) {
    console.log('Using first available HyperEVM token:', tokens[0]);
    return tokens[0];
  }
  return null;
}

// Get a quote for bridging to HyperEVM
export interface BridgeQuoteParams {
  fromChainId: number;
  fromToken: string;
  fromAmount: string;
  fromAddress: string;
  toToken?: string; // Will be auto-detected if not provided
}

export async function getBridgeQuote(params: BridgeQuoteParams): Promise<Route | null> {
  try {
    // Get valid destination token from LI.FI if not provided
    let destinationToken = params.toToken;
    if (!destinationToken) {
      const defaultToken = await getDefaultDestinationToken();
      if (defaultToken) {
        destinationToken = defaultToken.address;
      } else {
        throw new Error('No supported tokens found on HyperEVM. Please try again later.');
      }
    }

    const routesRequest: RoutesRequest = {
      fromChainId: params.fromChainId,
      toChainId: HYPEREVM_CHAIN_ID,
      fromTokenAddress: params.fromToken,
      toTokenAddress: destinationToken,
      fromAmount: params.fromAmount,
      fromAddress: params.fromAddress,
      options: {
        slippage: 0.005, // 0.5% slippage
        order: 'RECOMMENDED',
      },
    };

    console.log('Requesting routes with:', routesRequest);
    const result = await getRoutes(routesRequest);
    if (result.routes.length === 0) {
      throw new Error('No routes found');
    }
    return result.routes[0];
  } catch (error) {
    console.error('Error getting quote:', error);
    throw error;
  }
}

// Execute a bridge route
export interface ExecuteRouteParams {
  route: Route;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  walletClient: any;
  onStepUpdate?: (step: string, status: 'pending' | 'active' | 'complete' | 'failed') => void;
}

export async function executeBridgeRoute(params: ExecuteRouteParams): Promise<void> {
  const { route, onStepUpdate } = params;
  
  try {
    await executeRoute(route, {
      updateRouteHook: (updatedRoute) => {
        // Track progress through steps
        updatedRoute.steps.forEach((step, index) => {
          const stepName = `Step ${index + 1}: ${step.tool}`;
          if (step.execution?.status === 'DONE') {
            onStepUpdate?.(stepName, 'complete');
          } else if (step.execution?.status === 'PENDING') {
            onStepUpdate?.(stepName, 'active');
          } else if (step.execution?.status === 'FAILED') {
            onStepUpdate?.(stepName, 'failed');
          }
        });
      },
    });
  } catch (error) {
    console.error('Error executing route:', error);
    throw error;
  }
}

// Check transaction status
export async function checkTransactionStatus(
  txHash: string,
  fromChainId: number,
  toChainId: number
): Promise<StatusResponse> {
  try {
    const status = await getStatus({
      txHash,
      fromChain: fromChainId,
      toChain: toChainId,
    });
    return status;
  } catch (error) {
    console.error('Error checking status:', error);
    throw error;
  }
}

// Format token amount for display
export function formatTokenAmount(amount: string, decimals: number): string {
  const value = BigInt(amount);
  const divisor = BigInt(10 ** decimals);
  const intPart = value / divisor;
  const fracPart = value % divisor;
  
  if (fracPart === BigInt(0)) {
    return intPart.toString();
  }
  
  const fracStr = fracPart.toString().padStart(decimals, '0').slice(0, 4);
  return `${intPart}.${fracStr}`.replace(/\.?0+$/, '');
}

// Parse user input to token amount
export function parseTokenAmount(amount: string, decimals: number): string {
  const [intPart, fracPart = ''] = amount.split('.');
  const paddedFrac = fracPart.padEnd(decimals, '0').slice(0, decimals);
  const fullAmount = intPart + paddedFrac;
  return BigInt(fullAmount).toString();
}

// Estimate bridge time in minutes
export function estimateBridgeTime(route: Route): number {
  let totalSeconds = 0;
  route.steps.forEach((step) => {
    totalSeconds += step.estimate.executionDuration || 60;
  });
  return Math.ceil(totalSeconds / 60);
}

// Get wallet token balances for a specific chain
export async function getWalletBalances(
  walletAddress: string,
  tokens: Token[]
): Promise<TokenAmount[]> {
  try {
    if (!tokens.length) return [];
    const balances = await getTokenBalances(walletAddress, tokens);
    // Filter out zero balances
    return balances.filter((b) => BigInt(b.amount || '0') > BigInt(0));
  } catch (error) {
    console.error('Error fetching wallet balances:', error);
    return [];
  }
}
