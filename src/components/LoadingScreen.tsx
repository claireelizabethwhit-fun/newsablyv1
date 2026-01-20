import { useState, useEffect, useCallback } from 'react';
import { OnboardingLayout } from './OnboardingLayout';
import { Progress } from './ui/progress';
import { Zap } from 'lucide-react';
import { NewsyExcited } from './NewsyMascot';

interface LoadingScreenProps {
  onComplete: (reportId: number | null) => void;
}

const insights = [
  'AI adoption in product management increased 67% in 2024',
  'Top PMs spend 40% of time on user research',
  'Data-driven decisions improve success rates by 3x',
  'Customer feedback loops reduce churn by 25%',
  'Cross-functional collaboration boosts velocity by 45%',
  'Product-led growth companies scale 2x faster'
];

const MIN_ARTICLES_REQUIRED = 3;
const POLL_INTERVAL_MS = 2000;
const NOTIFICATION_DISPLAY_MS = 2500;

export function LoadingScreen({ onComplete }: LoadingScreenProps) {
  const [progress, setProgress] = useState(0);
  const [currentInsight, setCurrentInsight] = useState(0);
  const [articleCount, setArticleCount] = useState(0);
  const [reportId, setReportId] = useState<number | null>(null);
  const [showNotification, setShowNotification] = useState(false);
  const [isPolling, setIsPolling] = useState(true);

  const pollArticleCount = useCallback(async () => {
    try {
      const response = await fetch('/api/onboarding/article-count', {
        credentials: 'include'
      });
      if (response.ok) {
        const data = await response.json();
        setArticleCount(data.count);
        setReportId(data.reportId);
        return data.count;
      }
    } catch (error) {
      console.error('Error polling article count:', error);
    }
    return 0;
  }, []);

  useEffect(() => {
    if (!isPolling) return;

    let timeoutId: number | undefined;
    let isCancelled = false;

    const poll = async () => {
      try {
        const response = await fetch('/api/onboarding/article-count', {
          credentials: 'include'
        });
        if (response.ok && !isCancelled) {
          const data = await response.json();
          setArticleCount(data.count);
          setReportId(data.reportId);
          
          if (data.count >= MIN_ARTICLES_REQUIRED) {
            setIsPolling(false);
            setProgress(100);
            setShowNotification(true);
            
            timeoutId = window.setTimeout(() => {
              if (!isCancelled) {
                onComplete(data.reportId);
              }
            }, NOTIFICATION_DISPLAY_MS);
          }
        }
      } catch (error) {
        console.error('Error polling article count:', error);
      }
    };

    poll();
    const pollInterval = setInterval(poll, POLL_INTERVAL_MS);

    return () => {
      isCancelled = true;
      clearInterval(pollInterval);
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    };
  }, [isPolling, onComplete]);

  useEffect(() => {
    if (showNotification) return;
    
    const progressInterval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 95) return 95;
        const increment = articleCount > 0 ? 3 : 1;
        return Math.min(prev + increment, 95);
      });
    }, 150);

    return () => clearInterval(progressInterval);
  }, [articleCount, showNotification]);

  useEffect(() => {
    const insightInterval = setInterval(() => {
      setCurrentInsight((prev) => (prev + 1) % insights.length);
    }, 1500);

    return () => clearInterval(insightInterval);
  }, []);

  if (showNotification) {
    return (
      <OnboardingLayout currentStep={5} totalSteps={5} showProgress={false}>
        <div className="flex-1 flex flex-col items-center justify-center px-4 max-w-md mx-auto w-full">
          <div 
            className="flex flex-col items-center space-y-6 animate-notification-float-in"
          >
            <NewsyExcited className="w-40 h-40 animate-bounce-subtle" />
            
            <div className="text-center space-y-2">
              <h1 className="text-3xl font-bold text-[#1F6FEB]">
                You've got news!
              </h1>
              <p className="text-[#64748B] text-lg">
                {articleCount} article{articleCount !== 1 ? 's' : ''} ready for you
              </p>
            </div>
          </div>
        </div>

        <style>{`
          @keyframes notification-float-in {
            0% {
              opacity: 0;
              transform: translateY(40px) scale(0.9);
            }
            60% {
              opacity: 1;
              transform: translateY(-10px) scale(1.02);
            }
            100% {
              opacity: 1;
              transform: translateY(0) scale(1);
            }
          }
          
          @keyframes bounce-subtle {
            0%, 100% {
              transform: translateY(0);
            }
            50% {
              transform: translateY(-8px);
            }
          }
          
          .animate-notification-float-in {
            animation: notification-float-in 0.6s ease-out forwards;
          }
          
          .animate-bounce-subtle {
            animation: bounce-subtle 1s ease-in-out infinite;
          }
        `}</style>
      </OnboardingLayout>
    );
  }

  return (
    <OnboardingLayout currentStep={5} totalSteps={5} showProgress={false}>
      <div className="flex-1 flex flex-col items-center justify-center px-4 max-w-md mx-auto w-full">
        <div className="space-y-12 w-full">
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

          <div className="space-y-3">
            <Progress 
              value={progress} 
              className="h-2.5 bg-[#E2E8F0]"
            />
            <div className="flex justify-between items-center text-sm text-[#64748B]">
              <span>
                {articleCount > 0 
                  ? `Found ${articleCount} article${articleCount !== 1 ? 's' : ''}...` 
                  : 'Searching for articles...'}
              </span>
              <span>{Math.round(progress)}%</span>
            </div>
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
