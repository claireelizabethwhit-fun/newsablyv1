import { ReactNode } from 'react';
import { Progress } from './ui/progress';

interface OnboardingLayoutProps {
  children: ReactNode;
  currentStep: number;
  totalSteps: number;
  showProgress?: boolean;
}

export function OnboardingLayout({ 
  children, 
  currentStep, 
  totalSteps,
  showProgress = true 
}: OnboardingLayoutProps) {
  const progressValue = (currentStep / totalSteps) * 100;

  return (
    <div className="h-[100dvh] bg-[#F8F9FA] flex flex-col relative">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-[#2DD4BF]/10 to-transparent rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-gradient-to-tr from-[#FF6B6B]/10 to-transparent rounded-full blur-3xl" />
      </div>
      
      <div
        className="flex-1 flex flex-col pb-2 relative z-10 min-h-0 overflow-y-auto"
        style={{ alignItems: 'center' }}
      >
        <div
          className="flex-1 flex flex-col"
          style={{ width: '100%', maxWidth: '28rem', paddingLeft: '1rem', paddingRight: '1rem' }}
        >
          {children}
        </div>
      </div>

      {showProgress && (
        <div className="px-4 lg:px-5 pb-3 sm:pb-4 relative z-10 shrink-0">
          <div style={{ maxWidth: '28rem', marginLeft: 'auto', marginRight: 'auto', width: '100%' }}>
            <Progress 
              value={progressValue} 
              className="h-1.5 bg-[#E2E8F0]"
            />
            <div className="flex justify-between items-center mt-1.5 text-xs sm:text-sm text-[#64748B]">
              <span>Step {currentStep} of {totalSteps}</span>
              <span>{Math.round(progressValue)}%</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
