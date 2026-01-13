import { useState } from 'react';
import { IndustryScreen } from './components/IndustryScreen';
import { InterestsScreen } from './components/InterestsScreen';
import { RoleScreen } from './components/RoleScreen';
import { GeographyScreen } from './components/GeographyScreen';
import { DetailsScreen } from './components/DetailsScreen';
import { LoadingScreen } from './components/LoadingScreen';
import { ReportScreen } from './components/ReportScreen';

type OnboardingStep = 'industry' | 'interests' | 'role' | 'geography' | 'details' | 'loading' | 'complete';

export default function App() {
  const [currentStep, setCurrentStep] = useState<OnboardingStep>('industry');
  
  // Form state
  const [selectedIndustry, setSelectedIndustry] = useState('');
  const [otherIndustry, setOtherIndustry] = useState('');
  const [industryDescription, setIndustryDescription] = useState('');
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const [selectedRole, setSelectedRole] = useState('');
  const [selectedGeography, setSelectedGeography] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const handleSelectIndustry = (industry: string) => {
    setSelectedIndustry(industry);
    if (industry !== 'Other') {
      setOtherIndustry('');
    }
    // Clear description when changing industries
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

  const handleSelectRole = (role: string) => {
    setSelectedRole(role);
  };

  const handleSelectGeography = (geography: string) => {
    setSelectedGeography(geography);
  };

  const handleCreateAccount = async () => {
    setIsSubmitting(true);
    setSubmitError('');
    
    try {
      const response = await fetch('/api/onboarding/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          password,
          name,
          industry: selectedIndustry === 'Other' ? otherIndustry : selectedIndustry,
          industryDefinition: industryDescription,
          subtopics: selectedInterests,
          roleLevel: selectedRole,
          geography: selectedGeography,
        }),
      });
      
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || 'Failed to create account');
      }
      
      // Success - move to loading screen
      setCurrentStep('loading');
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Failed to create account');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleComplete = () => {
    setCurrentStep('complete');
  };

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
        onSelectRole={handleSelectRole}
        onNext={() => setCurrentStep('geography')}
        onBack={() => setCurrentStep('interests')}
      />
    );
  }

  if (currentStep === 'geography') {
    return (
      <GeographyScreen
        selectedGeography={selectedGeography}
        onSelectGeography={handleSelectGeography}
        onNext={() => setCurrentStep('details')}
        onBack={() => setCurrentStep('role')}
      />
    );
  }

  if (currentStep === 'details') {
    return (
      <DetailsScreen
        name={name}
        email={email}
        password={password}
        confirmPassword={confirmPassword}
        onNameChange={setName}
        onEmailChange={setEmail}
        onPasswordChange={setPassword}
        onConfirmPasswordChange={setConfirmPassword}
        onNext={handleCreateAccount}
        onBack={() => setCurrentStep('geography')}
        isSubmitting={isSubmitting}
        error={submitError}
      />
    );
  }

  if (currentStep === 'loading') {
    return <LoadingScreen onComplete={handleComplete} />;
  }

  // Complete state - placeholder for now
  return (
    <ReportScreen />
  );
}