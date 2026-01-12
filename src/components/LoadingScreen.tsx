import { useState, useEffect } from 'react';
import { OnboardingLayout } from './OnboardingLayout';
import { Progress } from './ui/progress';
import { Zap } from 'lucide-react';

interface LoadingScreenProps {
  onComplete: () => void;
}

const insights = [
  'AI adoption in product management increased 67% in 2024',
  'Top PMs spend 40% of time on user research',
  'Data-driven decisions improve success rates by 3x',
  'Customer feedback loops reduce churn by 25%',
  'Cross-functional collaboration boosts velocity by 45%',
  'Product-led growth companies scale 2x faster'
];

export function LoadingScreen({ onComplete }: LoadingScreenProps) {
  const [progress, setProgress] = useState(0);
  const [currentInsight, setCurrentInsight] = useState(0);

  useEffect(() => {
    // Progress animation
    const progressInterval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(progressInterval);
          setTimeout(onComplete, 500);
          return 100;
        }
        return prev + 2;
      });
    }, 50);

    // Insight rotation
    const insightInterval = setInterval(() => {
      setCurrentInsight((prev) => (prev + 1) % insights.length);
    }, 1500);

    return () => {
      clearInterval(progressInterval);
      clearInterval(insightInterval);
    };
  }, [onComplete]);

  return (
    <OnboardingLayout currentStep={5} totalSteps={5} showProgress={false}>
      <div className="flex-1 flex flex-col items-center justify-center px-4 max-w-md mx-auto w-full">
        <div className="space-y-12 w-full">
          {/* Logo/Brand */}
          <div className="text-center space-y-6">
            <div className="w-20 h-20 bg-gradient-to-br from-[#1F6FEB] via-[#2DD4BF] to-[#FF6B6B] rounded-full flex items-center justify-center shadow-2xl mx-auto animate-pulse">
              <Zap className="w-10 h-10 text-white" />
            </div>
            <div className="space-y-2">
              <h1 className="text-[#1F6FEB]">Newsably</h1>
              <p className="text-[#64748B] text-lg">
                Curating your personalized feed
              </p>
            </div>
          </div>

          {/* Rotating Insight */}
          <div className="min-h-[100px] flex items-center justify-center bg-white rounded-3xl p-6 shadow-lg">
            <p 
              className="text-[#0F172A] text-center transition-opacity duration-300"
              key={currentInsight}
              style={{
                animation: 'fadeIn 0.5s ease-in-out'
              }}
            >
              {insights[currentInsight]}
            </p>
          </div>

          {/* Progress Bar */}
          <div className="space-y-3">
            <Progress 
              value={progress} 
              className="h-2.5 bg-[#E2E8F0]"
            />
            <p className="text-center text-[#64748B]" style={{ fontSize: '14px' }}>
              {Math.round(progress)}%
            </p>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </OnboardingLayout>
  );
}