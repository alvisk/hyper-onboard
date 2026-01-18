'use client';

import { useState, useEffect, useRef } from 'react';
import { ChevronDown, Check, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ExtendedChain } from '@lifi/sdk';

interface ChainSelectorProps {
  chains: ExtendedChain[];
  selectedChain: ExtendedChain | null;
  onSelect: (chain: ExtendedChain) => void;
  disabled?: boolean;
  label?: string;
}

export function ChainSelector({
  chains,
  selectedChain,
  onSelect,
  disabled = false,
  label = 'From Chain',
}: ChainSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close on click outside (desktop)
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

  return (
    <div className="relative space-y-2" ref={dropdownRef}>
      <label className="text-sm font-medium text-zinc-400">{label}</label>
      <button
        type="button"
        onClick={() => !disabled && setIsOpen(!isOpen)}
        disabled={disabled}
        className={cn(
          'flex w-full items-center justify-between rounded-xl border border-zinc-700 bg-zinc-800/50 px-4 py-3.5 text-left transition-all',
          'min-h-[52px] touch-manipulation', // Better touch targets
          disabled ? 'cursor-not-allowed opacity-50' : 'hover:border-zinc-600 hover:bg-zinc-800 active:scale-[0.98]',
          isOpen && 'border-green-500 ring-1 ring-green-500/20'
        )}
      >
        {selectedChain ? (
          <div className="flex items-center gap-3">
            {selectedChain.logoURI && (
              <img
                src={selectedChain.logoURI}
                alt={selectedChain.name}
                className="h-7 w-7 rounded-full"
              />
            )}
            <span className="font-medium text-white">{selectedChain.name}</span>
          </div>
        ) : (
          <span className="text-zinc-400">Select a chain</span>
        )}
        <ChevronDown
          className={cn(
            'h-5 w-5 text-zinc-400 transition-transform',
            isOpen && 'rotate-180'
          )}
        />
      </button>

      {/* Mobile: Bottom Sheet, Desktop: Dropdown */}
      {isOpen && (
        <>
          {/* Backdrop for mobile */}
          <div 
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm md:hidden"
            onClick={() => setIsOpen(false)}
          />
          
          {/* Bottom Sheet (mobile) / Dropdown (desktop) */}
          <div className={cn(
            'z-50 rounded-t-2xl md:rounded-xl border border-zinc-700 bg-zinc-900 shadow-xl',
            // Mobile: bottom sheet
            'fixed inset-x-0 bottom-0 md:relative md:inset-auto',
            'md:absolute md:left-0 md:right-0 md:mt-2',
            'animate-in slide-in-from-bottom md:slide-in-from-top-2 duration-200'
          )}>
            {/* Mobile header */}
            <div className="flex items-center justify-between border-b border-zinc-700 p-4 md:hidden">
              <h3 className="text-lg font-semibold text-white">Select Chain</h3>
              <button
                onClick={() => setIsOpen(false)}
                className="rounded-full p-2 hover:bg-zinc-800 active:bg-zinc-700"
              >
                <X className="h-5 w-5 text-zinc-400" />
              </button>
            </div>
            
            <div className="max-h-[60vh] md:max-h-64 overflow-y-auto py-2 pb-safe">
              {chains.map((chain) => (
                <button
                  key={chain.id}
                  type="button"
                  onClick={() => {
                    onSelect(chain);
                    setIsOpen(false);
                  }}
                  className={cn(
                    'flex w-full items-center gap-3 px-4 py-3.5 md:py-2.5 text-left transition-colors',
                    'touch-manipulation active:bg-zinc-700',
                    'hover:bg-zinc-800',
                    selectedChain?.id === chain.id && 'bg-zinc-800'
                  )}
                >
                  {chain.logoURI && (
                    <img
                      src={chain.logoURI}
                      alt={chain.name}
                      className="h-8 w-8 md:h-6 md:w-6 rounded-full"
                    />
                  )}
                  <span className="flex-1 font-medium text-white">{chain.name}</span>
                  {selectedChain?.id === chain.id && (
                    <Check className="h-5 w-5 text-green-500" />
                  )}
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
