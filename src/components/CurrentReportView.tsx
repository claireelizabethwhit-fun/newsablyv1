import { InsightCard, InsightType } from './InsightCard';
import { TrendingThemesCard } from './TrendingThemesCard';
import { WhatsChangedCard } from './WhatsChangedCard';
import { BarChartCard } from './BarChartCard';
import { KeyPointsCard } from './KeyPointsCard';
import { Calendar, Download } from 'lucide-react';
import { Button } from './ui/button';

interface Insight {
  id: string;
  type: InsightType;
  title: string;
  description: string;
  metadata?: string;
  actionLabel?: string;
}

export interface CurrentReportViewProps {
  onViewInsights?: (reportId?: number) => void;
}

// Mock data for the current report
const currentInsights: Insight[] = [
  {
    id: '1',
    type: 'trend',
    title: 'AI-Powered Features Gaining Traction',
    description: 'Products with AI-driven personalization are seeing 40% higher engagement rates. Users expect intelligent recommendations and adaptive interfaces.',
    metadata: '2 hours ago',
    actionLabel: 'Read More'
  },
  {
    id: '2',
    type: 'alert',
    title: 'Rising Customer Churn in Enterprise Segment',
    description: 'Enterprise accounts show a 15% increase in churn this quarter. Primary concerns include onboarding complexity and lack of dedicated support.',
    metadata: '4 hours ago',
    actionLabel: 'View Details'
  },
  {
    id: '3',
    type: 'opportunity',
    title: 'Mobile-First Approach Shows Promise',
    description: 'Mobile usage has increased by 60% YoY. Consider prioritizing mobile features and responsive design improvements for Q1.',
    metadata: '6 hours ago',
    actionLabel: 'Explore'
  },
  {
    id: '4',
    type: 'metric',
    title: 'User Activation Rate Improves',
    description: 'New user activation increased from 45% to 62% after streamlining the onboarding flow. Users complete setup 3x faster on average.',
    metadata: 'Yesterday',
    actionLabel: 'See Analytics'
  },
  {
    id: '5',
    type: 'insight',
    title: 'Integration Ecosystem Drives Retention',
    description: 'Users with 3+ active integrations have 85% higher retention. Focus on building partnerships and expanding integration marketplace.',
    metadata: 'Yesterday',
    actionLabel: 'Learn More'
  },
  {
    id: '6',
    type: 'highlight',
    title: 'Collaboration Features Most Requested',
    description: 'Real-time collaboration and team workspaces are the #1 feature request. 78% of survey respondents want better team collaboration tools.',
    metadata: '2 days ago',
    actionLabel: 'View Feedback'
  }
];

// Mock data for trending themes
const trendingThemes = [
  { text: 'AI Integration', weight: 5, color: '#1F6FEB' },
  { text: 'User Experience', weight: 4, color: '#2DD4BF' },
  { text: 'Mobile-First', weight: 4, color: '#FF6B6B' },
  { text: 'Analytics', weight: 3, color: '#8B5CF6' },
  { text: 'Automation', weight: 3, color: '#F59E0B' },
  { text: 'Collaboration', weight: 5, color: '#EC4899' },
  { text: 'API Access', weight: 2, color: '#64748B' },
  { text: 'Security', weight: 3, color: '#1F6FEB' },
  { text: 'Pricing', weight: 2, color: '#2DD4BF' },
  { text: 'Onboarding', weight: 4, color: '#FF6B6B' },
  { text: 'Retention', weight: 3, color: '#8B5CF6' },
  { text: 'Personalization', weight: 4, color: '#F59E0B' }
];

// Mock data for what's changed
const recentChanges = [
  {
    metric: 'Daily Active Users',
    before: '12.5K',
    after: '18.2K',
    changeType: 'increase' as const,
    impact: 'Mobile app redesign led to 45% increase in DAU. Users are spending more time in-app and engaging with new features.'
  },
  {
    metric: 'Customer Support Tickets',
    before: '340/week',
    after: '195/week',
    changeType: 'decrease' as const,
    impact: 'Improved documentation and in-app help center reduced support volume. Self-service adoption up 60%.'
  },
  {
    metric: 'Enterprise Conversion Rate',
    before: '8.2%',
    after: '6.7%',
    changeType: 'decrease' as const,
    impact: 'Pricing changes may have impacted enterprise conversions. Consider A/B testing alternative pricing tiers.'
  }
];

// Mock data for bar chart
const featureAdoptionData = [
  { label: 'Dashboard', value: 85, color: '#1F6FEB' },
  { label: 'Analytics', value: 72, color: '#2DD4BF' },
  { label: 'Reports', value: 68, color: '#FF6B6B' },
  { label: 'Integrations', value: 54, color: '#8B5CF6' },
  { label: 'API', value: 41, color: '#F59E0B' },
  { label: 'Webhooks', value: 28, color: '#EC4899' }
];

// Mock data for key points
const weeklyKeyPoints = [
  {
    text: 'Mobile engagement up 60% YoY - prioritize mobile-first features for Q1 roadmap',
    category: 'positive' as const
  },
  {
    text: 'Enterprise churn increased 15% - immediate focus needed on onboarding and support',
    category: 'negative' as const
  },
  {
    text: 'AI-powered features showing 40% higher engagement - consider expanding AI capabilities',
    category: 'action' as const
  },
  {
    text: 'Collaboration tools are #1 feature request - 78% of users want real-time team features',
    category: 'action' as const
  },
  {
    text: 'Integration users have 85% higher retention - expand marketplace partnerships',
    category: 'positive' as const
  }
];

export function CurrentReportView({ onViewInsights }: CurrentReportViewProps) {
  const reportDate = new Date().toLocaleDateString('en-US', { 
    month: 'long', 
    day: 'numeric', 
    year: 'numeric' 
  });

  return (
    <div className="px-4 lg:px-5 pt-6 pb-8">
      {/* Report Header */}
      <div className="mb-6">
        <h2 className="text-[#0F172A] mb-1 text-[31px] font-medium">Today's Report</h2>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-[#64748B]">
            <Calendar className="w-4 h-4" />
            <span>{reportDate}</span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="text-[#1F6FEB] hover:bg-[#1F6FEB]/5 -mr-2"
          >
            <Download className="w-4 h-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      {/* Content Cards */}
      <div className="space-y-5">
        {/* Key Points Card */}
        <KeyPointsCard 
          points={weeklyKeyPoints}
          actionLabel="Get Details"
          onAction={() => onViewInsights?.(3)}
        />

        {/* Trending Themes Card */}
        <TrendingThemesCard themes={trendingThemes} />

        {/* What's Changed Card */}
        <WhatsChangedCard changes={recentChanges} />

        {/* Bar Chart Card */}
        <BarChartCard 
          title="Feature Adoption Rates"
          subtitle="Percentage of active users utilizing each feature"
          data={featureAdoptionData}
          yAxisLabel="Adoption %"
        />
      </div>
    </div>
  );
}