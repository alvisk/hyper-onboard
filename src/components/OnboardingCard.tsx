'use client';

import { useState, useEffect, useCallback } from 'react';
import { useAccount, useChainId, useSwitchChain, useWalletClient, usePublicClient } from 'wagmi';
import { ArrowDown, Zap, Wallet, AlertTriangle } from 'lucide-react';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import type { ExtendedChain, Token, Route, TokenAmount } from '@lifi/sdk';
import { executeRoute } from '@lifi/sdk';
import { ChainSelector } from './ChainSelector';
import { TokenSelector } from './TokenSelector';
import { DestinationTokenSelector } from './DestinationTokenSelector';
import { QuoteDisplay } from './QuoteDisplay';
import { TransactionProgress, TransactionStep, StepStatus } from './TransactionProgress';
import { TransactionHistory } from './TransactionHistory';
import { Stepper, Step } from './Stepper';
import {
  getSupportedChains,
  getChainTokens,
  getBridgeQuote,
  parseTokenAmount,
  getWalletBalances,
  formatTokenAmount,
} from '@/lib/lifi';
import { HYPEREVM_CHAIN_ID, MIN_DEPOSIT_USDC } from '@/lib/constants';
import {
  depositToHyperCoreWithoutApproval,
  approveUSDCForDeposit,
  needsApprovalForDeposit,
  getHyperliquidPerpsBalance,
  getHypeBalance,
  formatUSD,
} from '@/lib/bridge2';
import {
  saveTransaction,
  updateTransaction,
  generateTransactionId,
  getExplorerUrl,
  type TransactionRecord,
} from '@/lib/transactionHistory';
import { cn } from '@/lib/utils';
import { hyperEVM } from '@/lib/wagmi';

type AppState = 'input' | 'quote' | 'executing' | 'complete';

const ONBOARDING_STEPS: Step[] = [
  { id: 'select', label: 'Select', description: 'Choose chain and token' },
  { id: 'review', label: 'Review', description: 'Check route details' },
  { id: 'bridge', label: 'Bridge', description: 'Transfer to HyperEVM' },
  { id: 'deposit', label: 'Trade', description: 'Ready to trade' },
];

export function OnboardingCard() {
  const { address, isConnected } = useAccount();
  const chainId = useChainId();
  const { switchChain } = useSwitchChain();
  const { data: walletClient } = useWalletClient();
  const publicClient = usePublicClient();

  // State
  const [appState, setAppState] = useState<AppState>('input');
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [chains, setChains] = useState<ExtendedChain[]>([]);
  const [tokens, setTokens] = useState<Token[]>([]);
  const [selectedChain, setSelectedChain] = useState<ExtendedChain | null>(null);
  const [selectedToken, setSelectedToken] = useState<Token | null>(null);
  const [destinationToken, setDestinationToken] = useState<Token | null>(null);
  const [amount, setAmount] = useState('');
  const [route, setRoute] = useState<Route | null>(null);
  const [isLoadingChains, setIsLoadingChains] = useState(true);
  const [isLoadingTokens, setIsLoadingTokens] = useState(false);
  const [isLoadingQuote, setIsLoadingQuote] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [txSteps, setTxSteps] = useState<TransactionStep[]>([]);
  const [txError, setTxError] = useState<string | null>(null);
  const [autoDepositToCore, setAutoDepositToCore] = useState(true);
  const [isRetrying, setIsRetrying] = useState(false);
  const [walletBalances, setWalletBalances] = useState<TokenAmount[]>([]);
  const [isLoadingBalances, setIsLoadingBalances] = useState(false);
  const [currentTxId, setCurrentTxId] = useState<string | null>(null);
  const [perpsBalance, setPerpsBalance] = useState<{ withdrawable: string; accountValue: string } | null>(null);
  const [needsApproval, setNeedsApproval] = useState<boolean | null>(null);
  const [hasHypeForGas, setHasHypeForGas] = useState<boolean | null>(null);

  // Load chains on mount
  useEffect(() => {
    async function loadChains() {
      setIsLoadingChains(true);
      const allChains = await getSupportedChains();
      const sourceChains = allChains.filter((c) => c.id !== HYPEREVM_CHAIN_ID);
      setChains(sourceChains);
      setIsLoadingChains(false);
    }
    loadChains();
  }, []);

  // Load tokens when chain changes
  useEffect(() => {
    async function loadTokens() {
      if (!selectedChain) {
        setTokens([]);
        return;
      }
      setIsLoadingTokens(true);
      setSelectedToken(null);
      const chainTokens = await getChainTokens(selectedChain.id);
      setTokens(chainTokens);
      setIsLoadingTokens(false);
    }
    loadTokens();
  }, [selectedChain]);

  // Fetch wallet balances when tokens are loaded
  useEffect(() => {
    async function loadBalances() {
      if (!address || !tokens.length) {
        setWalletBalances([]);
        return;
      }
      setIsLoadingBalances(true);
      const balances = await getWalletBalances(address, tokens);
      setWalletBalances(balances);
      setIsLoadingBalances(false);
    }
    loadBalances();
  }, [address, tokens]);

  // Check if user has HYPE for gas on HyperEVM
  useEffect(() => {
    async function checkHypeBalance() {
      if (!address) {
        setHasHypeForGas(null);
        return;
      }
      const hypeBalance = await getHypeBalance(address as `0x${string}`);
      // Consider having gas if balance > 0.001 HYPE (enough for a few transactions)
      setHasHypeForGas(hypeBalance > BigInt(1e15));
    }
    checkHypeBalance();
  }, [address]);

  // Get quote when inputs change
  const fetchQuote = useCallback(async () => {
    if (!selectedChain || !selectedToken || !amount || !address || !destinationToken) {
      setRoute(null);
      return;
    }

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      setRoute(null);
      return;
    }

    setIsLoadingQuote(true);
    setQuoteError(null);

    try {
      const parsedAmount = parseTokenAmount(amount, selectedToken.decimals);
      const quote = await getBridgeQuote({
        fromChainId: selectedChain.id,
        fromToken: selectedToken.address,
        fromAmount: parsedAmount,
        fromAddress: address,
        toToken: destinationToken.address,
      });
      setRoute(quote);
      setAppState('quote');
      setCurrentStepIndex(1);
    } catch (error) {
      console.error('Quote error:', error);
      setQuoteError(error instanceof Error ? error.message : 'Failed to get quote');
      setRoute(null);
    } finally {
      setIsLoadingQuote(false);
    }
  }, [selectedChain, selectedToken, destinationToken, amount, address]);

  // Debounced quote fetching
  useEffect(() => {
    const timer = setTimeout(fetchQuote, 500);
    return () => clearTimeout(timer);
  }, [fetchQuote]);

  // Pre-check if approval is needed when quote is ready
  useEffect(() => {
    async function checkApproval() {
      if (!route || !address || !autoDepositToCore || route.toToken.symbol !== 'USDC') {
        setNeedsApproval(null);
        return;
      }
      const toAmountBigInt = BigInt(route.toAmount);
      const needs = await needsApprovalForDeposit(address as `0x${string}`, toAmountBigInt);
      setNeedsApproval(needs);
    }
    checkApproval();
  }, [route, address, autoDepositToCore]);

  // Execute bridge
  const executeBridge = async () => {
    if (!route || !walletClient || !address || !selectedChain || !publicClient) return;

    // Check if we need to switch chains
    if (chainId !== selectedChain.id) {
      try {
        await switchChain({ chainId: selectedChain.id });
        await new Promise((resolve) => setTimeout(resolve, 1000));
      } catch (error) {
        console.error('Chain switch error:', error);
        setTxError('Failed to switch chain. Please switch manually and try again.');
        return;
      }
    }

    setAppState('executing');
    setCurrentStepIndex(2);
    setTxError(null);

    // Generate transaction ID for history
    const txId = generateTransactionId();
    setCurrentTxId(txId);

    // Save initial transaction record
    const txRecord: TransactionRecord = {
      id: txId,
      timestamp: Date.now(),
      fromChainId: selectedChain.id,
      fromChainName: selectedChain.name,
      toChainId: HYPEREVM_CHAIN_ID,
      toChainName: 'HyperEVM',
      fromToken: {
        symbol: route.fromToken.symbol,
        address: route.fromToken.address,
        amount: formatTokenAmount(route.fromAmount, route.fromToken.decimals),
        decimals: route.fromToken.decimals,
      },
      toToken: {
        symbol: route.toToken.symbol,
        address: route.toToken.address,
        amount: formatTokenAmount(route.toAmount, route.toToken.decimals),
        decimals: route.toToken.decimals,
      },
      status: 'bridging',
      txHashes: {},
      explorerUrls: {},
      autoDepositToCore,
      userAddress: address,
    };
    saveTransaction(txRecord);

    // Initialize steps dynamically based on whether approval is needed
    const initialSteps: TransactionStep[] = route.steps.map((step, index) => ({
      id: `step-${index}`,
      name: `${step.type === 'lifi' ? 'Bridge' : step.type} via ${step.tool}`,
      status: 'pending' as StepStatus,
    }));

    if (autoDepositToCore && route.toToken.symbol === 'USDC') {
      // Only add approval step if actually needed
      if (needsApproval) {
        initialSteps.push({
          id: 'approve-usdc',
          name: 'Approve USDC (one-time)',
          status: 'pending' as StepStatus,
        });
      }
      initialSteps.push({
        id: 'deposit-core',
        name: 'Deposit to HyperCore for Trading',
        status: 'pending' as StepStatus,
      });
    }

    setTxSteps(initialSteps);

    try {
      let bridgeTxHash: string | undefined;

      // Execute the route
      await executeRoute(route, {
        updateRouteHook: (updatedRoute) => {
          setTxSteps((prev) => {
            const newSteps = [...prev];
            updatedRoute.steps.forEach((step, index) => {
              if (index < newSteps.length) {
                if (step.execution?.status === 'DONE') {
                  newSteps[index].status = 'complete';
                  if (step.execution.process?.[0]?.txHash) {
                    newSteps[index].txHash = step.execution.process[0].txHash;
                    bridgeTxHash = step.execution.process[0].txHash;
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

      // Update transaction record with bridge tx hash
      if (bridgeTxHash) {
        updateTransaction(txId, {
          txHashes: { bridge: bridgeTxHash },
          explorerUrls: { bridge: getExplorerUrl(selectedChain.id, bridgeTxHash) },
        });
      }

      // If auto-deposit is enabled and we received USDC, deposit to HyperCore
      if (autoDepositToCore && route.toToken.symbol === 'USDC') {
        setCurrentStepIndex(3);
        updateTransaction(txId, { status: 'depositing' });

        // Wait a moment for the bridge to finalize
        await new Promise((resolve) => setTimeout(resolve, 3000));

        // Switch to HyperEVM for deposit
        try {
          await switchChain({ chainId: HYPEREVM_CHAIN_ID });
          await new Promise((resolve) => setTimeout(resolve, 1000));
        } catch (error) {
          console.error('Error switching to HyperEVM:', error);
          // Continue anyway, user may need to switch manually
        }

        // Only deposit if we have enough USDC
        const toAmountBigInt = BigInt(route.toAmount);
        if (toAmountBigInt >= BigInt(MIN_DEPOSIT_USDC * 1e6)) {
          // Handle approval if needed (as separate tracked step)
          if (needsApproval) {
            // Update approval step to active
            setTxSteps((prev) => {
              const newSteps = [...prev];
              const approveStep = newSteps.find((s) => s.id === 'approve-usdc');
              if (approveStep) {
                approveStep.status = 'active';
              }
              return newSteps;
            });

            const approvalResult = await approveUSDCForDeposit(walletClient);

            if (!approvalResult.success) {
              setTxSteps((prev) => {
                const newSteps = [...prev];
                const approveStep = newSteps.find((s) => s.id === 'approve-usdc');
                if (approveStep) {
                  approveStep.status = 'failed';
                }
                return newSteps;
              });
              setTxError(`Approval failed: ${approvalResult.error}. Your USDC is on HyperEVM.`);
              updateTransaction(txId, { status: 'failed', error: approvalResult.error });
              return;
            }

            // Mark approval as complete
            setTxSteps((prev) => {
              const newSteps = [...prev];
              const approveStep = newSteps.find((s) => s.id === 'approve-usdc');
              if (approveStep) {
                approveStep.status = 'complete';
                approveStep.txHash = approvalResult.txHash;
                approveStep.explorerUrl = getExplorerUrl(HYPEREVM_CHAIN_ID, approvalResult.txHash!);
              }
              return newSteps;
            });
          }

          // Now execute the deposit
          setTxSteps((prev) => {
            const newSteps = [...prev];
            const depositStep = newSteps.find((s) => s.id === 'deposit-core');
            if (depositStep) {
              depositStep.status = 'active';
            }
            return newSteps;
          });

          const depositResult = await depositToHyperCoreWithoutApproval({
            walletClient,
            usdcAmount: toAmountBigInt,
          });

          if (depositResult.success) {
            setTxSteps((prev) => {
              const newSteps = [...prev];
              const depositStep = newSteps.find((s) => s.id === 'deposit-core');
              if (depositStep) {
                depositStep.status = 'complete';
                depositStep.txHash = depositResult.txHash;
                depositStep.explorerUrl = getExplorerUrl(HYPEREVM_CHAIN_ID, depositResult.txHash!);
              }
              return newSteps;
            });

            updateTransaction(txId, {
              status: 'complete',
              txHashes: { bridge: bridgeTxHash, deposit: depositResult.txHash },
              explorerUrls: {
                bridge: bridgeTxHash ? getExplorerUrl(selectedChain.id, bridgeTxHash) : undefined,
                deposit: depositResult.txHash
                  ? getExplorerUrl(HYPEREVM_CHAIN_ID, depositResult.txHash)
                  : undefined,
              },
            });

            // Fetch the actual perps balance after successful deposit
            // Wait a moment for the deposit to be processed
            await new Promise((resolve) => setTimeout(resolve, 2000));
            const balance = await getHyperliquidPerpsBalance(address as `0x${string}`);
            if (balance) {
              setPerpsBalance(balance);
            }
          } else {
            // Deposit failed, but bridge succeeded
            setTxSteps((prev) => {
              const newSteps = [...prev];
              const depositStep = newSteps.find((s) => s.id === 'deposit-core');
              if (depositStep) {
                depositStep.status = 'failed';
              }
              return newSteps;
            });

            setTxError(
              `Bridge succeeded but deposit failed: ${depositResult.error}. Your USDC is on HyperEVM.`
            );
            updateTransaction(txId, {
              status: 'failed',
              error: depositResult.error,
            });
          }
        } else {
          // Below minimum, mark as complete (bridge succeeded)
          setTxSteps((prev) => {
            const newSteps = [...prev];
            const depositStep = newSteps.find((s) => s.id === 'deposit-core');
            if (depositStep) {
              depositStep.status = 'complete';
              depositStep.name = 'Skipped (below minimum)';
            }
            return newSteps;
          });
        }
      }

      // Update final status
      updateTransaction(txId, { status: 'complete' });
      setAppState('complete');
      setCurrentStepIndex(3);
    } catch (error) {
      console.error('Execution error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Bridge execution failed';
      setTxError(errorMessage);
      setTxSteps((prev) =>
        prev.map((step) => (step.status === 'active' ? { ...step, status: 'failed' } : step))
      );

      updateTransaction(txId, {
        status: 'failed',
        error: errorMessage,
      });
    }
  };

  // Retry failed bridge
  const retryBridge = async () => {
    if (!route) return;
    setIsRetrying(true);
    setTxError(null);
    setTxSteps((prev) =>
      prev.map((step) => (step.status === 'failed' ? { ...step, status: 'pending' } : step))
    );

    await fetchQuote();
    setIsRetrying(false);

    if (route) {
      await executeBridge();
    }
  };

  // Reset to start new bridge
  const resetBridge = () => {
    setAppState('input');
    setCurrentStepIndex(0);
    setRoute(null);
    setTxSteps([]);
    setTxError(null);
    setAmount('');
    setSelectedToken(null);
    setIsRetrying(false);
    setCurrentTxId(null);
  };

  // Render wallet connection prompt
  if (!isConnected) {
    return (
      <div className="w-full max-w-lg rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6 sm:p-8 backdrop-blur-xl">
        <div className="flex flex-col items-center gap-6 text-center">
          <div className="flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-2xl bg-green-500/10">
            <Wallet className="h-8 w-8 sm:h-10 sm:w-10 text-green-500" />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-white">Connect Your Wallet</h2>
            <p className="mt-2 text-sm sm:text-base text-zinc-400">
              Connect your wallet to start bridging to HyperEVM
            </p>
          </div>

          {/* Mobile-friendly wallet options */}
          <div className="w-full space-y-3">
            <ConnectButton.Custom>
              {({ openConnectModal }) => (
                <button
                  onClick={openConnectModal}
                  className="flex w-full items-center justify-center gap-3 rounded-xl bg-green-500 px-6 py-4 text-lg font-semibold text-white transition-all hover:bg-green-600 active:scale-[0.98] touch-manipulation"
                >
                  <Wallet className="h-5 w-5" />
                  Connect Wallet
                </button>
              )}
            </ConnectButton.Custom>

            <p className="text-xs text-zinc-500">
              MetaMask, Coinbase, WalletConnect, and more supported
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Render execution progress
  if (appState === 'executing' || appState === 'complete') {
    return (
      <div className="w-full max-w-lg space-y-6">
        {/* Stepper */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 backdrop-blur-xl">
          <Stepper steps={ONBOARDING_STEPS} currentStep={currentStepIndex} />
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6 backdrop-blur-xl space-y-6">
          <TransactionProgress
            steps={txSteps}
            currentStep={txSteps.findIndex((s) => s.status === 'active')}
            isComplete={appState === 'complete'}
            error={txError}
            onRetry={retryBridge}
            isRetrying={isRetrying}
          />

          {appState === 'complete' && (
            <div className="space-y-4">
              {perpsBalance && (
                <div className="rounded-xl border border-green-500/30 bg-green-500/10 p-4 space-y-1">
                  <p className="text-sm font-medium text-green-400">
                    Hyperliquid Perps Account
                  </p>
                  <p className="text-lg font-semibold text-white">
                    ${formatUSD(perpsBalance.accountValue)} USD
                  </p>
                  <p className="text-xs text-green-400/70">
                    Withdrawable: ${formatUSD(perpsBalance.withdrawable)} USD
                  </p>
                </div>
              )}

              <a
                href="https://app.hyperliquid.xyz/trade"
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-500 py-3 font-semibold text-white transition-colors hover:bg-green-600 active:scale-[0.98]"
              >
                <Zap className="h-5 w-5" />
                Start Trading on Hyperliquid
              </a>
              <button
                onClick={resetBridge}
                className="w-full rounded-xl border border-zinc-700 py-3 font-medium text-zinc-300 transition-colors hover:bg-zinc-800 active:scale-[0.98]"
              >
                Bridge More Tokens
              </button>
            </div>
          )}

          {txError && !isRetrying && (
            <button
              onClick={resetBridge}
              className="w-full rounded-xl border border-zinc-700 py-3 font-medium text-zinc-300 transition-colors hover:bg-zinc-800"
            >
              Start Over
            </button>
          )}
        </div>
      </div>
    );
  }

  // Render input form
  return (
    <div className="w-full max-w-lg space-y-6">
      {/* Stepper */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 backdrop-blur-xl">
        <Stepper steps={ONBOARDING_STEPS} currentStep={currentStepIndex} />
      </div>

      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6 backdrop-blur-xl space-y-6">
        {/* Header */}
        <div className="text-center">
          <h2 className="text-2xl font-bold text-white">Bridge to HyperEVM</h2>
          <p className="mt-1 text-zinc-400">One-click onboarding from any chain to Hyperliquid</p>
        </div>

        {/* Chain Selector */}
        <ChainSelector
          chains={chains}
          selectedChain={selectedChain}
          onSelect={setSelectedChain}
          disabled={isLoadingChains}
          label="From Chain"
        />

        {/* Token Selector */}
        <TokenSelector
          tokens={tokens}
          selectedToken={selectedToken}
          onSelect={setSelectedToken}
          disabled={!selectedChain}
          isLoading={isLoadingTokens}
          label="Token"
        />

        {/* Amount Input */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium text-zinc-400">Amount</label>
            {selectedToken &&
              (() => {
                const tokenBalance = walletBalances.find(
                  (b) => b.address.toLowerCase() === selectedToken.address.toLowerCase()
                );
                if (isLoadingBalances) {
                  return <span className="text-xs text-zinc-500">Loading balance...</span>;
                }
                if (tokenBalance) {
                  const balanceStr = tokenBalance.amount?.toString() || '0';
                  return (
                    <button
                      type="button"
                      onClick={() => setAmount(formatTokenAmount(balanceStr, tokenBalance.decimals))}
                      className="text-xs text-green-500 hover:text-green-400 transition-colors"
                    >
                      Balance: {formatTokenAmount(balanceStr, tokenBalance.decimals)}{' '}
                      {tokenBalance.symbol}
                    </button>
                  );
                }
                return <span className="text-xs text-zinc-500">Balance: 0</span>;
              })()}
          </div>
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.0"
            disabled={!selectedToken}
            className={cn(
              'w-full rounded-xl border border-zinc-700 bg-zinc-800/50 px-4 py-3 text-lg font-medium text-white placeholder-zinc-500',
              'focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500/20',
              'disabled:cursor-not-allowed disabled:opacity-50'
            )}
          />
          {/* USD Value */}
          {selectedToken && amount && parseFloat(amount) > 0 && (
            <p className="text-sm text-zinc-400 mt-1">
              {selectedToken.priceUSD
                ? `≈ $${(parseFloat(amount) * parseFloat(selectedToken.priceUSD)).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                : 'USD value unavailable'}
            </p>
          )}
        </div>

        {/* Arrow Divider */}
        <div className="flex justify-center">
          <div className="flex h-10 w-10 items-center justify-center rounded-full border border-zinc-700 bg-zinc-800">
            <ArrowDown className="h-5 w-5 text-green-500" />
          </div>
        </div>

        {/* Destination Token Selector */}
        <DestinationTokenSelector
          selectedToken={destinationToken}
          onSelect={setDestinationToken}
          disabled={!selectedToken}
          label="Receive on HyperEVM"
        />

        {/* Auto-deposit toggle */}
        {destinationToken?.symbol === 'USDC' && (
          <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-zinc-700 bg-zinc-800/30 p-4 transition-colors hover:bg-zinc-800/50">
            <input
              type="checkbox"
              checked={autoDepositToCore}
              onChange={(e) => setAutoDepositToCore(e.target.checked)}
              className="h-5 w-5 rounded border-zinc-600 bg-zinc-700 text-green-500 focus:ring-green-500/20"
            />
            <div>
              <p className="font-medium text-white">Auto-deposit to HyperCore</p>
              <p className="text-sm text-zinc-400">
                Deposit USDC directly for trading (min {MIN_DEPOSIT_USDC} USDC)
              </p>
            </div>
          </label>
        )}

        {/* Minimum Deposit Warning */}
        {autoDepositToCore && destinationToken?.symbol === 'USDC' && (
          <div className="rounded-xl border border-yellow-500/30 bg-yellow-500/10 p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 flex-shrink-0 text-yellow-400" />
              <div>
                <p className="text-sm font-medium text-yellow-400">Important</p>
                <p className="mt-1 text-sm text-yellow-300/80">
                  Minimum deposit to HyperCore is {MIN_DEPOSIT_USDC} USDC. Amounts below this will
                  remain on HyperEVM and <strong>cannot</strong> be deposited.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Approval Status Indicator */}
        {route && autoDepositToCore && destinationToken?.symbol === 'USDC' && needsApproval !== null && (
          <div className={cn(
            "rounded-xl border p-3 text-sm",
            needsApproval
              ? "border-zinc-700 bg-zinc-800/30 text-zinc-400"
              : "border-green-500/30 bg-green-500/10 text-green-400"
          )}>
            {needsApproval ? (
              <span>First deposit requires a one-time USDC approval (2 transactions for deposit)</span>
            ) : (
              <span>USDC already approved - only 1 transaction needed for deposit</span>
            )}
          </div>
        )}

        {/* Gas Warning for non-HYPE destinations when user has no HYPE */}
        {destinationToken && destinationToken.symbol !== 'HYPE' && hasHypeForGas === false && (
          <div className="rounded-xl border border-blue-500/30 bg-blue-500/10 p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 flex-shrink-0 text-blue-400" />
              <div>
                <p className="text-sm font-medium text-blue-400">Gas Required</p>
                <p className="mt-1 text-sm text-blue-300/80">
                  You need HYPE tokens for gas on HyperEVM. If this is your first time, consider
                  bridging to <strong>HYPE</strong> first, or bridge a small amount of ETH to HYPE for gas.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Quote Display */}
        <QuoteDisplay route={route} isLoading={isLoadingQuote} error={quoteError} />

        {/* Execute Button */}
        <button
          onClick={executeBridge}
          disabled={!route || isLoadingQuote}
          className={cn(
            'flex w-full items-center justify-center gap-2 rounded-xl py-4 text-lg font-semibold transition-all',
            route && !isLoadingQuote
              ? 'bg-green-500 text-white hover:bg-green-600 active:scale-[0.98]'
              : 'cursor-not-allowed bg-zinc-700 text-zinc-400'
          )}
        >
          <Zap className="h-5 w-5" />
          {isLoadingQuote ? 'Finding Route...' : route ? 'Bridge to HyperEVM' : 'Enter Amount'}
        </button>

        {/* Powered by LI.FI */}
        <p className="text-center text-xs text-zinc-500">
          Powered by{' '}
          <a
            href="https://li.fi"
            target="_blank"
            rel="noopener noreferrer"
            className="text-green-500 hover:underline"
          >
            LI.FI
          </a>
        </p>
      </div>

      {/* Transaction History */}
      <TransactionHistory className="backdrop-blur-xl" maxItems={5} />
    </div>
  );
}
