'use client';

import { useState, useEffect, useRef } from 'react';
import { ChevronDown, Check, X, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Token } from '@lifi/sdk';
import { getHyperEvmTokens } from '@/lib/lifi';

interface DestinationTokenSelectorProps {
  selectedToken: Token | null;
  onSelect: (token: Token) => void;
  disabled?: boolean;
  label?: string;
}

export function DestinationTokenSelector({
  selectedToken,
  onSelect,
  disabled = false,
  label = 'Receive Token',
}: DestinationTokenSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [tokens, setTokens] = useState<Token[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Load HyperEVM tokens on mount
  useEffect(() => {
    async function loadTokens() {
      setIsLoading(true);
      setError(null);
      try {
        const hyperTokens = await getHyperEvmTokens();
        setTokens(hyperTokens);

        // Auto-select USDC if available and nothing selected
        if (!selectedToken && hyperTokens.length > 0) {
          const usdc = hyperTokens.find(
            (t) => t.symbol.toUpperCase() === 'USDC' || t.symbol.toUpperCase() === 'USDC.E'
          );
          if (usdc) {
            onSelect(usdc);
          } else {
            onSelect(hyperTokens[0]);
          }
        }
      } catch (err) {
        setError('Failed to load tokens');
        console.error('Error loading HyperEVM tokens:', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadTokens();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Close on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Prevent body scroll when modal open on mobile
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  // Sort tokens: USDC/HYPE first, then alphabetically
  const sortedTokens = [...tokens].sort((a, b) => {
    const priority = ['USDC', 'USDC.E', 'HYPE', 'WHYPE', 'WETH', 'ETH'];
    const aIndex = priority.findIndex((p) => a.symbol.toUpperCase().includes(p));
    const bIndex = priority.findIndex((p) => b.symbol.toUpperCase().includes(p));

    if (aIndex !== -1 && bIndex === -1) return -1;
    if (aIndex === -1 && bIndex !== -1) return 1;
    if (aIndex !== -1 && bIndex !== -1) return aIndex - bIndex;
    return a.symbol.localeCompare(b.symbol);
  });

  if (error) {
    return (
      <div className="space-y-2">
        <label className="text-sm font-medium text-zinc-400">{label}</label>
        <div className="flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3.5 text-red-400">
          <AlertCircle className="h-5 w-5" />
          <span>{error}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="relative space-y-2" ref={dropdownRef}>
      <label className="text-sm font-medium text-zinc-400">{label}</label>
      <button
        type="button"
        onClick={() => !disabled && !isLoading && setIsOpen(!isOpen)}
        disabled={disabled || isLoading}
        className={cn(
          'flex w-full items-center justify-between rounded-xl border border-zinc-700 bg-zinc-800/50 px-4 py-3.5 text-left transition-all',
          'min-h-[52px] touch-manipulation',
          (disabled || isLoading)
            ? 'cursor-not-allowed opacity-50'
            : 'hover:border-zinc-600 hover:bg-zinc-800 active:scale-[0.98]',
          isOpen && 'border-green-500 ring-1 ring-green-500/20'
        )}
      >
        {isLoading ? (
          <span className="text-zinc-400">Loading tokens...</span>
        ) : selectedToken ? (
          <div className="flex items-center gap-3">
            {selectedToken.logoURI ? (
              <img
                src={selectedToken.logoURI}
                alt={selectedToken.symbol}
                className="h-7 w-7 rounded-full"
              />
            ) : (
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-green-500/20 text-xs font-medium text-green-400">
                {selectedToken.symbol.slice(0, 2)}
              </div>
            )}
            <div>
              <span className="font-medium text-white">{selectedToken.symbol}</span>
              <span className="ml-2 text-sm text-zinc-400 hidden sm:inline">
                on HyperEVM
              </span>
            </div>
          </div>
        ) : (
          <span className="text-zinc-400">Select destination token</span>
        )}
        <ChevronDown
          className={cn(
            'h-5 w-5 text-zinc-400 transition-transform',
            isOpen && 'rotate-180'
          )}
        />
      </button>

      {/* Dropdown */}
      {isOpen && (
        <>
          {/* Backdrop for mobile */}
          <div
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm md:hidden"
            onClick={() => setIsOpen(false)}
          />

          <div
            className={cn(
              'z-50 rounded-t-2xl md:rounded-xl border border-zinc-700 bg-zinc-900 shadow-xl',
              'fixed inset-x-0 bottom-0 md:relative md:inset-auto',
              'md:absolute md:left-0 md:right-0 md:mt-2',
              'animate-in slide-in-from-bottom md:slide-in-from-top-2 duration-200'
            )}
          >
            {/* Mobile header */}
            <div className="flex items-center justify-between border-b border-zinc-700 p-4 md:hidden">
              <h3 className="text-lg font-semibold text-white">Select Destination Token</h3>
              <button
                onClick={() => setIsOpen(false)}
                className="rounded-full p-2 hover:bg-zinc-800 active:bg-zinc-700"
              >
                <X className="h-5 w-5 text-zinc-400" />
              </button>
            </div>

            <div className="max-h-[50vh] md:max-h-64 overflow-y-auto py-2 pb-safe">
              {sortedTokens.length === 0 ? (
                <div className="px-4 py-6 text-center text-zinc-400">
                  No tokens available on HyperEVM
                </div>
              ) : (
                sortedTokens.map((token) => (
                  <button
                    key={`${token.chainId}-${token.address}`}
                    type="button"
                    onClick={() => {
                      onSelect(token);
                      setIsOpen(false);
                    }}
                    className={cn(
                      'flex w-full items-center gap-3 px-4 py-3.5 md:py-2.5 text-left transition-colors',
                      'touch-manipulation active:bg-zinc-700',
                      'hover:bg-zinc-800',
                      selectedToken?.address === token.address && 'bg-zinc-800'
                    )}
                  >
                    {token.logoURI ? (
                      <img
                        src={token.logoURI}
                        alt={token.symbol}
                        className="h-10 w-10 md:h-8 md:w-8 rounded-full"
                      />
                    ) : (
                      <div className="flex h-10 w-10 md:h-8 md:w-8 items-center justify-center rounded-full bg-zinc-700 text-xs font-medium text-white">
                        {token.symbol.slice(0, 2)}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-white">{token.symbol}</div>
                      <div className="text-sm text-zinc-400 truncate">{token.name}</div>
                    </div>
                    {selectedToken?.address === token.address && (
                      <Check className="h-5 w-5 text-green-500 flex-shrink-0" />
                    )}
                  </button>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
