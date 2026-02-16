import { useState, useEffect } from 'react';
import { IndustryScreen } from './IndustryScreen';
import { InterestsScreen } from './InterestsScreen';
import { RoleScreen } from './RoleScreen';
import { GeographyScreen } from './GeographyScreen';
import { OnboardingLayout } from './OnboardingLayout';
import { Button } from './ui/button';
import { CheckCircle2, AlertTriangle } from 'lucide-react';

type UpdateStep = 'industry' | 'interests' | 'role' | 'geography' | 'confirm';

interface DailyRunsInfo {
  count: number;
  maxDaily: number;
  remaining: number;
  canRun: boolean;
}

interface PreferencesUpdateFlowProps {
  onComplete: () => void;
  onCancel: () => void;
}

interface UserProfile {
  industry: string;
  industryDefinition: string;
  subtopics: string[];
  roleLevel: string;
  geography: string;
}

export function PreferencesUpdateFlow({ onComplete, onCancel }: PreferencesUpdateFlowProps) {
  const [currentStep, setCurrentStep] = useState<UpdateStep>('industry');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [showWarning, setShowWarning] = useState(false);
  const [dailyRunsInfo, setDailyRunsInfo] = useState<DailyRunsInfo | null>(null);

  const [selectedIndustry, setSelectedIndustry] = useState('');
  const [otherIndustry, setOtherIndustry] = useState('');
  const [industryDescription, setIndustryDescription] = useState('');
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const [selectedRole, setSelectedRole] = useState('');
  const [selectedGeography, setSelectedGeography] = useState('');
  const [interestsExpanded, setInterestsExpanded] = useState(false);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await fetch('/api/profile', {
          credentials: 'include'
        });
        if (response.ok) {
          const profile: UserProfile = await response.json();
          const industries = ['Fintech', 'Insurtech', 'HR Tech', 'HealthTech', 'MarTech & SalesTech', 'Climate Tech', 'Supply Chain', 'Infrastructure', 'Ecommerce', 'LegalTech', 'Other'];
          
          if (industries.includes(profile.industry)) {
            setSelectedIndustry(profile.industry);
          } else if (profile.industry) {
            setSelectedIndustry('Other');
            setOtherIndustry(profile.industry);
          }
          
          setIndustryDescription(profile.industryDefinition || '');
          setSelectedInterests(profile.subtopics || []);
          setSelectedRole(profile.roleLevel || '');
          setSelectedGeography(profile.geography || '');
        }
      } catch (err) {
        console.error('Failed to fetch profile:', err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchProfile();
  }, []);

  const handleSelectIndustry = (industry: string) => {
    setSelectedIndustry(industry);
    if (industry !== 'Other') {
      setOtherIndustry('');
    }
    if (industry !== selectedIndustry) {
      setIndustryDescription('');
    }
  };

  const handleSelectInterest = (interest: string) => {
    setSelectedInterests(prev => 
      prev.includes(interest)
        ? prev.filter(i => i !== interest)
        : [...prev, interest]
    );
  };

  const checkDailyLimitAndProceed = async () => {
    setIsSubmitting(true);
    setError('');
    
    try {
      const runsResponse = await fetch('/api/jobs/daily-runs-count', {
        credentials: 'include'
      });
      
      if (!runsResponse.ok) {
        await savePreferences();
        return;
      }
      
      const runsInfo: DailyRunsInfo = await runsResponse.json();
      setDailyRunsInfo(runsInfo);
      
      if (!runsInfo.canRun) {
        setError(`You've reached the daily limit of ${runsInfo.maxDaily} preference updates. Please try again tomorrow.`);
        setIsSubmitting(false);
        return;
      }
      
      if (runsInfo.count > 0) {
        setShowWarning(true);
        setIsSubmitting(false);
        return;
      }
      
      await savePreferences();
    } catch (err) {
      await savePreferences();
    }
  };

  const savePreferences = async () => {
    setIsSubmitting(true);
    setShowWarning(false);
    setError('');
    
    try {
      const response = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          industry: selectedIndustry === 'Other' ? otherIndustry : selectedIndustry,
          industryDefinition: industryDescription,
          subtopics: selectedInterests,
          roleLevel: selectedRole,
          geography: selectedGeography,
        }),
      });
      
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || 'Failed to update preferences');
      }
      
      onComplete();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update preferences');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmUpdate = async () => {
    await checkDailyLimitAndProceed();
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-[#1F6FEB] border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (currentStep === 'industry') {
    return (
      <IndustryScreen
        selectedIndustry={selectedIndustry}
        otherIndustry={otherIndustry}
        industryDescription={industryDescription}
        onSelectIndustry={handleSelectIndustry}
        onOtherIndustryChange={setOtherIndustry}
        onIndustryDescriptionChange={setIndustryDescription}
        onNext={() => setCurrentStep('interests')}
        onBack={onCancel}
      />
    );
  }

  if (currentStep === 'interests') {
    return (
      <InterestsScreen
        selectedInterests={selectedInterests}
        onSelectInterest={handleSelectInterest}
        onNext={() => setCurrentStep('role')}
        onBack={() => setCurrentStep('industry')}
      />
    );
  }

  if (currentStep === 'role') {
    return (
      <RoleScreen
        selectedRole={selectedRole}
        onSelectRole={setSelectedRole}
        onNext={() => setCurrentStep('geography')}
        onBack={() => setCurrentStep('interests')}
      />
    );
  }

  if (currentStep === 'geography') {
    return (
      <GeographyScreen
        selectedGeography={selectedGeography}
        onSelectGeography={setSelectedGeography}
        onNext={() => setCurrentStep('confirm')}
        onBack={() => setCurrentStep('role')}
      />
    );
  }

  return (
    <OnboardingLayout currentStep={5} totalSteps={5}>
      <div className="flex-1 flex flex-col pt-12 max-w-md mx-auto w-full animate-fadeIn">
        <div className="space-y-8">
          <div className="w-16 h-16 bg-gradient-to-br from-[#2DD4BF] to-[#14B8A6] rounded-3xl flex items-center justify-center shadow-lg shadow-[#2DD4BF]/30">
            <CheckCircle2 className="w-8 h-8 text-white" />
          </div>

          <div className="space-y-3">
            <h1 className="text-[#0F172A]" style={{ fontSize: '40px', lineHeight: '1.1', fontWeight: 700 }}>Confirm your updates</h1>
            <p className="text-[#64748B] text-lg">
              Review your new preferences before saving
            </p>
          </div>

          <div className="space-y-4 bg-white rounded-2xl p-6 shadow-sm">
            <div className="flex justify-between items-center py-2 border-b border-[#E2E8F0]">
              <span className="text-[#64748B]">Industry</span>
              <span className="text-[#0F172A] font-medium">
                {selectedIndustry === 'Other' ? otherIndustry : selectedIndustry}
              </span>
            </div>
            {industryDescription && (
              <div className="flex justify-between items-center py-2 border-b border-[#E2E8F0]">
                <span className="text-[#64748B]">Description</span>
                <span className="text-[#0F172A] font-medium text-right max-w-[200px] truncate">
                  {industryDescription}
                </span>
              </div>
            )}
            <div className="flex justify-between items-start py-2 border-b border-[#E2E8F0] gap-4">
              <span className="text-[#64748B] shrink-0">Interests</span>
              <div className="text-right text-sm">
                {interestsExpanded ? (
                  <>
                    {selectedInterests.map((interest, i) => (
                      <span key={interest} className="text-[#0F172A] font-medium">
                        {interest}{i < selectedInterests.length - 1 ? ', ' : ''}
                      </span>
                    ))}
                    <span>,&nbsp;</span>
                    <button 
                      onClick={() => setInterestsExpanded(false)}
                      className="text-[#2DD4BF] hover:text-[#14B8A6] cursor-pointer"
                    >
                      show less
                    </button>
                  </>
                ) : (
                  <>
                    {selectedInterests.slice(0, 2).map((interest, i) => (
                      <span key={interest} className="text-[#0F172A] font-medium">
                        {interest}{i < Math.min(selectedInterests.length, 2) - 1 ? ', ' : ''}
                      </span>
                    ))}
                    {selectedInterests.length > 2 && (
                      <>
                        <span>,&nbsp;</span>
                        <button 
                          onClick={() => setInterestsExpanded(true)}
                          className="text-[#2DD4BF] hover:text-[#14B8A6] cursor-pointer"
                        >
                          +{selectedInterests.length - 2} more
                        </button>
                      </>
                    )}
                  </>
                )}
              </div>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-[#E2E8F0]">
              <span className="text-[#64748B]">Role Level</span>
              <span className="text-[#0F172A] font-medium">{selectedRole}</span>
            </div>
            <div className="flex justify-between items-center py-2">
              <span className="text-[#64748B]">Geography</span>
              <span className="text-[#0F172A] font-medium">{selectedGeography}</span>
            </div>
          </div>

          {error && (
            <div className="text-red-500 text-sm bg-red-50 p-3 rounded-xl">
              {error}
            </div>
          )}
        </div>

        <div style={{ marginTop: 'auto', paddingTop: '2rem', paddingBottom: '1rem' }} className="space-y-3">
          <Button
            onClick={handleConfirmUpdate}
            disabled={isSubmitting}
            className="w-full h-14 rounded-full bg-gradient-to-r from-[#2DD4BF] to-[#14B8A6] hover:shadow-lg hover:shadow-[#2DD4BF]/30 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98]"
            style={{ fontSize: '22px' }}
          >
            {isSubmitting ? 'Saving...' : 'Confirm Updates'}
          </Button>

        {showWarning && dailyRunsInfo && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-xl animate-fadeIn">
              <div className="flex items-start gap-4 mb-4">
                <div className="w-12 h-12 bg-amber-100 rounded-full flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-6 h-6 text-amber-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-[#0F172A] mb-1">Update Again?</h3>
                  <p className="text-[#64748B] text-sm">
                    You've already updated your preferences {dailyRunsInfo.count} {dailyRunsInfo.count === 1 ? 'time' : 'times'} today. 
                    You have {dailyRunsInfo.remaining} {dailyRunsInfo.remaining === 1 ? 'update' : 'updates'} remaining for today.
                  </p>
                </div>
              </div>
              <div className="flex gap-3">
                <Button
                  onClick={() => setShowWarning(false)}
                  variant="outline"
                  className="flex-1 h-11 rounded-full border-[#E2E8F0]"
                >
                  Cancel
                </Button>
                <Button
                  onClick={savePreferences}
                  disabled={isSubmitting}
                  className="flex-1 h-11 rounded-full bg-gradient-to-r from-[#2DD4BF] to-[#14B8A6]"
                >
                  {isSubmitting ? 'Saving...' : 'Continue'}
                </Button>
              </div>
            </div>
          </div>
        )}
          <Button
            onClick={() => setCurrentStep('geography')}
            variant="ghost"
            className="w-full h-12 rounded-full text-[#64748B] hover:bg-white/50 hover:text-[#2DD4BF] transition-all duration-200"
          >
            Back
          </Button>
          <Button
            onClick={onCancel}
            variant="ghost"
            className="w-full h-10 rounded-full text-[#FF6B6B] hover:bg-red-50 transition-all duration-200"
          >
            Cancel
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
          animation: fadeIn 0.4s ease-out forwards;
        }
      `}</style>
    </OnboardingLayout>
  );
}
