import { OnboardingLayout } from './OnboardingLayout';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Lock, Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';

interface DetailsScreenProps {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  onNameChange: (name: string) => void;
  onEmailChange: (email: string) => void;
  onPasswordChange: (password: string) => void;
  onConfirmPasswordChange: (confirmPassword: string) => void;
  onNext: () => void;
  onBack: () => void;
  isSubmitting?: boolean;
  error?: string;
}

export function DetailsScreen({
  name,
  email,
  password,
  confirmPassword,
  onNameChange,
  onEmailChange,
  onPasswordChange,
  onConfirmPasswordChange,
  onNext,
  onBack,
  isSubmitting = false,
  error
}: DetailsScreenProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const isValidEmail = (email: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const passwordsMatch = password === confirmPassword && password !== '';
  const passwordValid = password.length >= 8;
  const canProceed = name.trim() !== '' && email.trim() !== '' && isValidEmail(email) && passwordValid && passwordsMatch;

  return (
    <OnboardingLayout currentStep={5} totalSteps={6}>
      <div className="flex-1 flex flex-col justify-between pt-4 sm:pt-12 max-w-md mx-auto w-full animate-fadeIn min-h-0">
        <div className="space-y-3 sm:space-y-8 min-h-0">
          <div className="w-10 h-10 sm:w-16 sm:h-16 bg-gradient-to-br from-[#8B5CF6] to-[#7C3AED] rounded-2xl sm:rounded-3xl flex items-center justify-center shadow-lg shadow-[#8B5CF6]/30 shrink-0">
            <Lock className="w-5 h-5 sm:w-8 sm:h-8 text-white" />
          </div>

          <div className="space-y-1 sm:space-y-3">
            <h1 className="text-[#0F172A] text-2xl sm:text-[40px]" style={{ lineHeight: '1.1' }}>Create Account</h1>
            <p className="text-[#64748B] text-sm sm:text-lg">
              Set up your account to get personalized insights
            </p>
          </div>

          <div className="space-y-3 sm:space-y-5">
            <div className="space-y-1 sm:space-y-2">
              <label className="text-[#0F172A] text-sm sm:text-base">Full Name</label>
              <Input
                type="text"
                placeholder="Enter your name"
                value={name}
                onChange={(e) => onNameChange(e.target.value)}
                className="border-2 border-[#E2E8F0] focus:ring-2 focus:ring-[#1F6FEB] bg-[#FFFFFF] h-10 sm:h-12 rounded-xl sm:rounded-2xl transition-all text-sm sm:text-base"
              />
            </div>

            <div className="space-y-1 sm:space-y-2">
              <label className="text-[#0F172A] text-sm sm:text-base">Email</label>
              <Input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => onEmailChange(e.target.value)}
                className="border-2 border-[#E2E8F0] focus:ring-2 focus:ring-[#1F6FEB] bg-[#FFFFFF] h-10 sm:h-12 rounded-xl sm:rounded-2xl transition-all text-sm sm:text-base"
              />
            </div>

            <div className="space-y-1 sm:space-y-2">
              <label className="text-[#0F172A] text-sm sm:text-base">Password</label>
              <div className="relative">
                <Input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => onPasswordChange(e.target.value)}
                  className="border-2 border-[#E2E8F0] focus:ring-2 focus:ring-[#1F6FEB] bg-[#FFFFFF] h-10 sm:h-12 rounded-xl sm:rounded-2xl transition-all pr-12 text-sm sm:text-base"
                />
                <button
                  type="button"
                  className="absolute right-4 top-1/2 -translate-y-1/2"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff className="w-4 h-4 sm:w-5 sm:h-5 text-[#64748B]" /> : <Eye className="w-4 h-4 sm:w-5 sm:h-5 text-[#64748B]" />}
                </button>
              </div>
              {password && password.length < 8 && (
                <p className="text-xs text-[#FF6B6B]">Password must be at least 8 characters</p>
              )}
            </div>

            <div className="space-y-1 sm:space-y-2">
              <label className="text-[#0F172A] text-sm sm:text-base">Confirm Password</label>
              <div className="relative">
                <Input
                  type={showConfirmPassword ? 'text' : 'password'}
                  placeholder="Confirm your password"
                  value={confirmPassword}
                  onChange={(e) => onConfirmPasswordChange(e.target.value)}
                  className="border-2 border-[#E2E8F0] focus:ring-2 focus:ring-[#1F6FEB] bg-[#FFFFFF] h-10 sm:h-12 rounded-xl sm:rounded-2xl transition-all pr-12 text-sm sm:text-base"
                />
                <button
                  type="button"
                  className="absolute right-4 top-1/2 -translate-y-1/2"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4 sm:w-5 sm:h-5 text-[#64748B]" /> : <Eye className="w-4 h-4 sm:w-5 sm:h-5 text-[#64748B]" />}
                </button>
              </div>
              {confirmPassword && !passwordsMatch && (
                <p className="text-xs text-[#FF6B6B]">Passwords do not match</p>
              )}
            </div>
          </div>
        </div>

        <div className="pt-3 sm:pt-8 pb-2 sm:pb-4 space-y-2 sm:space-y-3 shrink-0">
          {error && (
            <div className="p-2 sm:p-3 bg-red-50 border border-red-200 rounded-xl text-red-600 text-xs sm:text-sm text-center">
              {error}
            </div>
          )}
          <Button
            onClick={onNext}
            disabled={!canProceed || isSubmitting}
            className="w-full h-11 sm:h-14 rounded-full bg-gradient-to-r from-[#FF6B6B] to-[#EE5A52] hover:shadow-lg hover:shadow-[#FF6B6B]/30 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98] text-base sm:text-[22px]"
          >
            {isSubmitting ? 'Creating Account...' : 'Create Account'}
          </Button>
          <Button
            onClick={onBack}
            variant="ghost"
            className="w-full h-9 sm:h-12 rounded-full text-[#64748B] hover:bg-white/50 hover:text-[#FF6B6B] transition-all duration-200 text-sm sm:text-base"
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