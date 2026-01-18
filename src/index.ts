/**
 * HyperOnboard - One-click onboarding to Hyperliquid via LI.FI
 *
 * This package provides reusable hooks, components, and utilities for
 * bridging tokens to HyperEVM and depositing to HyperCore.
 *
 * @example
 * ```tsx
 * import {
 *   useHyperliquidDeposit,
 *   ChainSelector,
 *   TokenSelector,
 *   QuoteDisplay,
 *   TransactionProgress,
 *   HYPEREVM_CHAIN_ID,
 *   MIN_DEPOSIT_USDC
 * } from 'hyper-onboard';
 *
 * function MyComponent() {
 *   const { getQuote, execute, status, steps } = useHyperliquidDeposit({
 *     autoDepositToCore: true,
 *   });
 *   // ...
 * }
 * ```
 */

// =============================================================================
// HOOKS
// =============================================================================
export {
  useHyperliquidDeposit,
  type DepositStatus,
  type DepositStep,
  type UseHyperliquidDepositConfig,
  type UseHyperliquidDepositReturn,
} from './hooks/useHyperliquidDeposit';

// =============================================================================
// COMPONENTS
// =============================================================================
export { ChainSelector } from './components/ChainSelector';
export { TokenSelector } from './components/TokenSelector';
export { DestinationTokenSelector } from './components/DestinationTokenSelector';
export { QuoteDisplay } from './components/QuoteDisplay';
export {
  TransactionProgress,
  type TransactionStep,
  type StepStatus,
} from './components/TransactionProgress';
export { TransactionHistory } from './components/TransactionHistory';
export { Stepper, type Step } from './components/Stepper';
export { OnboardingCard } from './components/OnboardingCard';
export { Header } from './components/Header';

// =============================================================================
// LI.FI UTILITIES
// =============================================================================
export {
  getSupportedChains,
  getChainTokens,
  getHyperEvmTokens,
  getDefaultDestinationToken,
  getBridgeQuote,
  executeBridgeRoute,
  checkTransactionStatus,
  getWalletBalances,
  formatTokenAmount,
  parseTokenAmount,
  estimateBridgeTime,
  type BridgeQuoteParams,
  type ExecuteRouteParams,
} from './lib/lifi';

// =============================================================================
// BRIDGE2 / HYPERCORE UTILITIES
// =============================================================================
export {
  depositToHyperCore,
  getUSDCBalance,
  getHypeBalance,
  checkUSDCAllowance,
  approveUSDC,
  formatUSDC,
  hyperEvmChain,
  hyperEvmPublicClient,
  BRIDGE2_ADDRESS,
  BRIDGE2_ABI,
  ARBITRUM_USDC,
  CORE_DEPOSIT_WALLET_ABI,
  type DepositToHyperCoreParams,
  type DepositToHyperCoreFromEVMParams,
} from './lib/bridge2';

// =============================================================================
// TRANSACTION HISTORY
// =============================================================================
export {
  getTransactionHistory,
  getTransactionHistoryForAddress,
  saveTransaction,
  updateTransaction,
  deleteTransaction,
  clearTransactionHistory,
  generateTransactionId,
  getExplorerUrl,
  formatTimestamp,
  type TransactionRecord,
  type TransactionStatus,
} from './lib/transactionHistory';

// =============================================================================
// CONSTANTS
// =============================================================================
export {
  HYPEREVM_CHAIN_ID,
  CONTRACTS,
  MIN_DEPOSIT_USDC,
  DESTINATION_TOKENS,
  LIFI_CONFIG,
  ERC20_ABI,
} from './lib/constants';

// =============================================================================
// WAGMI CONFIGURATION
// =============================================================================
export { wagmiConfig, hyperEVM, sourceChains } from './lib/wagmi';

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================
export { cn } from './lib/utils';

// =============================================================================
// WEB3 PROVIDER
// =============================================================================
export { Web3Provider } from './providers/Web3Provider';
