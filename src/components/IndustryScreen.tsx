import { useState } from 'react';
import { OnboardingLayout } from './OnboardingLayout';
import { BubbleSelect } from './BubbleSelect';
import { Button } from './ui/button';
import { Building2 } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from './ui/alert-dialog';

interface IndustryScreenProps {
  selectedIndustry: string;
  otherIndustry: string;
  industryDescription: string;
  onSelectIndustry: (industry: string) => void;
  onOtherIndustryChange: (value: string) => void;
  onIndustryDescriptionChange: (value: string) => void;
  onNext: () => void;
  onBack: () => void;
}

const industries = [
  'Fintech',
  'Insurtech',
  'HR Tech',
  'HealthTech',
  'MarTech & SalesTech',
  'Climate Tech',
  'Supply Chain',
  'Infrastructure',
  'Ecommerce',
  'LegalTech',
  'Other'
];

export function IndustryScreen({
  selectedIndustry,
  otherIndustry,
  industryDescription,
  onSelectIndustry,
  onOtherIndustryChange,
  onIndustryDescriptionChange,
  onNext,
  onBack
}: IndustryScreenProps) {
  const [showOtherDialog, setShowOtherDialog] = useState(false);

  const handleIndustrySelect = (industry: string) => {
    if (industry === 'Other') {
      setShowOtherDialog(true);
    } else {
      onSelectIndustry(industry);
    }
  };

  const canProceed = selectedIndustry !== '' && 
    (selectedIndustry !== 'Other' || otherIndustry.trim() !== '');

  return (
    <OnboardingLayout currentStep={1} totalSteps={6}>
      <div className="flex-1 flex flex-col justify-between pt-6 sm:pt-12 max-w-md mx-auto w-full animate-fadeIn min-h-0">
        <div className="space-y-4 sm:space-y-8 min-h-0">
          <div className="w-10 h-10 sm:w-16 sm:h-16 bg-gradient-to-br from-[#1F6FEB] to-[#1557c0] rounded-2xl sm:rounded-3xl flex items-center justify-center shadow-lg shadow-[#1F6FEB]/30 shrink-0">
            <Building2 className="w-5 h-5 sm:w-8 sm:h-8 text-white" />
          </div>

          <div className="space-y-1.5 sm:space-y-3">
            <h1 className="text-[#0F172A] text-2xl sm:text-[40px]" style={{ lineHeight: '1.1' }}>What industry do you work in?</h1>
            <p className="text-[#64748B] text-sm sm:text-lg">
              Help us personalize your experience
            </p>
          </div>

          <BubbleSelect
            options={industries}
            selectedValues={selectedIndustry ? [selectedIndustry] : []}
            onSelect={handleIndustrySelect}
            multiSelect={false}
            showOther={false}
            otherValue={otherIndustry}
            onOtherChange={onOtherIndustryChange}
          />

          {selectedIndustry && selectedIndustry !== 'Other' && (
            <div className="space-y-1.5 animate-fadeIn">
              <label className="text-[13px] sm:text-[15px] font-bold text-[#1F6FEB]">
                Help us provide better insights by describing your industry in your own words
              </label>
              <input
                type="text"
                value={industryDescription}
                onChange={(e) => onIndustryDescriptionChange(e.target.value)}
                placeholder="e.g., B2B SaaS, Healthcare AI, FinTech..."
                className="w-full px-4 py-2.5 sm:px-5 sm:py-3.5 rounded-2xl border-2 border-[#1F6FEB] bg-white text-[#0F172A] outline-none focus:border-[#2DD4BF] focus:ring-2 focus:ring-[#2DD4BF] focus:ring-offset-2 transition-all shadow-sm text-sm sm:text-base"
              />
            </div>
          )}
        </div>

        <div className="pt-4 sm:pt-8 pb-2 sm:pb-4 space-y-2 sm:space-y-3 shrink-0">
          <Button
            onClick={onNext}
            disabled={!canProceed}
            className="w-full h-11 sm:h-14 rounded-full bg-gradient-to-r from-[#2DD4BF] to-[#14B8A6] hover:shadow-lg hover:shadow-[#2DD4BF]/30 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98] text-base sm:text-[22px]"
          >
            Continue
          </Button>
          <Button
            onClick={onBack}
            variant="ghost"
            className="w-full h-9 sm:h-12 rounded-full text-[#64748B] hover:bg-white/50 hover:text-[#2DD4BF] transition-all duration-200 text-sm sm:text-base"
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

      <AlertDialog open={showOtherDialog} onOpenChange={setShowOtherDialog}>
        <AlertDialogContent className="max-w-md rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Coming Soon</AlertDialogTitle>
            <AlertDialogDescription className="text-base">
              We're unfortunately not able to support other industries at this time. Please check back in a couple of weeks or select the closest available industry to your needs.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction 
              onClick={() => setShowOtherDialog(false)}
              className="bg-[#1F6FEB] hover:bg-[#1a5fd4] rounded-xl"
            >
              Got it
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </OnboardingLayout>
  );
}