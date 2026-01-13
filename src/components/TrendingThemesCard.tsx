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

// Generate consistent random offset based on index (seeded randomness)
const getRandomOffset = (index: number): { marginTop: string; marginLeft: string } => {
  const offsets = [
    { marginTop: '0px', marginLeft: '0px' },
    { marginTop: '8px', marginLeft: '4px' },
    { marginTop: '-4px', marginLeft: '8px' },
    { marginTop: '12px', marginLeft: '0px' },
    { marginTop: '-8px', marginLeft: '12px' },
    { marginTop: '4px', marginLeft: '-4px' },
    { marginTop: '-6px', marginLeft: '0px' },
    { marginTop: '10px', marginLeft: '6px' },
    { marginTop: '0px', marginLeft: '-8px' },
    { marginTop: '-10px', marginLeft: '4px' },
    { marginTop: '6px', marginLeft: '10px' },
    { marginTop: '-4px', marginLeft: '-6px' },
  ];
  return offsets[index % offsets.length];
};

export function TrendingThemesCard({ 
  themes, 
  title = 'Trending Topics',
  subtitle = 'Top topics across product management this week',
  onTopicClick
}: TrendingThemesCardProps) {
  return (
    <div className="bg-white rounded-[20px] p-6 border border-[#E2E8F0]">
      {/* Header */}
      <div className="mb-5">
        <h3 className="text-[#0F172A] mb-1.5">{title}</h3>
        <p className="text-sm text-[#64748B]">{subtitle}</p>
      </div>

      {/* Word Cloud */}
      <div className="bg-gradient-to-br from-[#F8FAFC] to-[#EEF2FF] rounded-[16px] p-6 py-8 min-h-[180px] flex flex-wrap items-center justify-center gap-x-5 gap-y-1 content-center">
        {themes.map((theme, index) => {
          const color = theme.color || brandColors[index % brandColors.length];
          const offset = getRandomOffset(index);
          
          return (
            <span
              key={index}
              className="transition-all duration-200 hover:scale-110 cursor-pointer select-none"
              style={{ 
                color: color,
                fontSize: getFontSize(theme.weight),
                fontWeight: getFontWeight(theme.weight),
                lineHeight: 1.4,
                marginTop: offset.marginTop,
                marginLeft: offset.marginLeft,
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