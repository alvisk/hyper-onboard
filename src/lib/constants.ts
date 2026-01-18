// HyperEVM Chain Configuration
export const HYPEREVM_CHAIN_ID = 999;

// Contract Addresses on HyperEVM
export const CONTRACTS = {
  // Native USDC on HyperEVM (Circle's standard ERC20)
  USDC: '0xb88339CB7199b77E23DB6E890353E22632Ba630f' as const,
  // CoreDepositWallet - Call deposit(amount, destinationDex) to bridge USDC from HyperEVM to HyperCore
  // Source: https://docs.chainstack.com/docs/hyperliquid-bridging-usdc
  CORE_DEPOSIT_WALLET: '0x6b9e773128f453f5c2c60935ee2de2cbc5390a24' as const,
  // System address for HYPE token bridging (HyperCore <> HyperEVM)
  HYPE_SYSTEM: '0x2222222222222222222222222222222222222222' as const,
};

// Destination DEX options for CoreDepositWallet.deposit()
export const DESTINATION_DEX = {
  PERPS: 0, // Deposit to perps trading account
  SPOT: 4294967295, // Deposit to spot trading account (max uint32)
} as const;

// Minimum deposit amount (amounts below this are LOST FOREVER)
export const MIN_DEPOSIT_USDC = 5;

// LI.FI Configuration
export const LIFI_CONFIG = {
  integrator: 'hyper-onboard',
};

// Supported destination tokens on HyperEVM
export const DESTINATION_TOKENS = [
  {
    symbol: 'USDC',
    address: '0xb88339CB7199b77E23DB6E890353E22632Ba630f', // Native USDC on HyperEVM
    decimals: 6,
    name: 'USD Coin',
    logoURI: 'https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/ethereum/assets/0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48/logo.png',
  },
  {
    symbol: 'HYPE',
    address: '0x0000000000000000000000000000000000000000', // Native token
    decimals: 18,
    name: 'HYPE',
    logoURI: 'https://app.hyperliquid.xyz/favicon.ico',
  },
];

// CoreDepositWallet ABI
// deposit(amount, destinationDex) where destinationDex: 0 = perps, 4294967295 = spot
export const CORE_DEPOSIT_WALLET_ABI = [
  {
    inputs: [
      { name: 'amount', type: 'uint256' },
      { name: 'destinationDex', type: 'uint32' },
    ],
    name: 'deposit',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
] as const;

// ERC20 ABI for approvals
export const ERC20_ABI = [
  {
    inputs: [
      { name: 'spender', type: 'address' },
      { name: 'amount', type: 'uint256' },
    ],
    name: 'approve',
    outputs: [{ name: '', type: 'bool' }],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [{ name: 'account', type: 'address' }],
    name: 'balanceOf',
    outputs: [{ name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      { name: 'owner', type: 'address' },
      { name: 'spender', type: 'address' },
    ],
    name: 'allowance',
    outputs: [{ name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
] as const;
