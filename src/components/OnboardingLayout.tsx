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
    <div
      style={{
        height: '100dvh',
        background: '#F8F9FA',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
      }}
    >
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-[#2DD4BF]/10 to-transparent rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-gradient-to-tr from-[#FF6B6B]/10 to-transparent rounded-full blur-3xl" />
      </div>
      
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          paddingBottom: '0.5rem',
          position: 'relative',
          zIndex: 10,
          minHeight: 0,
          overflowY: 'auto',
        }}
      >
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            width: '100%',
            maxWidth: '28rem',
            paddingLeft: '1rem',
            paddingRight: '1rem',
          }}
        >
          {children}
        </div>
      </div>

      {showProgress && (
        <div
          style={{
            paddingLeft: '1rem',
            paddingRight: '1rem',
            paddingBottom: '0.75rem',
            position: 'relative',
            zIndex: 10,
            flexShrink: 0,
          }}
        >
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
