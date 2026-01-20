import { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Newspaper, Eye, EyeOff, CheckCircle2, XCircle, Loader2 } from 'lucide-react';

interface ResetPasswordScreenProps {
  token: string;
  onSuccess: () => void;
  onBackToLogin: () => void;
}

type TokenStatus = 'validating' | 'valid' | 'invalid' | 'used' | 'expired' | 'error';

export function ResetPasswordScreen({ token, onSuccess, onBackToLogin }: ResetPasswordScreenProps) {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [tokenStatus, setTokenStatus] = useState<TokenStatus>('validating');

  useEffect(() => {
    const validateToken = async () => {
      try {
        const response = await fetch(`/api/auth/validate-reset-token?token=${encodeURIComponent(token)}`, {
          credentials: 'include',
        });
        
        const data = await response.json();
        
        if (data.valid) {
          setTokenStatus('valid');
        } else {
          setTokenStatus(data.reason === 'used' ? 'used' : data.reason === 'expired' ? 'expired' : 'invalid');
        }
      } catch (err) {
        setTokenStatus('error');
      }
    };
    
    validateToken();
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (tokenStatus !== 'valid') {
      setError('This reset link is no longer valid');
      return;
    }
    
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    
    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    
    setIsLoading(true);
    setError('');
    
    try {
      const response = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword: password }),
        credentials: 'include',
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'Failed to reset password');
      }
      
      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setIsLoading(false);
    }
  };

  const canSubmit = password.length >= 6 && confirmPassword.length >= 1;

  const getTitle = () => {
    if (success) return 'Password Reset';
    if (tokenStatus === 'validating') return 'Verifying Link...';
    if (tokenStatus === 'used') return 'Link Already Used';
    if (tokenStatus === 'expired') return 'Link Expired';
    if (tokenStatus === 'invalid' || tokenStatus === 'error') return 'Invalid Link';
    return 'Create New Password';
  };

  const getSubtitle = () => {
    if (success) return 'Your password has been updated';
    if (tokenStatus === 'validating') return 'Please wait while we verify your reset link';
    if (tokenStatus === 'used') return 'This password reset link has already been used';
    if (tokenStatus === 'expired') return 'This password reset link has expired';
    if (tokenStatus === 'invalid' || tokenStatus === 'error') return 'This password reset link is invalid';
    return 'Enter your new password below';
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] flex flex-col">
      <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-bl from-cyan-100/40 to-transparent rounded-full blur-3xl" />
      <div className="absolute bottom-0 left-0 w-80 h-80 bg-gradient-to-tr from-blue-100/30 to-transparent rounded-full blur-3xl" />
      
      <div className="flex-1 flex flex-col items-center justify-center px-6 relative z-10">
        <div className="w-full max-w-md space-y-8 animate-fadeIn">
          <div className="text-center space-y-6">
            <div className="w-20 h-20 bg-[#1F6FEB] rounded-3xl flex items-center justify-center shadow-lg shadow-[#1F6FEB]/30 mx-auto">
              {tokenStatus === 'validating' ? (
                <Loader2 className="w-10 h-10 text-white animate-spin" />
              ) : (
                <Newspaper className="w-10 h-10 text-white" />
              )}
            </div>
            
            <div className="space-y-2">
              <h1 className="text-[#0F172A] font-semibold" style={{ fontSize: '36px', lineHeight: '1.2' }}>
                {getTitle()}
              </h1>
              <p className="text-[#64748B] text-lg">
                {getSubtitle()}
              </p>
            </div>
          </div>

          {tokenStatus === 'validating' ? (
            <div className="flex justify-center py-8">
              <Loader2 className="w-8 h-8 text-[#1F6FEB] animate-spin" />
            </div>
          ) : (tokenStatus === 'used' || tokenStatus === 'expired' || tokenStatus === 'invalid' || tokenStatus === 'error') ? (
            <div className="bg-red-50 border border-red-200 rounded-2xl p-6 text-center space-y-4">
              <XCircle className="w-12 h-12 text-red-500 mx-auto" />
              <div>
                <p className="text-red-700 text-sm">
                  {tokenStatus === 'used' && 'This link has already been used to reset a password. Each link can only be used once.'}
                  {tokenStatus === 'expired' && 'This link has expired. Password reset links are only valid for 1 hour.'}
                  {(tokenStatus === 'invalid' || tokenStatus === 'error') && 'We couldn\'t verify this password reset link. It may be incorrect or corrupted.'}
                </p>
              </div>
              <Button
                onClick={onBackToLogin}
                className="w-full h-14 bg-[#1F6FEB] hover:bg-[#1a5fd4] text-white rounded-2xl text-lg font-medium shadow-lg shadow-[#1F6FEB]/30 transition-all"
              >
                Request New Reset Link
              </Button>
            </div>
          ) : success ? (
            <div className="bg-green-50 border border-green-200 rounded-2xl p-6 text-center space-y-4">
              <CheckCircle2 className="w-12 h-12 text-green-500 mx-auto" />
              <div>
                <h3 className="text-green-800 font-medium text-lg">Success!</h3>
                <p className="text-green-700 text-sm mt-2">
                  Your password has been reset. You can now log in with your new password.
                </p>
              </div>
              <Button
                onClick={onSuccess}
                className="w-full h-14 bg-[#1F6FEB] hover:bg-[#1a5fd4] text-white rounded-2xl text-lg font-medium shadow-lg shadow-[#1F6FEB]/30 transition-all"
              >
                Go to Login
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <label className="text-[#0F172A] text-sm font-medium">New Password</label>
                <div className="relative">
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter new password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="border-2 border-[#E2E8F0] focus:ring-2 focus:ring-[#1F6FEB] bg-white h-12 rounded-2xl transition-all pr-12"
                    disabled={isLoading}
                  />
                  <button
                    type="button"
                    className="absolute right-4 top-1/2 -translate-y-1/2"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff className="w-5 h-5 text-[#64748B]" /> : <Eye className="w-5 h-5 text-[#64748B]" />}
                  </button>
                </div>
                <p className="text-[#94A3B8] text-xs">Must be at least 6 characters</p>
              </div>

              <div className="space-y-2">
                <label className="text-[#0F172A] text-sm font-medium">Confirm Password</label>
                <div className="relative">
                  <Input
                    type={showConfirmPassword ? 'text' : 'password'}
                    placeholder="Confirm new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="border-2 border-[#E2E8F0] focus:ring-2 focus:ring-[#1F6FEB] bg-white h-12 rounded-2xl transition-all pr-12"
                    disabled={isLoading}
                  />
                  <button
                    type="button"
                    className="absolute right-4 top-1/2 -translate-y-1/2"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  >
                    {showConfirmPassword ? <EyeOff className="w-5 h-5 text-[#64748B]" /> : <Eye className="w-5 h-5 text-[#64748B]" />}
                  </button>
                </div>
                {confirmPassword && password !== confirmPassword && (
                  <p className="text-red-500 text-xs flex items-center gap-1">
                    <XCircle className="w-3 h-3" /> Passwords do not match
                  </p>
                )}
              </div>

              {error && (
                <div className="text-red-500 text-sm bg-red-50 p-3 rounded-xl">
                  {error}
                </div>
              )}

              <Button
                type="submit"
                disabled={!canSubmit || isLoading || password !== confirmPassword}
                className="w-full h-14 bg-[#1F6FEB] hover:bg-[#1a5fd4] text-white rounded-2xl text-lg font-medium shadow-lg shadow-[#1F6FEB]/30 transition-all disabled:opacity-50"
              >
                {isLoading ? 'Resetting...' : 'Reset Password'}
              </Button>

              <button
                type="button"
                onClick={onBackToLogin}
                className="w-full text-[#64748B] hover:text-[#0F172A] text-sm transition-colors"
              >
                Back to login
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
