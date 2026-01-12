import { InsightCard, InsightType } from './InsightCard';
import { ArrowLeft } from 'lucide-react';
import { Button } from './ui/button';

interface Insight {
  id: string;
  type: InsightType;
  title: string;
  description: string;
  metadata?: string;
  actionLabel?: string;
}

export interface InsightsDetailViewProps {
  onBack: () => void;
}

// Mock data for insights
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

export function InsightsDetailView({ onBack }: InsightsDetailViewProps) {
  return (
    <div className="px-4 lg:px-5 pt-6">
      {/* Header with Back Button */}
      <div className="mb-6">
        <Button
          variant="ghost"
          size="sm"
          onClick={onBack}
          className="text-[#1F6FEB] hover:bg-[#1F6FEB]/10 -ml-2 mb-4"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Report
        </Button>
        
        <h2 className="text-[#0F172A] mb-2">Detailed Insights</h2>
        <p className="text-[#64748B]">
          {currentInsights.length} article {currentInsights.length === 1 ? 'summary' : 'summaries'}
        </p>
      </div>

      {/* Insights List */}
      <div className="space-y-4">
        {currentInsights.map((insight) => (
          <InsightCard
            key={insight.id}
            type={insight.type}
            title={insight.title}
            description={insight.description}
            metadata={insight.metadata}
            actionLabel={insight.actionLabel}
            onAction={() => console.log(`Action clicked for ${insight.id}`)}
          />
        ))}
      </div>
    </div>
  );
}