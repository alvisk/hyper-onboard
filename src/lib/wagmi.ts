import { getDefaultConfig, getDefaultWallets, connectorsForWallets } from '@rainbow-me/rainbowkit';
import {
  coinbaseWallet,
  metaMaskWallet,
  rainbowWallet,
  walletConnectWallet,
  trustWallet,
  phantomWallet,
} from '@rainbow-me/rainbowkit/wallets';
import { createConfig, http } from 'wagmi';
import {
  mainnet,
  arbitrum,
  optimism,
  polygon,
  base,
  avalanche,
  bsc,
} from 'wagmi/chains';
import { defineChain } from 'viem';

// Define HyperEVM chain
export const hyperEVM = defineChain({
  id: 999,
  name: 'HyperEVM',
  nativeCurrency: {
    decimals: 18,
    name: 'HYPE',
    symbol: 'HYPE',
  },
  rpcUrls: {
    default: {
      http: ['https://rpc.hyperliquid.xyz/evm'],
    },
    public: {
      http: ['https://rpc.hyperliquid.xyz/evm'],
    },
  },
  blockExplorers: {
    default: {
      name: 'HyperEVM Explorer',
      url: 'https://explorer.hyperliquid.xyz',
    },
  },
  contracts: {},
});

const projectId = process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || 'demo';

const chains = [
  mainnet,
  arbitrum,
  optimism,
  polygon,
  base,
  avalanche,
  bsc,
  hyperEVM,
] as const;

// Configure wallets with mobile-first order
const connectors = connectorsForWallets(
  [
    {
      groupName: 'Popular',
      wallets: [
        metaMaskWallet,
        coinbaseWallet,
        walletConnectWallet,
        rainbowWallet,
      ],
    },
    {
      groupName: 'More',
      wallets: [
        trustWallet,
        phantomWallet,
      ],
    },
  ],
  {
    appName: 'HyperOnboard',
    projectId,
  }
);

// Wagmi config with custom wallet configuration for better mobile support
export const wagmiConfig = createConfig({
  connectors,
  chains,
  transports: {
    [mainnet.id]: http(),
    [arbitrum.id]: http(),
    [optimism.id]: http(),
    [polygon.id]: http(),
    [base.id]: http(),
    [avalanche.id]: http(),
    [bsc.id]: http(),
    [hyperEVM.id]: http('https://rpc.hyperliquid.xyz/evm'),
  },
  ssr: true,
});

// Export supported source chains (all except HyperEVM)
export const sourceChains = [
  mainnet,
  arbitrum,
  optimism,
  polygon,
  base,
  avalanche,
  bsc,
];
