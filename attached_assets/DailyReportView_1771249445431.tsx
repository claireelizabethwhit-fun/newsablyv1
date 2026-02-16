import { InsightCard, InsightType } from './InsightCard';
import { KeyPointsCard } from './KeyPointsCard';
import { TrendingUp, TrendingDown, Activity, Users, Target, Zap, FileText } from 'lucide-react';

interface Insight {
  id: string;
  type: InsightType;
  title: string;
  description: string;
  metadata?: string;
  actionLabel?: string;
}

export interface DailyReportViewProps {
  onViewInsights?: () => void;
}

// Mock data for daily insights
const dailyInsights: Insight[] = [
  {
    id: '1',
    type: 'metric',
    title: 'Daily Active Users Up 12%',
    description: 'Compared to yesterday, DAU increased from 16.2K to 18.1K. Mobile app driving most of the growth with 8% increase in session duration.',
    metadata: '2 hours ago',
    actionLabel: 'View Details'
  },
  {
    id: '2',
    type: 'alert',
    title: 'API Error Rate Spike Detected',
    description: 'Authentication endpoint showing 4.2% error rate (normal: <1%). Started at 9:15 AM. Engineering team notified.',
    metadata: '1 hour ago',
    actionLabel: 'See Logs'
  },
  {
    id: '3',
    type: 'highlight',
    title: 'New Feature Adoption: 890 Users',
    description: 'The newly launched collaboration workspace has been activated by 890 users today. 72% completed the setup flow.',
    metadata: '3 hours ago',
    actionLabel: 'View Analytics'
  }
];

// Mock data for daily key points
const dailyKeyPoints = [
  {
    text: 'API error rate spike detected in authentication endpoint - engineering team notified',
    category: 'negative' as const
  },
  {
    text: 'Daily active users up 12% compared to yesterday - mobile app driving growth',
    category: 'positive' as const
  },
  {
    text: 'New collaboration workspace feature activated by 890 users with 72% setup completion',
    category: 'positive' as const
  },
  {
    text: 'Monitor authentication issues closely throughout the day and prepare communication plan',
    category: 'action' as const
  }
];

// Mock data for daily metrics
const dailyMetrics = [
  {
    label: 'Active Users',
    value: '18.1K',
    change: '+12%',
    trend: 'up' as const,
    icon: Users,
    color: '#1F6FEB'
  },
  {
    label: 'Conversions',
    value: '247',
    change: '+8%',
    trend: 'up' as const,
    icon: Target,
    color: '#2DD4BF'
  },
  {
    label: 'Avg Session',
    value: '8.4min',
    change: '-3%',
    trend: 'down' as const,
    icon: Activity,
    color: '#FF6B6B'
  },
  {
    label: 'Support Tickets',
    value: '28',
    change: '-15%',
    trend: 'down' as const,
    icon: Zap,
    color: '#8B5CF6'
  }
];

// Mock data for hourly activity
const hourlyActivity = [
  { hour: '12AM', value: 45 },
  { hour: '3AM', value: 32 },
  { hour: '6AM', value: 78 },
  { hour: '9AM', value: 145 },
  { hour: '12PM', value: 189 },
  { hour: '3PM', value: 167 },
  { hour: '6PM', value: 123 },
  { hour: '9PM', value: 89 }
];

export function DailyReportView({ onViewInsights }: DailyReportViewProps) {
  const today = new Date().toLocaleDateString('en-US', { 
    weekday: 'long',
    month: 'long', 
    day: 'numeric', 
    year: 'numeric' 
  });

  return (
    <div className="px-4 lg:px-5 pt-6 pb-8">
      {/* Report Header */}
      <div className="mb-6">
        <h2 className="text-[#0F172A] mb-1 text-[31px] font-medium">Daily Update</h2>
        <p className="text-[#64748B]">{today}</p>
      </div>

      {/* Content Cards */}
      <div className="space-y-5">
        {/* Total Articles Found */}
        <div className="bg-white rounded-2xl p-5 border border-[#E2E8F0] shadow-sm">
          <h3 className="text-[#0F172A] mb-4">Today's Coverage</h3>
          <div className="bg-gradient-to-br from-[#1F6FEB] to-[#1557c0] rounded-xl p-6 text-white">
            <div className="flex items-start justify-between mb-3">
              <div>
                <div className="text-[40px] font-medium leading-none mb-2">247</div>
                <div className="text-white/90 text-sm">Total Articles Found</div>
              </div>
              <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                <FileText className="w-6 h-6 text-white" />
              </div>
            </div>
            <div className="flex items-center gap-2 pt-3 border-t border-white/20">
              <TrendingUp className="w-4 h-4" />
              <span className="text-sm">+18% from yesterday</span>
            </div>
          </div>
        </div>

        {/* Key Takeaways Card */}
        <KeyPointsCard 
          points={dailyKeyPoints}
          actionLabel="Get Details"
          onAction={onViewInsights}
        />
      </div>
    </div>
  );
}