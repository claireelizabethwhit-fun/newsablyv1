import { TrendingUp, Lightbulb, AlertCircle, Target, BarChart3, Sparkles } from 'lucide-react';
import { ReactNode } from 'react';

export type InsightType = 'trend' | 'insight' | 'alert' | 'opportunity' | 'metric' | 'highlight';

export interface InsightCardProps {
  type: InsightType;
  title: string;
  description: string;
  metadata?: string;
  actionLabel?: string;
  onAction?: () => void;
}

const typeConfig: Record<InsightType, { icon: ReactNode; gradient: string; iconBg: string }> = {
  trend: {
    icon: <TrendingUp className="w-5 h-5" />,
    gradient: 'from-[#1F6FEB] to-[#1557c0]',
    iconBg: 'bg-gradient-to-br from-[#1F6FEB]/10 to-[#1557c0]/10'
  },
  insight: {
    icon: <Lightbulb className="w-5 h-5" />,
    gradient: 'from-[#F59E0B] to-[#D97706]',
    iconBg: 'bg-gradient-to-br from-[#F59E0B]/10 to-[#D97706]/10'
  },
  alert: {
    icon: <AlertCircle className="w-5 h-5" />,
    gradient: 'from-[#FF6B6B] to-[#EE5A52]',
    iconBg: 'bg-gradient-to-br from-[#FF6B6B]/10 to-[#EE5A52]/10'
  },
  opportunity: {
    icon: <Target className="w-5 h-5" />,
    gradient: 'from-[#2DD4BF] to-[#14B8A6]',
    iconBg: 'bg-gradient-to-br from-[#2DD4BF]/10 to-[#14B8A6]/10'
  },
  metric: {
    icon: <BarChart3 className="w-5 h-5" />,
    gradient: 'from-[#8B5CF6] to-[#7C3AED]',
    iconBg: 'bg-gradient-to-br from-[#8B5CF6]/10 to-[#7C3AED]/10'
  },
  highlight: {
    icon: <Sparkles className="w-5 h-5" />,
    gradient: 'from-[#EC4899] to-[#DB2777]',
    iconBg: 'bg-gradient-to-br from-[#EC4899]/10 to-[#DB2777]/10'
  }
};

export function InsightCard({ 
  type, 
  title, 
  description, 
  metadata, 
  actionLabel, 
  onAction 
}: InsightCardProps) {
  const config = typeConfig[type];

  return (
    <div className="bg-white rounded-2xl p-4 shadow-sm border border-[#E2E8F0] hover:shadow-md transition-shadow">
      {/* Header with Icon */}
      <div className="flex items-start gap-3 mb-3">
        <div className={`w-10 h-10 rounded-xl ${config.iconBg} flex items-center justify-center flex-shrink-0`}>
          <div className={`bg-gradient-to-br ${config.gradient} bg-clip-text text-transparent`}>
            {config.icon}
          </div>
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-[#0F172A] mb-1">{title}</h3>
          {metadata && (
            <span className="text-xs text-[#64748B]">{metadata}</span>
          )}
        </div>
      </div>

      {/* Description */}
      <p className="text-[#64748B] mb-3">{description}</p>

      {/* Action Button */}
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className={`text-sm px-4 py-2 rounded-full bg-gradient-to-r ${config.gradient} text-white hover:shadow-lg transition-all duration-200 transform hover:scale-105 active:scale-95`}
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}