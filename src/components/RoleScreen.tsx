import { OnboardingLayout } from './OnboardingLayout';
import { BubbleSelect } from './BubbleSelect';
import { Button } from './ui/button';
import { Briefcase } from 'lucide-react';

interface RoleScreenProps {
  selectedRole: string;
  onSelectRole: (role: string) => void;
  onNext: () => void;
  onBack: () => void;
}

const roles = [
  'Entry Level',
  'Intermediate',
  'Senior',
  'Manager/Lead',
  'Executive/Director'
];

export function RoleScreen({
  selectedRole,
  onSelectRole,
  onNext,
  onBack
}: RoleScreenProps) {
  const canProceed = selectedRole !== '';

  return (
    <OnboardingLayout currentStep={3} totalSteps={6}>
      <div className="flex-1 flex flex-col justify-between pt-12 max-w-md mx-auto w-full animate-fadeIn">
        {/* Question Section */}
        <div className="space-y-8">
          {/* Icon */}
          <div className="w-16 h-16 bg-gradient-to-br from-[#FF6B6B] to-[#EE5A52] rounded-3xl flex items-center justify-center shadow-lg shadow-[#FF6B6B]/30">
            <Briefcase className="w-8 h-8 text-white" />
          </div>

          <div className="space-y-3">
            <h1 className="text-[#0F172A]" style={{ fontSize: '40px', lineHeight: '1.1' }}>What is your role?</h1>
            <p className="text-[#64748B] text-lg">
              This helps us tailor content to your seniority level
            </p>
          </div>

          <BubbleSelect
            options={roles}
            selectedValues={selectedRole ? [selectedRole] : []}
            onSelect={onSelectRole}
            multiSelect={false}
          />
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