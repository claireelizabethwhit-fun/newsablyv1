import { ArrowRight, TrendingUp, TrendingDown, Minus } from 'lucide-react';

export type ChangeType = 'increase' | 'decrease' | 'neutral';

export interface ChangeItem {
  metric: string;
  before: string;
  after: string;
  changeType: ChangeType;
  impact: string;
}

export interface WhatsChangedCardProps {
  title?: string;
  changes: ChangeItem[];
  dateRange?: string;
}

const changeConfig = {
  increase: {
    icon: TrendingUp,
    color: '#2DD4BF',
    bgColor: 'bg-[#2DD4BF]/10',
    label: 'Up'
  },
  decrease: {
    icon: TrendingDown,
    color: '#FF6B6B',
    bgColor: 'bg-[#FF6B6B]/10',
    label: 'Down'
  },
  neutral: {
    icon: Minus,
    color: '#64748B',
    bgColor: 'bg-[#64748B]/10',
    label: 'Stable'
  }
};

export function WhatsChangedCard({ 
  title = "What's Changed",
  changes,
  dateRange = 'Last 7 days'
}: WhatsChangedCardProps) {
  return (
    <div className="bg-white rounded-[20px] p-6 border border-[#E2E8F0]">
      {/* Header */}
      <div className="mb-5">
        <h3 className="text-[#0F172A] mb-1.5">{title}</h3>
        <p className="text-sm text-[#64748B]">{dateRange}</p>
      </div>

      {/* Changes List */}
      <div className="space-y-5">
        {changes.map((change, index) => {
          const config = changeConfig[change.changeType];
          const Icon = config.icon;

          return (
            <div key={index} className="space-y-3">
              {/* Metric Name with dot */}
              <div className="flex items-center gap-3">
                <div 
                  className={`w-2.5 h-2.5 rounded-full`}
                  style={{ backgroundColor: config.color }}
                />
                <span className="text-[15px] text-[#0F172A]">{change.metric}</span>
              </div>

              {/* Why It Matters */}
              <div className="bg-[#F8FAFC] rounded-[12px] p-4 ml-5">
                <p className="text-xs text-[#64748B] mb-1.5">Why it matters</p>
                <p className="text-sm text-[#0F172A] leading-relaxed">{change.impact}</p>
              </div>

              {/* Divider (except for last item) */}
              {index < changes.length - 1 && (
                <div className="border-t border-[#E2E8F0] pt-2" />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}