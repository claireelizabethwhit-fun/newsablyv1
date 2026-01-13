import { useState, useEffect } from 'react';
import { InsightCard, InsightType } from './InsightCard';
import { TrendingThemesCard, Theme } from './TrendingThemesCard';
import { WhatsChangedCard } from './WhatsChangedCard';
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
  onViewInsights?: (reportId: number, topicFilter?: string) => void;
  reportId?: number;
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

// Function to calculate weight (1-5) based on percentage of total mentions
const calculateWeight = (count: number, maxCount: number): number => {
  const percentage = count / maxCount;
  if (percentage >= 0.8) return 5;
  if (percentage >= 0.6) return 4;
  if (percentage >= 0.4) return 3;
  if (percentage >= 0.2) return 2;
  return 1;
};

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

export function CurrentReportView({ onViewInsights, reportId = 3 }: CurrentReportViewProps) {
  const [themes, setThemes] = useState<Theme[]>([]);
  const [loadingTopics, setLoadingTopics] = useState(true);

  const reportDate = new Date().toLocaleDateString('en-US', { 
    month: 'long', 
    day: 'numeric', 
    year: 'numeric' 
  });

  useEffect(() => {
    const fetchTopics = async () => {
      try {
        const response = await fetch(`/api/reports/${reportId}/topics`, {
          credentials: 'include',
        });
        
        if (response.ok) {
          const topicsData: { topic: string; count: number }[] = await response.json();
          
          if (topicsData.length > 0) {
            const maxCount = Math.max(...topicsData.map(t => t.count));
            const convertedThemes: Theme[] = topicsData.map(t => ({
              text: t.topic,
              weight: calculateWeight(t.count, maxCount),
            }));
            setThemes(convertedThemes);
          }
        }
      } catch (error) {
        console.error('Error fetching topics:', error);
      } finally {
        setLoadingTopics(false);
      }
    };

    fetchTopics();
  }, [reportId]);

  const handleTopicClick = (topic: string) => {
    onViewInsights?.(reportId, topic);
  };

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
          onAction={() => onViewInsights?.(reportId)}
        />

        {/* Trending Themes Card */}
        {themes.length > 0 && (
          <TrendingThemesCard 
            themes={themes} 
            onTopicClick={handleTopicClick}
          />
        )}

        {/* What's Changed Card */}
        <WhatsChangedCard changes={recentChanges} />
      </div>
    </div>
  );
}