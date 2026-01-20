import { useState, useEffect } from 'react';
import { LoginScreen } from './components/LoginScreen';
import { IndustryScreen } from './components/IndustryScreen';
import { InterestsScreen } from './components/InterestsScreen';
import { RoleScreen } from './components/RoleScreen';
import { GeographyScreen } from './components/GeographyScreen';
import { DetailsScreen } from './components/DetailsScreen';
import { LoadingScreen } from './components/LoadingScreen';
import { ReportScreen } from './components/ReportScreen';
import { ResetPasswordScreen } from './components/ResetPasswordScreen';

type AppStep = 'login' | 'industry' | 'interests' | 'role' | 'geography' | 'details' | 'loading' | 'complete' | 'reset-password';

export default function App() {
  const [currentStep, setCurrentStep] = useState<AppStep>('login');
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [loginError, setLoginError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [resetToken, setResetToken] = useState<string | null>(null);
  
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
  const [onboardingReportId, setOnboardingReportId] = useState<number | null>(null);

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get('token');
    const path = window.location.pathname;
    
    if (path === '/reset-password' && token) {
      setResetToken(token);
      setCurrentStep('reset-password');
      setIsCheckingAuth(false);
      return;
    }
    
    const checkAuth = async () => {
      try {
        const response = await fetch('/api/auth/me');
        if (response.ok) {
          setCurrentStep('complete');
        }
      } catch (error) {
        console.error('Auth check failed:', error);
      } finally {
        setIsCheckingAuth(false);
      }
    };
    checkAuth();
  }, []);

  const handleLogin = async (email: string, password: string) => {
    setIsLoggingIn(true);
    setLoginError('');
    
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || 'Invalid email or password');
      }
      
      setCurrentStep('complete');
    } catch (error) {
      setLoginError(error instanceof Error ? error.message : 'Login failed');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleTryFree = () => {
    setCurrentStep('industry');
  };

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

  const handleSelectRole = (role: string) => {
    setSelectedRole(role);
  };

  const handleSelectGeography = (geography: string) => {
    setSelectedGeography(geography);
  };

  const handleCreateAccount = async () => {
    console.log('[ONBOARDING] handleCreateAccount called');
    setIsSubmitting(true);
    setSubmitError('');
    
    try {
      const payload = {
        email,
        password,
        name,
        industry: selectedIndustry === 'Other' ? otherIndustry : selectedIndustry,
        industryDefinition: industryDescription,
        subtopics: selectedInterests,
        roleLevel: selectedRole,
        geography: selectedGeography,
      };
      
      console.log('[ONBOARDING] Payload constructed:', { 
        email: email ? `${email.substring(0, 3)}...` : 'empty',
        hasPassword: !!password,
        name,
        industry: payload.industry,
        subtopicsCount: selectedInterests.length,
        roleLevel: selectedRole,
        geography: selectedGeography
      });
      
      console.log('[ONBOARDING] Sending fetch request...');
      const response = await fetch('/api/onboarding/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
      });
      
      console.log('[ONBOARDING] Response received:', response.status, response.statusText);
      
      if (!response.ok) {
        const data = await response.json();
        console.log('[ONBOARDING] Error response data:', data);
        throw new Error(data.message || 'Failed to create account');
      }
      
      const successData = await response.json();
      console.log('[ONBOARDING] Success! User created:', successData);
      setCurrentStep('loading');
    } catch (error) {
      console.error('[ONBOARDING] Error caught:', error);
      console.error('[ONBOARDING] Error type:', error?.constructor?.name);
      console.error('[ONBOARDING] Error message:', error instanceof Error ? error.message : String(error));
      
      let errorMessage = 'Failed to create account';
      if (error instanceof Error) {
        errorMessage = error.message;
        if (error.message === 'Failed to fetch') {
          errorMessage = 'Network error - please check your connection and try again';
        }
      }
      setSubmitError(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleComplete = (reportId: number | null) => {
    console.log('[APP] handleComplete called with reportId:', reportId);
    setOnboardingReportId(reportId);
    setCurrentStep('complete');
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      });
    } catch (error) {
      console.error('Logout failed:', error);
    }
    setCurrentStep('login');
  };

  if (isCheckingAuth) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-[#1F6FEB] border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (currentStep === 'login') {
    return (
      <LoginScreen
        onLogin={handleLogin}
        onTryFree={handleTryFree}
        isLoading={isLoggingIn}
        error={loginError}
      />
    );
  }

  if (currentStep === 'reset-password' && resetToken) {
    const handleResetSuccess = () => {
      window.history.pushState({}, '', '/');
      setResetToken(null);
      setCurrentStep('login');
    };
    
    const handleBackToLogin = () => {
      window.history.pushState({}, '', '/');
      setResetToken(null);
      setCurrentStep('login');
    };
    
    return (
      <ResetPasswordScreen
        token={resetToken}
        onSuccess={handleResetSuccess}
        onBackToLogin={handleBackToLogin}
      />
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
        onBack={() => setCurrentStep('login')}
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

  return (
    <ReportScreen 
      onLogout={handleLogout} 
      onboardingReportId={onboardingReportId}
      onOnboardingViewed={() => setOnboardingReportId(null)}
    />
  );
}
