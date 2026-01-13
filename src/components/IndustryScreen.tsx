import { OnboardingLayout } from './OnboardingLayout';
import { BubbleSelect } from './BubbleSelect';
import { Button } from './ui/button';
import { Building2 } from 'lucide-react';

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
  'SaaS',
  'Fintech',
  'Ecommerce',
  'HealthTech',
  'MarTech',
  'Supply Chain',
  'Climate Tech',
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
  const canProceed = selectedIndustry !== '' && 
    (selectedIndustry !== 'Other' || otherIndustry.trim() !== '');

  return (
    <OnboardingLayout currentStep={1} totalSteps={6}>
      <div className="flex-1 flex flex-col justify-between pt-12 max-w-md mx-auto w-full animate-fadeIn">
        {/* Question Section */}
        <div className="space-y-8">
          {/* Icon */}
          <div className="w-16 h-16 bg-gradient-to-br from-[#1F6FEB] to-[#1557c0] rounded-3xl flex items-center justify-center shadow-lg shadow-[#1F6FEB]/30">
            <Building2 className="w-8 h-8 text-white" />
          </div>

          <div className="space-y-3">
            <h1 className="text-[#0F172A]" style={{ fontSize: '40px', lineHeight: '1.1' }}>What industry do you work in?</h1>
            <p className="text-[#64748B] text-lg">
              Help us personalize your experience
            </p>
          </div>

          <BubbleSelect
            options={industries}
            selectedValues={selectedIndustry ? [selectedIndustry] : []}
            onSelect={onSelectIndustry}
            multiSelect={false}
            showOther={true}
            otherValue={otherIndustry}
            onOtherChange={onOtherIndustryChange}
          />

          {/* Optional Description Field - appears when any industry is selected */}
          {selectedIndustry && selectedIndustry !== 'Other' && (
            <div className="space-y-2 animate-fadeIn">
              <label className="text-[15px] font-bold text-[#1F6FEB]">
                Help us provide better insights by describing your industry in your own words
              </label>
              <input
                type="text"
                value={industryDescription}
                onChange={(e) => onIndustryDescriptionChange(e.target.value)}
                placeholder="e.g., B2B SaaS, Healthcare AI, FinTech..."
                className="w-full px-5 py-3.5 rounded-2xl border-2 border-[#1F6FEB] bg-white text-[#0F172A] outline-none focus:border-[#2DD4BF] focus:ring-2 focus:ring-[#2DD4BF] focus:ring-offset-2 transition-all shadow-sm"
              />
            </div>
          )}
        </div>

        {/* Navigation */}
        <div className="pt-8 pb-4 space-y-3">
          <Button
            onClick={onNext}
            disabled={!canProceed}
            className="w-full h-14 rounded-full bg-gradient-to-r from-[#2DD4BF] to-[#14B8A6] hover:shadow-lg hover:shadow-[#2DD4BF]/30 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98]"
            style={{ fontSize: '22px' }}
          >
            Continue
          </Button>
          <Button
            onClick={onBack}
            variant="ghost"
            className="w-full h-12 rounded-full text-[#64748B] hover:bg-white/50 hover:text-[#2DD4BF] transition-all duration-200"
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