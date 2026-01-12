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

  const handleComplete = () => {
    setCurrentStep('complete');
    // Here you would typically save the onboarding data and navigate to the main app
    console.log('Onboarding complete!', {
      industry: selectedIndustry === 'Other' ? otherIndustry : selectedIndustry,
      industryDescription,
      interests: selectedInterests,
      role: selectedRole,
      geography: selectedGeography,
      name,
      email
    });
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
        onNameChange={setName}
        onEmailChange={setEmail}
        onNext={() => setCurrentStep('loading')}
        onBack={() => setCurrentStep('geography')}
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