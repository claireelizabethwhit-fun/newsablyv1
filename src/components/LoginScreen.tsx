import { useState } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Newspaper, Eye, EyeOff } from 'lucide-react';

interface LoginScreenProps {
  onLogin: (email: string, password: string) => Promise<void>;
  onTryFree: () => void;
  isLoading?: boolean;
  error?: string;
}

export function LoginScreen({ onLogin, onTryFree, isLoading = false, error }: LoginScreenProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onLogin(email, password);
  };

  const isValidEmail = (email: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const canSubmit = email.trim() !== '' && isValidEmail(email) && password.length >= 1;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-cyan-50/20 flex flex-col">
      <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-bl from-cyan-100/40 to-transparent rounded-full blur-3xl" />
      <div className="absolute bottom-0 left-0 w-80 h-80 bg-gradient-to-tr from-blue-100/30 to-transparent rounded-full blur-3xl" />
      
      <div className="flex-1 flex flex-col items-center justify-center px-6 relative z-10">
        <div className="w-full max-w-md space-y-8 animate-fadeIn">
          <div className="text-center space-y-6">
            <div className="w-20 h-20 bg-[#1F6FEB] rounded-3xl flex items-center justify-center shadow-lg shadow-[#1F6FEB]/30 mx-auto">
              <Newspaper className="w-10 h-10 text-white" />
            </div>
            
            <div className="space-y-2">
              <h1 className="text-[#0F172A] font-semibold" style={{ fontSize: '36px', lineHeight: '1.2' }}>
                Welcome to Newsably
              </h1>
              <p className="text-[#64748B] text-lg">
                Your personalized news intelligence platform
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <label className="text-[#0F172A] text-sm font-medium">Email</label>
              <Input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="border-2 border-[#E2E8F0] focus:ring-2 focus:ring-[#1F6FEB] bg-white h-12 rounded-2xl transition-all"
                disabled={isLoading}
              />
            </div>

            <div className="space-y-2">
              <label className="text-[#0F172A] text-sm font-medium">Password</label>
              <div className="relative">
                <Input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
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
            </div>

            {error && (
              <div className="text-red-500 text-sm bg-red-50 p-3 rounded-xl">
                {error}
              </div>
            )}

            <Button
              type="submit"
              disabled={!canSubmit || isLoading}
              className="w-full h-14 bg-[#1F6FEB] hover:bg-[#1a5fd4] text-white rounded-2xl text-lg font-medium shadow-lg shadow-[#1F6FEB]/30 transition-all disabled:opacity-50"
            >
              {isLoading ? 'Signing in...' : 'Log In'}
            </Button>
          </form>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[#E2E8F0]"></div>
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-4 bg-gradient-to-br from-slate-50 via-blue-50/30 to-cyan-50/20 text-[#64748B]">
                or
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onTryFree}
            className="w-full h-14 rounded-2xl text-lg font-medium transition-all cursor-pointer outline-none focus:outline-none"
            style={{
              border: '2px solid #2DD4BF',
              backgroundColor: 'transparent',
              color: '#2DD4BF',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = '#2DD4BF';
              e.currentTarget.style.borderColor = 'white';
              e.currentTarget.style.color = 'white';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = 'transparent';
              e.currentTarget.style.borderColor = '#2DD4BF';
              e.currentTarget.style.color = '#2DD4BF';
            }}
          >
            Try Newsably for Free
          </button>

          <p className="text-center text-[#94A3B8] text-sm">
            Get personalized industry insights and trend analysis
          </p>
        </div>
      </div>
    </div>
  );
}
