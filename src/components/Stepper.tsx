'use client';

import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface Step {
  id: string;
  label: string;
  description?: string;
}

interface StepperProps {
  steps: Step[];
  currentStep: number;
  className?: string;
}

export function Stepper({ steps, currentStep, className }: StepperProps) {
  return (
    <div className={cn('w-full', className)}>
      {/* Mobile: Horizontal compact stepper */}
      <div className="flex items-center md:hidden">
        {steps.map((step, index) => {
          const isComplete = index < currentStep;
          const isCurrent = index === currentStep;
          const isPending = index > currentStep;
          const isLast = index === steps.length - 1;

          return (
            <div key={step.id} className={cn('flex items-center', !isLast && 'flex-1')}>
              {/* Step Circle */}
              <div
                className={cn(
                  'flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full text-sm font-medium transition-all',
                  isComplete && 'bg-green-500 text-white',
                  isCurrent && 'bg-green-500/20 text-green-400 ring-2 ring-green-500',
                  isPending && 'bg-zinc-700 text-zinc-500'
                )}
              >
                {isComplete ? <Check className="h-5 w-5" /> : index + 1}
              </div>

              {/* Connector Line - flex-1 to fill remaining space */}
              {!isLast && (
                <div
                  className={cn(
                    'h-0.5 flex-1 mx-2 transition-colors',
                    index < currentStep ? 'bg-green-500' : 'bg-zinc-700'
                  )}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Mobile: Current step label */}
      <div className="mt-3 text-center md:hidden">
        <p className="text-sm font-medium text-white">{steps[currentStep]?.label}</p>
        {steps[currentStep]?.description && (
          <p className="text-xs text-zinc-400 mt-0.5">{steps[currentStep].description}</p>
        )}
      </div>

      {/* Desktop: Vertical stepper */}
      <div className="hidden md:block">
        {steps.map((step, index) => {
          const isComplete = index < currentStep;
          const isCurrent = index === currentStep;
          const isPending = index > currentStep;
          const isLast = index === steps.length - 1;

          return (
            <div key={step.id} className="flex gap-4">
              {/* Step indicator and line */}
              <div className="flex flex-col items-center">
                <div
                  className={cn(
                    'flex h-10 w-10 items-center justify-center rounded-full text-sm font-semibold transition-all',
                    isComplete && 'bg-green-500 text-white',
                    isCurrent && 'bg-green-500/20 text-green-400 ring-2 ring-green-500',
                    isPending && 'bg-zinc-800 text-zinc-500 border border-zinc-700'
                  )}
                >
                  {isComplete ? <Check className="h-5 w-5" /> : index + 1}
                </div>
                {!isLast && (
                  <div
                    className={cn(
                      'w-0.5 flex-1 my-2 min-h-[24px] transition-colors',
                      index < currentStep ? 'bg-green-500' : 'bg-zinc-700'
                    )}
                  />
                )}
              </div>

              {/* Step content */}
              <div className={cn('pb-6', isLast && 'pb-0')}>
                <p
                  className={cn(
                    'font-medium transition-colors',
                    isComplete && 'text-green-400',
                    isCurrent && 'text-white',
                    isPending && 'text-zinc-500'
                  )}
                >
                  {step.label}
                </p>
                {step.description && (
                  <p
                    className={cn(
                      'text-sm mt-0.5 transition-colors',
                      isCurrent ? 'text-zinc-400' : 'text-zinc-500'
                    )}
                  >
                    {step.description}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
