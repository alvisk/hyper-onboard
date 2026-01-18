# HyperOnboard

One-click onboarding from any chain to Hyperliquid trading via LI.FI.

![License](https://img.shields.io/badge/license-MIT-blue)
![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue)
![React](https://img.shields.io/badge/React-19-61dafb)

## What it does

HyperOnboard solves the fragmented onboarding experience for Hyperliquid users. Instead of:
1. Bridging to Arbitrum
2. Swapping to USDC
3. Depositing to HyperCore
4. Finally starting to trade

Users can now:
1. Select source chain and token
2. Enter amount
3. One click → Ready to trade

## Features

- **Any Chain → HyperEVM**: Bridge from Ethereum, Arbitrum, Base, Polygon, Optimism, Avalanche, BSC, and more
- **Best Route Optimization**: LI.FI aggregates across all DEXs and bridges to find the optimal path
- **Real-time Progress**: Step-by-step transaction tracking with status updates
- **Auto-deposit to HyperCore**: Optionally deposit USDC directly for trading (min 5 USDC)
- **Transaction History**: Persistent history with localStorage
- **Mobile-First UX**: Responsive design with bottom sheets and touch-friendly components
- **Reusable Components**: Use individual components or the full onboarding flow
- **Minimum Deposit Warnings**: Clear warnings about the 5 USDC minimum (amounts below are lost forever!)

## Quick Start

### Installation

```bash
npm install hyper-onboard @lifi/sdk wagmi viem @tanstack/react-query @rainbow-me/rainbowkit
```

### Basic Usage

```tsx
import { OnboardingCard, Web3Provider } from 'hyper-onboard';

function App() {
  return (
    <Web3Provider>
      <OnboardingCard />
    </Web3Provider>
  );
}
```

### Using Individual Components

```tsx
import {
  ChainSelector,
  TokenSelector,
  QuoteDisplay,
  TransactionProgress,
  useHyperliquidDeposit,
} from 'hyper-onboard';

function CustomBridge() {
  const {
    getQuote,
    execute,
    status,
    steps,
    route,
    error,
  } = useHyperliquidDeposit({
    autoDepositToCore: true,
    onSuccess: (route) => console.log('Success!', route),
    onError: (error) => console.error('Error:', error),
  });

  // ... your custom UI
}
```

## Tech Stack

- **Framework**: Next.js 16 with React 19
- **Styling**: Tailwind CSS 4
- **Wallet**: wagmi + viem + RainbowKit
- **Bridge**: LI.FI SDK
- **State**: React Query

## Components

### OnboardingCard

The main component that provides a complete onboarding flow:

```tsx
<OnboardingCard />
```

### ChainSelector

Select the source chain:

```tsx
<ChainSelector
  chains={chains}
  selectedChain={selectedChain}
  onSelect={setSelectedChain}
  label="From Chain"
/>
```

### TokenSelector

Select the token to bridge:

```tsx
<TokenSelector
  tokens={tokens}
  selectedToken={selectedToken}
  onSelect={setSelectedToken}
  label="Token"
/>
```

### DestinationTokenSelector

Select the destination token on HyperEVM:

```tsx
<DestinationTokenSelector
  selectedToken={destinationToken}
  onSelect={setDestinationToken}
  label="Receive on HyperEVM"
/>
```

### QuoteDisplay

Display the route quote with fees and ETA:

```tsx
<QuoteDisplay
  route={route}
  isLoading={isLoadingQuote}
  error={quoteError}
/>
```

### TransactionProgress

Show transaction execution progress:

```tsx
<TransactionProgress
  steps={txSteps}
  currentStep={currentStepIndex}
  isComplete={isComplete}
  error={txError}
  onRetry={handleRetry}
/>
```

### TransactionHistory

Display past transactions:

```tsx
<TransactionHistory maxItems={10} />
```

### Stepper

Visual progress stepper:

```tsx
<Stepper
  steps={[
    { id: 'select', label: 'Select', description: 'Choose chain and token' },
    { id: 'review', label: 'Review', description: 'Check route details' },
    { id: 'bridge', label: 'Bridge', description: 'Transfer to HyperEVM' },
    { id: 'trade', label: 'Trade', description: 'Ready to trade' },
  ]}
  currentStep={currentStepIndex}
/>
```

## Hooks

### useHyperliquidDeposit

The main hook for bridging to HyperEVM:

```tsx
const {
  status,        // 'idle' | 'quoting' | 'executing' | 'complete' | 'failed'
  route,         // The current route/quote
  steps,         // Progress steps
  error,         // Error message if failed
  isBelowMinimum, // Whether amount is below 5 USDC minimum
  getQuote,      // Function to get a quote
  execute,       // Function to execute the bridge
  reset,         // Reset state
  retry,         // Retry failed bridge
} = useHyperliquidDeposit({
  toTokenAddress: '0x...', // Optional: destination token (defaults to USDC)
  slippage: 0.005,         // Optional: slippage tolerance (default 0.5%)
  autoDepositToCore: true, // Optional: auto-deposit to HyperCore
  onSuccess: (route) => {},
  onError: (error) => {},
});
```

## Utilities

### Bridge Functions

```tsx
import {
  getSupportedChains,
  getChainTokens,
  getBridgeQuote,
  formatTokenAmount,
  parseTokenAmount,
  estimateBridgeTime,
} from 'hyper-onboard';

// Get all supported chains
const chains = await getSupportedChains();

// Get tokens for a chain
const tokens = await getChainTokens(1); // Ethereum

// Get a quote
const route = await getBridgeQuote({
  fromChainId: 1,
  fromToken: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48', // USDC
  fromAmount: '1000000000', // 1000 USDC
  fromAddress: '0x...',
});
```

### HyperCore Deposit Functions

```tsx
import {
  depositToHyperCore,
  getUSDCBalance,
  checkUSDCAllowance,
  approveUSDC,
} from 'hyper-onboard';

// Deposit USDC to HyperCore for trading
const result = await depositToHyperCore({
  walletClient,
  publicClient,
  usdcAmount: 1000000000n, // 1000 USDC
  userAddress: '0x...',
});
```

### Transaction History

```tsx
import {
  getTransactionHistory,
  saveTransaction,
  clearTransactionHistory,
} from 'hyper-onboard';

// Get all transactions for an address
const history = getTransactionHistoryForAddress('0x...');

// Clear history
clearTransactionHistory();
```

## Constants

```tsx
import {
  HYPEREVM_CHAIN_ID,     // 999
  MIN_DEPOSIT_USDC,      // 5 USDC (minimum for HyperCore)
  CONTRACTS,             // Contract addresses on HyperEVM
} from 'hyper-onboard';
```

## Project Structure

```
src/
├── app/
│   ├── layout.tsx           # Root layout with providers
│   ├── page.tsx             # Main page
│   └── globals.css          # Global styles
├── components/
│   ├── Header.tsx           # Navigation header
│   ├── ChainSelector.tsx    # Source chain dropdown
│   ├── TokenSelector.tsx    # Token selection with search
│   ├── DestinationTokenSelector.tsx  # HyperEVM token selector
│   ├── QuoteDisplay.tsx     # Route details and fees
│   ├── TransactionProgress.tsx  # Step-by-step progress
│   ├── TransactionHistory.tsx   # Past transactions
│   ├── Stepper.tsx          # Visual progress stepper
│   └── OnboardingCard.tsx   # Main onboarding flow
├── hooks/
│   ├── useHyperliquidDeposit.ts  # Main deposit hook
│   └── index.ts
├── lib/
│   ├── constants.ts         # Chain configs, contract addresses
│   ├── lifi.ts              # LI.FI SDK helpers
│   ├── bridge2.ts           # HyperCore deposit functions
│   ├── transactionHistory.ts # localStorage persistence
│   ├── utils.ts             # Utility functions
│   └── wagmi.ts             # Wallet configuration
├── providers/
│   └── Web3Provider.tsx     # RainbowKit + wagmi provider
└── index.ts                 # Package exports
```

## Configuration

### WalletConnect

Create a `.env.local` file:

```env
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=your_project_id_here
```

Get your project ID at [WalletConnect Cloud](https://cloud.walletconnect.com/).

### HyperEVM Configuration

- **Chain ID**: 999
- **RPC**: https://rpc.hyperliquid.xyz/evm
- **Native Token**: HYPE (18 decimals)
- **Explorer**: https://explorer.hyperliquid.xyz

## Important Notes

### Minimum Deposit Warning

**The minimum deposit to HyperCore is 5 USDC. Amounts below this threshold are LOST FOREVER.** The UI displays warnings when amounts are below this minimum.

### Gas on HyperEVM

Users need HYPE (the native token on HyperEVM) to pay for gas when interacting with HyperEVM contracts. Make sure users have HYPE for transactions after bridging.

## Development

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build

# Build library for npm
npm run build:lib

# Type check
npm run type-check
```

## Hackathon Submission

Built for the LI.FI x Hyperliquid Hackathon

**Prize Track**: Build One-Click Onboarding to Hyperliquid with LI.FI

**Requirements Met**:
- User picks origin chain + token, destination token on HyperEVM
- Uses LI.FI to swap and bridge in one flow (SDK)
- Shows route details and execution state (quote, ETA, steps, progress)
- Optional auto-deposit to Hyperliquid account

**Extra Credit**:
- Reusable "Deposit to Hyperliquid" hook/components for other teams
- Mobile-first UX with bottom sheets and touch targets
- Transaction history with localStorage persistence
- Developer tooling with exported utilities and TypeScript types
- Error recovery with user-friendly messages and retry functionality

## Resources

### LI.FI

- [LI.FI Docs](https://docs.li.fi/)
- [LI.FI SDK](https://docs.li.fi/sdk/configure-sdk)
- [API Reference](https://docs.li.fi/api-reference/introduction)

### Hyperliquid / HyperEVM

- [HyperEVM Developer Docs](https://hyperliquid.gitbook.io/hyperliquid-docs/for-developers/hyperevm)
- [Bridge Deposit Flow](https://hyperliquid.gitbook.io/hyperliquid-docs/for-developers/api/bridge2)
- [Hyperliquid App](https://app.hyperliquid.xyz)

## Deploy on Vercel

The easiest way to deploy is via [Vercel](https://vercel.com/new).

## License

MIT
