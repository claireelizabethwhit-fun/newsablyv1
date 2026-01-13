import { useMemo } from 'react';

export interface KeyPointsCardProps {
  title?: string;
  subtitle?: string;
  points: string[];
  actionLabel?: string;
  onAction?: () => void;
}

const brandColors = [
  '#FF6B6B', // Coral
  '#2DD4BF', // Mint
  '#1F6FEB', // Blue
];

export function KeyPointsCard({ 
  title = 'Key Takeaways',
  subtitle = 'Important insights at a glance',
  points,
  actionLabel,
  onAction
}: KeyPointsCardProps) {
  const colorAssignments = useMemo(() => {
    return points.map(() => brandColors[Math.floor(Math.random() * brandColors.length)]);
  }, [points]);

  return (
    <div className="bg-white rounded-[20px] p-6 border border-[#E2E8F0] shadow-sm">
      {/* Header */}
      <div className="mb-5">
        <h3 className="text-[#0F172A] mb-1.5">{title}</h3>
        {subtitle && (
          <p className="text-sm text-[#64748B]">{subtitle}</p>
        )}
      </div>

      {/* Key Points List */}
      <div className="space-y-4">
        {points.map((point, index) => (
          <div key={index} className="flex items-start gap-3.5">
            {/* Color Dot */}
            <div 
              className="w-2.5 h-2.5 rounded-full flex-shrink-0 mt-2"
              style={{ backgroundColor: colorAssignments[index] }}
            />

            {/* Text */}
            <p className="text-[#0F172A] flex-1 leading-relaxed text-[15px]">
              {point}
            </p>
          </div>
        ))}
      </div>

      {/* Action Button */}
      {actionLabel && onAction && (
        <div className="mt-5">
          <button
            onClick={onAction}
            className="w-full py-3 px-4 bg-[#1F6FEB] hover:bg-[#1557c0] text-white rounded-[12px] transition-colors"
          >
            {actionLabel}
          </button>
        </div>
      )}
    </div>
  );
}