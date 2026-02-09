import { OnboardingLayout } from './OnboardingLayout';
import { BubbleSelect } from './BubbleSelect';
import { Button } from './ui/button';
import { Globe } from 'lucide-react';

interface GeographyScreenProps {
  selectedGeography: string;
  onSelectGeography: (geography: string) => void;
  onNext: () => void;
  onBack: () => void;
}

const geographies = [
  'Global',
  'United Kingdom',
  'Europe',
  'North America',
  'Asia-Pacific (APAC)',
  'Latin America (LatAm)',
  'Africa'
];

export function GeographyScreen({
  selectedGeography,
  onSelectGeography,
  onNext,
  onBack
}: GeographyScreenProps) {
  const canProceed = selectedGeography !== '';

  return (
    <OnboardingLayout currentStep={4} totalSteps={6}>
      <div className="flex-1 flex flex-col justify-between pt-6 sm:pt-12 max-w-md mx-auto w-full animate-fadeIn min-h-0">
        <div className="space-y-4 sm:space-y-8 min-h-0">
          <div className="w-10 h-10 sm:w-16 sm:h-16 bg-gradient-to-br from-[#1F6FEB] to-[#1557C0] rounded-2xl sm:rounded-3xl flex items-center justify-center shadow-lg shadow-[#1F6FEB]/30 shrink-0">
            <Globe className="w-5 h-5 sm:w-8 sm:h-8 text-white" />
          </div>

          <div className="space-y-1.5 sm:space-y-3">
            <h1 className="text-[#0F172A] text-2xl sm:text-[40px]" style={{ lineHeight: '1.1' }}>Lastly, where should we focus?</h1>
            <p className="text-[#64748B] text-sm sm:text-lg">
              We'll prioritize news and insights from your region
            </p>
          </div>

          <BubbleSelect
            options={geographies}
            selectedValues={selectedGeography ? [selectedGeography] : []}
            onSelect={onSelectGeography}
            multiSelect={false}
          />
        </div>

        <div className="pt-4 sm:pt-8 pb-2 sm:pb-4 space-y-2 sm:space-y-3 shrink-0">
          <Button
            onClick={onNext}
            disabled={!canProceed}
            className="w-full h-11 sm:h-14 rounded-full bg-gradient-to-r from-[#1F6FEB] to-[#1557C0] hover:shadow-lg hover:shadow-[#1F6FEB]/30 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98] text-base sm:text-[22px]"
          >
            Continue
          </Button>
          <Button
            onClick={onBack}
            variant="ghost"
            className="w-full h-9 sm:h-12 rounded-full text-[#64748B] hover:bg-white/50 hover:text-[#1F6FEB] transition-all duration-200 text-sm sm:text-base"
          >
            Back
          </Button>
        </div>
      </div>

      <style>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-fadeIn {
          animation: fadeIn 0.5s ease-out;
        }
      `}</style>
    </OnboardingLayout>
  );
}