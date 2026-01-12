import { Sparkles, CheckCircle2 } from 'lucide-react';

export interface KeyPoint {
  text: string;
  category?: 'positive' | 'negative' | 'neutral' | 'action';
}

export interface KeyPointsCardProps {
  title?: string;
  subtitle?: string;
  points: KeyPoint[];
  actionLabel?: string;
  onAction?: () => void;
}

const categoryConfig = {
  positive: {
    color: '#2DD4BF',
    dotColor: 'bg-[#2DD4BF]'
  },
  negative: {
    color: '#FF6B6B',
    dotColor: 'bg-[#FF6B6B]'
  },
  neutral: {
    color: '#64748B',
    dotColor: 'bg-[#64748B]'
  },
  action: {
    color: '#1F6FEB',
    dotColor: 'bg-[#1F6FEB]'
  }
};

export function KeyPointsCard({ 
  title = 'Key Takeaways',
  subtitle = 'Important insights at a glance',
  points,
  actionLabel,
  onAction
}: KeyPointsCardProps) {
  return (
    <div className="bg-white rounded-[20px] p-6 border border-[#E2E8F0]">
      {/* Header */}
      <div className="mb-5">
        <h3 className="text-[#0F172A] mb-1.5">{title}</h3>
        {subtitle && (
          <p className="text-sm text-[#64748B]">{subtitle}</p>
        )}
      </div>

      {/* Key Points List */}
      <div className="space-y-4">
        {points.map((point, index) => {
          const category = point.category || 'neutral';
          const config = categoryConfig[category];

          return (
            <div key={index} className="flex items-start gap-3.5">
              {/* Color Dot */}
              <div 
                className={`w-2.5 h-2.5 rounded-full ${config.dotColor} flex-shrink-0 mt-2`}
              />

              {/* Text */}
              <p className="text-[#0F172A] flex-1 leading-relaxed text-[15px]">
                {point.text}
              </p>
            </div>
          );
        })}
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