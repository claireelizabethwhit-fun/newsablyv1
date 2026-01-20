export function NewsyExcited({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 140 140" className={className} xmlns="http://www.w3.org/2000/svg">
      {/* Left arm up */}
      <path d="M 35 50 Q 20 40 15 25" stroke="#1F6FEB" strokeWidth="4" fill="none" strokeLinecap="round" />
      <circle cx="15" cy="25" r="5" fill="#2DD4BF" />
      
      {/* Right arm up */}
      <path d="M 105 50 Q 120 40 125 25" stroke="#1F6FEB" strokeWidth="4" fill="none" strokeLinecap="round" />
      <circle cx="125" cy="25" r="5" fill="#2DD4BF" />
      
      {/* Newspaper body */}
      <rect x="40" y="45" width="60" height="75" rx="6" fill="white" stroke="#1F6FEB" strokeWidth="3" />
      
      {/* Header section */}
      <rect x="45" y="50" width="50" height="8" rx="2" fill="#2DD4BF" />
      
      {/* Text lines */}
      <rect x="45" y="62" width="35" height="3" rx="1.5" fill="#E5E7EB" />
      <rect x="45" y="68" width="42" height="3" rx="1.5" fill="#E5E7EB" />
      <rect x="45" y="74" width="38" height="3" rx="1.5" fill="#E5E7EB" />
      
      {/* Excited eyes */}
      <g>
        <ellipse cx="60" cy="90" rx="8" ry="11" fill="white" stroke="#1F6FEB" strokeWidth="2.5" />
        <ellipse cx="80" cy="90" rx="8" ry="11" fill="white" stroke="#1F6FEB" strokeWidth="2.5" />
        <circle cx="61" cy="90" r="5" fill="#1F6FEB" />
        <circle cx="81" cy="90" r="5" fill="#1F6FEB" />
        <circle cx="62.5" cy="88" r="2" fill="white" />
        <circle cx="82.5" cy="88" r="2" fill="white" />
      </g>
      
      {/* Big excited smile */}
      <path d="M 55 100 Q 70 110 85 100" stroke="#FF6B6B" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      
      {/* Excited blush */}
      <ellipse cx="47" cy="97" rx="5" ry="4" fill="#FF6B6B" opacity="0.4" />
      <ellipse cx="93" cy="97" rx="5" ry="4" fill="#FF6B6B" opacity="0.4" />
      
      {/* Sparkles */}
      <path d="M 25 60 L 26 63 L 29 64 L 26 65 L 25 68 L 24 65 L 21 64 L 24 63 Z" fill="#2DD4BF" />
      <path d="M 115 60 L 116 63 L 119 64 L 116 65 L 115 68 L 114 65 L 111 64 L 114 63 Z" fill="#FF6B6B" />
    </svg>
  );
}
