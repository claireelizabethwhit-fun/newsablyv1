export function SplashScreen() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F8FAFC] via-[#F8FAFC] to-[#EEF2FF] flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Decorative gradient blobs */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-br from-[#2DD4BF]/10 to-transparent rounded-full blur-3xl" />
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-gradient-to-tr from-[#FF6B6B]/10 to-transparent rounded-full blur-3xl" />
      
      {/* Logo and brand */}
      <div className="relative z-10 flex flex-col items-center space-y-8">
        {/* Logo */}
        <div className="flex items-center justify-center">
          <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-[#1F6FEB] to-[#2DD4BF] flex items-center justify-center shadow-xl">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="white"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-14 h-14"
            >
              <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
              <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
            </svg>
          </div>
        </div>

        {/* App name */}
        <div className="text-center">
          <h1 className="text-[#0F172A]" style={{ fontSize: '48px', lineHeight: '1.1', fontWeight: '700' }}>
            Newsably
          </h1>
          <p className="text-[#64748B] text-lg mt-2">
            Insights for Product Managers
          </p>
        </div>

        {/* Loading indicator */}
        <div className="flex space-x-2 mt-8">
          <div className="w-2 h-2 rounded-full bg-[#1F6FEB] animate-bounce" style={{ animationDelay: '0ms' }} />
          <div className="w-2 h-2 rounded-full bg-[#2DD4BF] animate-bounce" style={{ animationDelay: '150ms' }} />
          <div className="w-2 h-2 rounded-full bg-[#FF6B6B] animate-bounce" style={{ animationDelay: '300ms' }} />
        </div>
      </div>
    </div>
  );
}
