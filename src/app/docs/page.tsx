'use client';

import { useState } from 'react';
import { Copy, Check, ChevronRight, Zap, Package, Code, BookOpen, Terminal, Layers } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';

// Code block component with copy functionality
function CodeBlock({ code, language = 'tsx', filename }: { code: string; language?: string; filename?: string }) {
  const [copied, setCopied] = useState(false);

  const copyToClipboard = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="relative group rounded-lg border border-zinc-800 bg-zinc-950 overflow-hidden">
      {filename && (
        <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-2 text-xs text-zinc-400">
          <span>{filename}</span>
          <span className="text-zinc-600">{language}</span>
        </div>
      )}
      <pre className="overflow-x-auto p-4 text-sm">
        <code className="text-zinc-300">{code}</code>
      </pre>
      <button
        onClick={copyToClipboard}
        className="absolute right-2 top-2 p-2 rounded-md bg-zinc-800 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-zinc-700"
      >
        {copied ? (
          <Check className="h-4 w-4 text-green-500" />
        ) : (
          <Copy className="h-4 w-4 text-zinc-400" />
        )}
      </button>
    </div>
  );
}

// Inline code component
function InlineCode({ children }: { children: React.ReactNode }) {
  return (
    <code className="px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300 text-sm font-mono">
      {children}
    </code>
  );
}

// Section navigation
const sections = [
  { id: 'introduction', label: 'Introduction', icon: BookOpen },
  { id: 'installation', label: 'Installation', icon: Package },
  { id: 'quick-start', label: 'Quick Start', icon: Zap },
  { id: 'hook', label: 'useHyperliquidDeposit', icon: Code },
  { id: 'components', label: 'Components', icon: Layers },
  { id: 'api', label: 'API Reference', icon: Terminal },
];

export default function DocsPage() {
  const [activeSection, setActiveSection] = useState('introduction');

  const scrollToSection = (id: string) => {
    setActiveSection(id);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-zinc-950">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-zinc-800 bg-zinc-950/80 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-green-500/10">
              <Zap className="h-5 w-5 text-green-500" />
            </div>
            <span className="text-lg font-semibold text-white">HyperOnboard</span>
          </Link>
          <div className="flex items-center gap-4">
            <Link href="/" className="text-sm text-zinc-400 hover:text-white transition-colors">
              Demo
            </Link>
            <a
              href="https://github.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-zinc-400 hover:text-white transition-colors"
            >
              GitHub
            </a>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl flex">
        {/* Sidebar */}
        <aside className="hidden md:block w-64 shrink-0 border-r border-zinc-800">
          <nav className="sticky top-14 p-4 space-y-1">
            <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-3">
              Documentation
            </p>
            {sections.map((section) => (
              <button
                key={section.id}
                onClick={() => scrollToSection(section.id)}
                className={cn(
                  'flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors',
                  activeSection === section.id
                    ? 'bg-zinc-800 text-white'
                    : 'text-zinc-400 hover:bg-zinc-800/50 hover:text-white'
                )}
              >
                <section.icon className="h-4 w-4" />
                {section.label}
              </button>
            ))}
          </nav>
        </aside>

        {/* Main content */}
        <main className="flex-1 px-4 py-8 md:px-8 lg:px-12 max-w-4xl">
          {/* Introduction */}
          <section id="introduction" className="mb-16">
            <h1 className="text-4xl font-bold text-white mb-4">HyperOnboard</h1>
            <p className="text-xl text-zinc-400 mb-6">
              One-click onboarding to Hyperliquid from any chain. Built with LI.FI SDK.
            </p>
            <div className="flex flex-wrap gap-3 mb-8">
              <span className="px-3 py-1 rounded-full bg-green-500/10 text-green-400 text-sm">
                React 19
              </span>
              <span className="px-3 py-1 rounded-full bg-blue-500/10 text-blue-400 text-sm">
                TypeScript
              </span>
              <span className="px-3 py-1 rounded-full bg-purple-500/10 text-purple-400 text-sm">
                LI.FI SDK
              </span>
              <span className="px-3 py-1 rounded-full bg-orange-500/10 text-orange-400 text-sm">
                wagmi
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
                <h3 className="font-semibold text-white mb-2">For Users</h3>
                <p className="text-sm text-zinc-400">
                  Bridge tokens from any chain to HyperEVM and auto-deposit to start trading on Hyperliquid.
                </p>
              </div>
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
                <h3 className="font-semibold text-white mb-2">For Developers</h3>
                <p className="text-sm text-zinc-400">
                  Reusable hook and components to integrate Hyperliquid onboarding into your dApp.
                </p>
              </div>
            </div>
          </section>

          {/* Installation */}
          <section id="installation" className="mb-16">
            <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
              <Package className="h-6 w-6 text-green-500" />
              Installation
            </h2>
            <p className="text-zinc-400 mb-6">
              Install HyperOnboard and its peer dependencies.
            </p>

            <div className="space-y-4">
              <CodeBlock
                filename="Terminal"
                language="bash"
                code={`npm install @lifi/sdk @rainbow-me/rainbowkit wagmi viem @tanstack/react-query`}
              />

              <p className="text-zinc-400">
                Copy the source files from our repository or install the package directly:
              </p>

              <CodeBlock
                filename="Terminal"
                language="bash"
                code={`# Clone the repository
git clone https://github.com/your-org/hyper-onboard.git

# Or copy specific files
cp -r hyper-onboard/src/hooks ./src/
cp -r hyper-onboard/src/lib ./src/
cp -r hyper-onboard/src/components ./src/`}
              />
            </div>
          </section>

          {/* Quick Start */}
          <section id="quick-start" className="mb-16">
            <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
              <Zap className="h-6 w-6 text-green-500" />
              Quick Start
            </h2>
            <p className="text-zinc-400 mb-6">
              Get up and running in minutes with the full onboarding experience.
            </p>

            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-white mb-3">1. Set up providers</h3>
                <CodeBlock
                  filename="providers/Web3Provider.tsx"
                  code={`'use client';

import { RainbowKitProvider, darkTheme } from '@rainbow-me/rainbowkit';
import { WagmiProvider } from 'wagmi';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { wagmiConfig } from '@/lib/wagmi';
import '@rainbow-me/rainbowkit/styles.css';

const queryClient = new QueryClient();

export function Web3Provider({ children }: { children: React.ReactNode }) {
  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <RainbowKitProvider
          theme={darkTheme({ accentColor: '#22c55e' })}
        >
          {children}
        </RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}`}
                />
              </div>

              <div>
                <h3 className="text-lg font-semibold text-white mb-3">2. Configure wagmi</h3>
                <CodeBlock
                  filename="lib/wagmi.ts"
                  code={`import { getDefaultConfig } from '@rainbow-me/rainbowkit';
import { http } from 'wagmi';
import { mainnet, arbitrum, base, polygon } from 'wagmi/chains';
import { defineChain } from 'viem';

// Define HyperEVM chain
export const hyperEVM = defineChain({
  id: 999,
  name: 'HyperEVM',
  nativeCurrency: { decimals: 18, name: 'HYPE', symbol: 'HYPE' },
  rpcUrls: {
    default: { http: ['https://rpc.hyperliquid.xyz/evm'] },
  },
  blockExplorers: {
    default: { name: 'Explorer', url: 'https://explorer.hyperliquid.xyz' },
  },
});

export const wagmiConfig = getDefaultConfig({
  appName: 'My App',
  projectId: process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID!,
  chains: [mainnet, arbitrum, base, polygon, hyperEVM],
  transports: {
    [mainnet.id]: http(),
    [arbitrum.id]: http(),
    [base.id]: http(),
    [polygon.id]: http(),
    [hyperEVM.id]: http('https://rpc.hyperliquid.xyz/evm'),
  },
});`}
                />
              </div>

              <div>
                <h3 className="text-lg font-semibold text-white mb-3">3. Use the OnboardingCard</h3>
                <CodeBlock
                  filename="app/page.tsx"
                  code={`import { OnboardingCard } from '@/components/OnboardingCard';

export default function Home() {
  return (
    <main className="flex min-h-screen items-center justify-center">
      <OnboardingCard />
    </main>
  );
}`}
                />
              </div>
            </div>
          </section>

          {/* Hook Documentation */}
          <section id="hook" className="mb-16">
            <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
              <Code className="h-6 w-6 text-green-500" />
              useHyperliquidDeposit
            </h2>
            <p className="text-zinc-400 mb-6">
              A React hook for bridging tokens to HyperEVM and depositing to HyperCore.
            </p>

            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-white mb-3">Basic Usage</h3>
                <CodeBlock
                  filename="components/DepositButton.tsx"
                  code={`import { useHyperliquidDeposit } from '@/hooks/useHyperliquidDeposit';

function DepositButton() {
  const {
    status,
    route,
    steps,
    error,
    getQuote,
    execute,
    reset,
  } = useHyperliquidDeposit({
    autoDepositToCore: true,
    onSuccess: (route) => console.log('Success!', route),
    onError: (error) => console.error('Failed:', error),
  });

  const handleQuote = async () => {
    await getQuote({
      fromChainId: 1, // Ethereum
      fromToken: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48', // USDC
      fromAmount: '1000000000', // 1000 USDC (6 decimals)
      fromAddress: userAddress,
    });
  };

  return (
    <div>
      {status === 'idle' && (
        <button onClick={handleQuote}>Get Quote</button>
      )}
      {route && status === 'idle' && (
        <button onClick={execute}>Bridge to Hyperliquid</button>
      )}
      {status === 'executing' && (
        <div>
          {steps.map((step) => (
            <div key={step.id}>{step.name}: {step.status}</div>
          ))}
        </div>
      )}
      {error && <p className="text-red-500">{error}</p>}
    </div>
  );
}`}
                />
              </div>

              <div>
                <h3 className="text-lg font-semibold text-white mb-3">Configuration Options</h3>
                <div className="rounded-xl border border-zinc-800 overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="bg-zinc-900">
                      <tr>
                        <th className="text-left px-4 py-3 text-zinc-400 font-medium">Option</th>
                        <th className="text-left px-4 py-3 text-zinc-400 font-medium">Type</th>
                        <th className="text-left px-4 py-3 text-zinc-400 font-medium">Default</th>
                        <th className="text-left px-4 py-3 text-zinc-400 font-medium">Description</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800">
                      <tr>
                        <td className="px-4 py-3 text-white font-mono">toTokenAddress</td>
                        <td className="px-4 py-3 text-zinc-400">string</td>
                        <td className="px-4 py-3 text-zinc-400">USDC</td>
                        <td className="px-4 py-3 text-zinc-400">Destination token on HyperEVM</td>
                      </tr>
                      <tr>
                        <td className="px-4 py-3 text-white font-mono">slippage</td>
                        <td className="px-4 py-3 text-zinc-400">number</td>
                        <td className="px-4 py-3 text-zinc-400">0.005</td>
                        <td className="px-4 py-3 text-zinc-400">Slippage tolerance (0.5%)</td>
                      </tr>
                      <tr>
                        <td className="px-4 py-3 text-white font-mono">autoDepositToCore</td>
                        <td className="px-4 py-3 text-zinc-400">boolean</td>
                        <td className="px-4 py-3 text-zinc-400">true</td>
                        <td className="px-4 py-3 text-zinc-400">Auto-deposit USDC to HyperCore</td>
                      </tr>
                      <tr>
                        <td className="px-4 py-3 text-white font-mono">onSuccess</td>
                        <td className="px-4 py-3 text-zinc-400">function</td>
                        <td className="px-4 py-3 text-zinc-400">-</td>
                        <td className="px-4 py-3 text-zinc-400">Callback on success</td>
                      </tr>
                      <tr>
                        <td className="px-4 py-3 text-white font-mono">onError</td>
                        <td className="px-4 py-3 text-zinc-400">function</td>
                        <td className="px-4 py-3 text-zinc-400">-</td>
                        <td className="px-4 py-3 text-zinc-400">Callback on error</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold text-white mb-3">Return Values</h3>
                <div className="rounded-xl border border-zinc-800 overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="bg-zinc-900">
                      <tr>
                        <th className="text-left px-4 py-3 text-zinc-400 font-medium">Property</th>
                        <th className="text-left px-4 py-3 text-zinc-400 font-medium">Type</th>
                        <th className="text-left px-4 py-3 text-zinc-400 font-medium">Description</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800">
                      <tr>
                        <td className="px-4 py-3 text-white font-mono">status</td>
                        <td className="px-4 py-3 text-zinc-400">DepositStatus</td>
                        <td className="px-4 py-3 text-zinc-400">'idle' | 'quoting' | 'executing' | 'complete' | 'failed'</td>
                      </tr>
                      <tr>
                        <td className="px-4 py-3 text-white font-mono">route</td>
                        <td className="px-4 py-3 text-zinc-400">Route | null</td>
                        <td className="px-4 py-3 text-zinc-400">LI.FI route object with quote details</td>
                      </tr>
                      <tr>
                        <td className="px-4 py-3 text-white font-mono">steps</td>
                        <td className="px-4 py-3 text-zinc-400">DepositStep[]</td>
                        <td className="px-4 py-3 text-zinc-400">Progress steps with status and tx hashes</td>
                      </tr>
                      <tr>
                        <td className="px-4 py-3 text-white font-mono">error</td>
                        <td className="px-4 py-3 text-zinc-400">string | null</td>
                        <td className="px-4 py-3 text-zinc-400">Error message if failed</td>
                      </tr>
                      <tr>
                        <td className="px-4 py-3 text-white font-mono">isBelowMinimum</td>
                        <td className="px-4 py-3 text-zinc-400">boolean</td>
                        <td className="px-4 py-3 text-zinc-400">True if amount {'<'} 5 USDC minimum</td>
                      </tr>
                      <tr>
                        <td className="px-4 py-3 text-white font-mono">getQuote</td>
                        <td className="px-4 py-3 text-zinc-400">function</td>
                        <td className="px-4 py-3 text-zinc-400">Fetch a bridge quote</td>
                      </tr>
                      <tr>
                        <td className="px-4 py-3 text-white font-mono">execute</td>
                        <td className="px-4 py-3 text-zinc-400">function</td>
                        <td className="px-4 py-3 text-zinc-400">Execute the bridge</td>
                      </tr>
                      <tr>
                        <td className="px-4 py-3 text-white font-mono">reset</td>
                        <td className="px-4 py-3 text-zinc-400">function</td>
                        <td className="px-4 py-3 text-zinc-400">Reset state to idle</td>
                      </tr>
                      <tr>
                        <td className="px-4 py-3 text-white font-mono">retry</td>
                        <td className="px-4 py-3 text-zinc-400">function</td>
                        <td className="px-4 py-3 text-zinc-400">Retry failed operation</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </section>

          {/* Components */}
          <section id="components" className="mb-16">
            <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
              <Layers className="h-6 w-6 text-green-500" />
              Components
            </h2>
            <p className="text-zinc-400 mb-6">
              Reusable UI components for building your own onboarding experience.
            </p>

            <div className="space-y-8">
              {/* ChainSelector */}
              <div className="rounded-xl border border-zinc-800 p-6">
                <h3 className="text-lg font-semibold text-white mb-2">ChainSelector</h3>
                <p className="text-zinc-400 mb-4">
                  A dropdown for selecting the source blockchain. Mobile-optimized with bottom sheet.
                </p>
                <CodeBlock
                  code={`import { ChainSelector } from '@/components/ChainSelector';

<ChainSelector
  chains={chains}
  selectedChain={selectedChain}
  onSelect={setSelectedChain}
  disabled={isLoading}
  label="From Chain"
/>`}
                />
              </div>

              {/* TokenSelector */}
              <div className="rounded-xl border border-zinc-800 p-6">
                <h3 className="text-lg font-semibold text-white mb-2">TokenSelector</h3>
                <p className="text-zinc-400 mb-4">
                  A searchable token selector with popular tokens prioritized.
                </p>
                <CodeBlock
                  code={`import { TokenSelector } from '@/components/TokenSelector';

<TokenSelector
  tokens={tokens}
  selectedToken={selectedToken}
  onSelect={setSelectedToken}
  disabled={!selectedChain}
  isLoading={isLoadingTokens}
  label="Token"
/>`}
                />
              </div>

              {/* QuoteDisplay */}
              <div className="rounded-xl border border-zinc-800 p-6">
                <h3 className="text-lg font-semibold text-white mb-2">QuoteDisplay</h3>
                <p className="text-zinc-400 mb-4">
                  Displays route details including fees, estimated time, and steps.
                </p>
                <CodeBlock
                  code={`import { QuoteDisplay } from '@/components/QuoteDisplay';

<QuoteDisplay
  route={route}
  isLoading={isLoadingQuote}
  error={quoteError}
/>`}
                />
              </div>

              {/* TransactionProgress */}
              <div className="rounded-xl border border-zinc-800 p-6">
                <h3 className="text-lg font-semibold text-white mb-2">TransactionProgress</h3>
                <p className="text-zinc-400 mb-4">
                  Step-by-step transaction progress with status indicators and explorer links.
                </p>
                <CodeBlock
                  code={`import { TransactionProgress } from '@/components/TransactionProgress';

<TransactionProgress
  steps={txSteps}
  currentStep={activeStepIndex}
  isComplete={status === 'complete'}
  error={txError}
  onRetry={handleRetry}
  isRetrying={isRetrying}
/>`}
                />
              </div>
            </div>
          </section>

          {/* API Reference */}
          <section id="api" className="mb-16">
            <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
              <Terminal className="h-6 w-6 text-green-500" />
              API Reference
            </h2>
            <p className="text-zinc-400 mb-6">
              Utility functions for direct integration with Hyperliquid.
            </p>

            <div className="space-y-6">
              {/* depositToHyperCore */}
              <div className="rounded-xl border border-zinc-800 p-6">
                <h3 className="text-lg font-semibold text-white mb-2 font-mono">depositToHyperCore</h3>
                <p className="text-zinc-400 mb-4">
                  Deposit USDC from HyperEVM to HyperCore for trading.
                </p>
                <div className="rounded-lg bg-yellow-500/10 border border-yellow-500/30 p-4 mb-4">
                  <p className="text-sm text-yellow-400">
                    <strong>Warning:</strong> Minimum deposit is 5 USDC. Amounts below this are lost forever.
                  </p>
                </div>
                <CodeBlock
                  code={`import { depositToHyperCore } from '@/lib/bridge2';

const result = await depositToHyperCore({
  walletClient,
  usdcAmount: BigInt(10 * 1e6), // 10 USDC
  userAddress: '0x...',
});

if (result.success) {
  console.log('Deposit tx:', result.txHash);
} else {
  console.error('Failed:', result.error);
}`}
                />
              </div>

              {/* getHyperliquidPerpsBalance */}
              <div className="rounded-xl border border-zinc-800 p-6">
                <h3 className="text-lg font-semibold text-white mb-2 font-mono">getHyperliquidPerpsBalance</h3>
                <p className="text-zinc-400 mb-4">
                  Fetch the user's Hyperliquid perps account balance.
                </p>
                <CodeBlock
                  code={`import { getHyperliquidPerpsBalance } from '@/lib/bridge2';

const balance = await getHyperliquidPerpsBalance('0x...');

if (balance) {
  console.log('Account Value:', balance.accountValue);
  console.log('Withdrawable:', balance.withdrawable);
}`}
                />
              </div>

              {/* getBridgeQuote */}
              <div className="rounded-xl border border-zinc-800 p-6">
                <h3 className="text-lg font-semibold text-white mb-2 font-mono">getBridgeQuote</h3>
                <p className="text-zinc-400 mb-4">
                  Get an optimal bridge route via LI.FI.
                </p>
                <CodeBlock
                  code={`import { getBridgeQuote } from '@/lib/lifi';

const route = await getBridgeQuote({
  fromChainId: 1,
  fromToken: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',
  fromAmount: '1000000000', // 1000 USDC
  fromAddress: '0x...',
  toToken: '0xb88339CB7199b77E23DB6E890353E22632Ba630f', // USDC on HyperEVM
});

console.log('Receive:', route.toAmount);
console.log('Steps:', route.steps.length);`}
                />
              </div>

              {/* Constants */}
              <div className="rounded-xl border border-zinc-800 p-6">
                <h3 className="text-lg font-semibold text-white mb-2">Constants</h3>
                <p className="text-zinc-400 mb-4">
                  Important constants for HyperEVM integration.
                </p>
                <CodeBlock
                  code={`import {
  HYPEREVM_CHAIN_ID,      // 999
  MIN_DEPOSIT_USDC,       // 5
  CONTRACTS,              // { USDC, CORE_DEPOSIT_WALLET, HYPE_SYSTEM }
  DESTINATION_DEX,        // { PERPS: 0, SPOT: 4294967295 }
} from '@/lib/constants';`}
                />
              </div>
            </div>
          </section>

          {/* Footer */}
          <footer className="border-t border-zinc-800 pt-8 mt-16">
            <div className="flex items-center justify-between text-sm text-zinc-500">
              <p>Built for the Hyperliquid Hackathon with LI.FI</p>
              <div className="flex items-center gap-4">
                <a href="https://li.fi" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">
                  LI.FI Docs
                </a>
                <a href="https://hyperliquid.xyz" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">
                  Hyperliquid
                </a>
              </div>
            </div>
          </footer>
        </main>
      </div>
    </div>
  );
}
