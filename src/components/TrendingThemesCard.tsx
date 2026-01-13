export interface Theme {
  text: string;
  weight: number; // 1-5, where 5 is most important
  color?: string; // Optional - will use brand colors if not provided
}

export interface TrendingThemesCardProps {
  themes: Theme[];
  title?: string;
  subtitle?: string;
  onTopicClick?: (topic: string) => void;
}

// Brand colors and their shades
const brandColors = [
  '#1F6FEB', // Primary blue
  '#4D8FED', // Lighter blue
  '#2DD4BF', // Mint accent
  '#5FDCC9', // Lighter mint
  '#FF6B6B', // Coral accent
  '#FF8A8A', // Lighter coral
  '#8B5CF6', // Purple
  '#A78BFA', // Lighter purple
];

// Font sizes based on weight (using inline styles to bypass Tailwind restrictions)
const getFontSize = (weight: number): string => {
  const sizes = ['14px', '18px', '24px', '32px', '42px'];
  return sizes[weight - 1] || '18px';
};

const getFontWeight = (weight: number): number => {
  return weight >= 4 ? 700 : weight >= 3 ? 600 : 500;
};

export function TrendingThemesCard({ 
  themes, 
  title = 'Trending Topics',
  subtitle = 'Top topics across product management this week',
  onTopicClick
}: TrendingThemesCardProps) {
  return (
    <div className="bg-white rounded-[20px] p-6 border border-[#E2E8F0] shadow-sm">
      {/* Header */}
      <div className="mb-5">
        <h3 className="text-[#0F172A] mb-1.5">{title}</h3>
        <p className="text-sm text-[#64748B]">{subtitle}</p>
      </div>

      {/* Word Cloud */}
      <div className="bg-gradient-to-br from-[#F8FAFC] to-[#EEF2FF] rounded-[16px] p-6 min-h-[140px] flex flex-wrap items-center justify-center gap-4 content-center">
        {themes.map((theme, index) => {
          const color = theme.color || brandColors[index % brandColors.length];
          
          return (
            <span
              key={index}
              className="transition-all duration-200 hover:scale-110 cursor-pointer select-none px-1"
              style={{ 
                color: color,
                fontSize: getFontSize(theme.weight),
                fontWeight: getFontWeight(theme.weight),
                lineHeight: 1.2
              }}
              onClick={() => onTopicClick?.(theme.text)}
            >
              {theme.text}
            </span>
          );
        })}
      </div>

      {/* Footer Stats */}
      <div className="mt-4 flex items-center justify-between text-sm">
        <span className="text-[#64748B]">{themes.length} trending topics</span>
      </div>
    </div>
  );
}