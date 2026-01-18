import { type Address, type PublicClient, type WalletClient, type Chain, parseUnits, createPublicClient, http, maxUint256 } from 'viem';
import { CONTRACTS, MIN_DEPOSIT_USDC, ERC20_ABI, HYPEREVM_CHAIN_ID, DESTINATION_DEX } from './constants';

// HyperEVM chain definition for viem
export const hyperEvmChain: Chain = {
  id: HYPEREVM_CHAIN_ID,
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
  },
  blockExplorers: {
    default: {
      name: 'HyperEVM Explorer',
      url: 'https://explorer.hyperliquid.xyz',
    },
  },
};

// Create a dedicated public client for HyperEVM
export const hyperEvmPublicClient = createPublicClient({
  chain: hyperEvmChain,
  transport: http('https://rpc.hyperliquid.xyz/evm'),
});

// Bridge2 contract ABI (on Arbitrum for depositing to HyperCore)
export const BRIDGE2_ABI = [
  {
    inputs: [
      { name: 'destination', type: 'address' },
      { name: 'usd', type: 'uint64' },
    ],
    name: 'deposit',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [
      {
        components: [
          { name: 'user', type: 'address' },
          { name: 'usd', type: 'uint64' },
          { name: 'deadline', type: 'uint64' },
          { name: 'nonce', type: 'uint64' },
          { name: 'v', type: 'uint8' },
          { name: 'r', type: 'bytes32' },
          { name: 's', type: 'bytes32' },
        ],
        name: 'deposits',
        type: 'tuple[]',
      },
    ],
    name: 'batchedDepositWithPermit',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
] as const;

// Bridge2 contract address on Arbitrum
export const BRIDGE2_ADDRESS = '0x2df1c51e09aecf9cacb7bc98cb1742757f163df7' as Address;

// USDC on Arbitrum (used for Bridge2 deposits)
export const ARBITRUM_USDC = '0xaf88d065e77c8cC2239327C5EDb3A432268e5831' as Address;

// CoreDepositWallet ABI for HyperEVM native deposits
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

export interface DepositToHyperCoreParams {
  walletClient: WalletClient;
  publicClient: PublicClient;
  amount: bigint; // Amount in USDC (6 decimals)
  userAddress: Address;
}

export interface DepositToHyperCoreFromEVMParams {
  walletClient: WalletClient;
  publicClient: PublicClient;
  usdcAmount: bigint; // Amount in USDC (6 decimals)
  userAddress: Address;
}

/**
 * Check USDC allowance for the CoreDepositWallet on HyperEVM
 * Uses dedicated HyperEVM public client to ensure correct chain
 */
export async function checkUSDCAllowance(
  owner: Address,
  spender: Address
): Promise<bigint> {
  try {
    const allowance = await hyperEvmPublicClient.readContract({
      address: CONTRACTS.USDC as Address,
      abi: ERC20_ABI,
      functionName: 'allowance',
      args: [owner, spender],
    });
    return allowance as bigint;
  } catch (error) {
    console.error('Error checking allowance:', error);
    return 0n;
  }
}

/**
 * Approve USDC spending for the CoreDepositWallet on HyperEVM
 * Uses dedicated HyperEVM public client for waiting
 */
export async function approveUSDC(
  walletClient: WalletClient,
  spender: Address,
  amount: bigint
): Promise<`0x${string}`> {
  const [account] = await walletClient.getAddresses();

  const hash = await walletClient.writeContract({
    address: CONTRACTS.USDC as Address,
    abi: ERC20_ABI,
    functionName: 'approve',
    args: [spender, amount],
    account,
    chain: hyperEvmChain, // Explicitly use HyperEVM chain
  });

  // Wait for transaction confirmation using HyperEVM client
  await hyperEvmPublicClient.waitForTransactionReceipt({ hash });

  return hash;
}

/**
 * Deposit USDC from HyperEVM to HyperCore for trading
 * This uses the CoreDepositWallet (0x2222...2222) contract
 *
 * IMPORTANT: Minimum deposit is 5 USDC. Amounts below this are LOST FOREVER.
 * Uses dedicated HyperEVM public client for all read operations
 */
export async function depositToHyperCore({
  walletClient,
  usdcAmount,
  userAddress,
}: Omit<DepositToHyperCoreFromEVMParams, 'publicClient'>): Promise<{
  success: boolean;
  txHash?: `0x${string}`;
  error?: string;
}> {
  // Validate minimum deposit
  const minDepositAmount = parseUnits(MIN_DEPOSIT_USDC.toString(), 6);
  if (usdcAmount < minDepositAmount) {
    return {
      success: false,
      error: `Minimum deposit is ${MIN_DEPOSIT_USDC} USDC. Amounts below this are lost forever.`,
    };
  }

  try {
    const coreDepositWallet = CONTRACTS.CORE_DEPOSIT_WALLET as Address;

    // Check current allowance using dedicated HyperEVM client
    const currentAllowance = await checkUSDCAllowance(
      userAddress,
      coreDepositWallet
    );

    // Approve max if needed (one-time approval for better UX)
    if (currentAllowance < usdcAmount) {
      console.log('Approving USDC for CoreDepositWallet (max approval for one-time setup)...');
      await approveUSDC(walletClient, coreDepositWallet, maxUint256);
    }

    // Execute deposit to perps account (destinationDex = 0)
    // Use DESTINATION_DEX.SPOT (4294967295) for spot account instead
    console.log('Depositing USDC to HyperCore perps account...');
    const [account] = await walletClient.getAddresses();

    const hash = await walletClient.writeContract({
      address: coreDepositWallet,
      abi: CORE_DEPOSIT_WALLET_ABI,
      functionName: 'deposit',
      args: [usdcAmount, DESTINATION_DEX.PERPS], // amount, destinationDex (0 = perps)
      account,
      chain: hyperEvmChain, // Explicitly use HyperEVM chain
    });

    // Wait for confirmation using HyperEVM client
    const receipt = await hyperEvmPublicClient.waitForTransactionReceipt({ hash });

    if (receipt.status === 'success') {
      return { success: true, txHash: hash };
    } else {
      return { success: false, error: 'Transaction failed' };
    }
  } catch (error) {
    console.error('Error depositing to HyperCore:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Deposit failed',
    };
  }
}

/**
 * Get USDC balance on HyperEVM
 * Uses dedicated HyperEVM public client
 */
export async function getUSDCBalance(
  address: Address
): Promise<bigint> {
  try {
    const balance = await hyperEvmPublicClient.readContract({
      address: CONTRACTS.USDC as Address,
      abi: ERC20_ABI,
      functionName: 'balanceOf',
      args: [address],
    });
    return balance as bigint;
  } catch (error) {
    console.error('Error getting USDC balance:', error);
    return 0n;
  }
}

/**
 * Get HYPE (native token) balance on HyperEVM
 */
export async function getHypeBalance(
  address: Address
): Promise<bigint> {
  try {
    const balance = await hyperEvmPublicClient.getBalance({ address });
    return balance;
  } catch (error) {
    console.error('Error getting HYPE balance:', error);
    return 0n;
  }
}

/**
 * Format USDC amount for display (6 decimals)
 */
export function formatUSDC(amount: bigint): string {
  const value = Number(amount) / 1e6;
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/**
 * Check if USDC approval is needed for HyperCore deposits
 * Returns true if user needs to approve before depositing
 */
export async function needsApprovalForDeposit(
  userAddress: Address,
  amount: bigint
): Promise<boolean> {
  const currentAllowance = await checkUSDCAllowance(
    userAddress,
    CONTRACTS.CORE_DEPOSIT_WALLET as Address
  );
  return currentAllowance < amount;
}

/**
 * Pre-approve USDC for HyperCore deposits (max approval)
 * Call this separately if you want to handle approval as a distinct step
 */
export async function approveUSDCForDeposit(
  walletClient: WalletClient
): Promise<{ success: boolean; txHash?: `0x${string}`; error?: string }> {
  try {
    const hash = await approveUSDC(
      walletClient,
      CONTRACTS.CORE_DEPOSIT_WALLET as Address,
      maxUint256
    );
    return { success: true, txHash: hash };
  } catch (error) {
    console.error('Error approving USDC:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Approval failed',
    };
  }
}

/**
 * Deposit USDC to HyperCore without approval check
 * Use this after calling approveUSDCForDeposit separately
 */
export async function depositToHyperCoreWithoutApproval({
  walletClient,
  usdcAmount,
}: Omit<DepositToHyperCoreFromEVMParams, 'publicClient' | 'userAddress'>): Promise<{
  success: boolean;
  txHash?: `0x${string}`;
  error?: string;
}> {
  // Validate minimum deposit
  const minDepositAmount = parseUnits(MIN_DEPOSIT_USDC.toString(), 6);
  if (usdcAmount < minDepositAmount) {
    return {
      success: false,
      error: `Minimum deposit is ${MIN_DEPOSIT_USDC} USDC. Amounts below this are lost forever.`,
    };
  }

  try {
    const coreDepositWallet = CONTRACTS.CORE_DEPOSIT_WALLET as Address;
    const [account] = await walletClient.getAddresses();

    const hash = await walletClient.writeContract({
      address: coreDepositWallet,
      abi: CORE_DEPOSIT_WALLET_ABI,
      functionName: 'deposit',
      args: [usdcAmount, DESTINATION_DEX.PERPS],
      account,
      chain: hyperEvmChain,
    });

    const receipt = await hyperEvmPublicClient.waitForTransactionReceipt({ hash });

    if (receipt.status === 'success') {
      return { success: true, txHash: hash };
    } else {
      return { success: false, error: 'Transaction failed' };
    }
  } catch (error) {
    console.error('Error depositing to HyperCore:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Deposit failed',
    };
  }
}

/**
 * Hyperliquid API response types
 */
export interface HyperliquidClearinghouseState {
  marginSummary: {
    accountValue: string;
    totalMarginUsed: string;
    totalNtlPos: string;
    totalRawUsd: string;
    withdrawable: string;
  };
  crossMarginSummary: {
    accountValue: string;
    totalMarginUsed: string;
    totalNtlPos: string;
    totalRawUsd: string;
  };
  assetPositions: Array<{
    position: {
      coin: string;
      szi: string;
      leverage: { type: string; value: number };
      entryPx: string;
      positionValue: string;
      unrealizedPnl: string;
      returnOnEquity: string;
      liquidationPx: string | null;
    };
    type: string;
  }>;
}

/**
 * Fetch the user's Hyperliquid perps account balance (withdrawable USDC)
 * This is the actual trading balance, not the HyperEVM wallet balance
 */
export async function getHyperliquidPerpsBalance(
  userAddress: Address
): Promise<{ withdrawable: string; accountValue: string } | null> {
  try {
    const response = await fetch('https://api.hyperliquid.xyz/info', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        type: 'clearinghouseState',
        user: userAddress,
      }),
    });

    if (!response.ok) {
      console.error('Failed to fetch Hyperliquid balance:', response.statusText);
      return null;
    }

    const data = await response.json() as HyperliquidClearinghouseState;

    return {
      withdrawable: data.marginSummary.withdrawable,
      accountValue: data.marginSummary.accountValue,
    };
  } catch (error) {
    console.error('Error fetching Hyperliquid perps balance:', error);
    return null;
  }
}

/**
 * Format USD value for display
 */
export function formatUSD(value: string | number | undefined | null): string {
  if (value === undefined || value === null) {
    return '0.00';
  }
  const num = typeof value === 'string' ? parseFloat(value) : value;
  if (isNaN(num)) {
    return '0.00';
  }
  return num.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}
