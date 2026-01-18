import { Header } from '@/components/Header';
import { OnboardingCard } from '@/components/OnboardingCard';

export default function Home() {
  return (
    <div className="min-h-screen bg-zinc-950">
      <Header />

      {/* Background gradient - smaller on mobile */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-1/2 left-1/2 h-[600px] w-[600px] sm:h-[1000px] sm:w-[1000px] -translate-x-1/2 rounded-full bg-green-500/5 blur-3xl" />
        <div className="absolute top-1/4 right-0 h-[400px] w-[400px] sm:h-[600px] sm:w-[600px] rounded-full bg-blue-500/5 blur-3xl" />
      </div>

      {/* Main content - more compact padding on mobile */}
      <main className="relative flex min-h-screen flex-col items-center px-3 sm:px-4 pt-16 sm:pt-20 pb-6 sm:pb-8">
        <div className="flex-1 flex items-center justify-center w-full">
          <OnboardingCard />
        </div>

        {/* Features - hidden on small mobile, compact on larger mobile */}
        <div className="hidden sm:grid mt-8 md:mt-12 max-w-4xl grid-cols-3 gap-2 md:gap-4 w-full">
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/30 p-3 md:p-4 backdrop-blur">
            <h3 className="font-semibold text-white text-sm md:text-base">Any Chain → HyperEVM</h3>
            <p className="mt-1 text-xs md:text-sm text-zinc-400 hidden md:block">
              Bridge from Ethereum, Arbitrum, Base, Polygon, and more
            </p>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/30 p-3 md:p-4 backdrop-blur">
            <h3 className="font-semibold text-white text-sm md:text-base">Best Routes</h3>
            <p className="mt-1 text-xs md:text-sm text-zinc-400 hidden md:block">
              LI.FI finds optimal routes across DEXs and bridges
            </p>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/30 p-3 md:p-4 backdrop-blur">
            <h3 className="font-semibold text-white text-sm md:text-base">Start Trading</h3>
            <p className="mt-1 text-xs md:text-sm text-zinc-400 hidden md:block">
              Auto-deposit to HyperCore for instant trading access
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
