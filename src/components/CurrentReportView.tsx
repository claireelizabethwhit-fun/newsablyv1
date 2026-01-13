import { useState, useEffect } from 'react';
import { TrendingThemesCard, Theme } from './TrendingThemesCard';
import { WhatsChangedCard } from './WhatsChangedCard';
import { KeyPointsCard } from './KeyPointsCard';
import { Calendar, Download } from 'lucide-react';
import { Button } from './ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from './ui/dialog';

interface ReportInsights {
  keyTakeaways: string[];
  whatChanged: string[];
  whyItMatters: string[];
  recommendedActions: string[];
  executiveSummary: string;
  sourcesScanned: number;
  sourceCoverage: number;
  sourcesUsed: string[];
}

export interface CurrentReportViewProps {
  onViewInsights?: (reportId: number, topicFilter?: string) => void;
  reportId?: number;
}

// Function to calculate weight (1-5) based on percentage of total mentions
const calculateWeight = (count: number, maxCount: number): number => {
  const percentage = count / maxCount;
  if (percentage >= 0.8) return 5;
  if (percentage >= 0.6) return 4;
  if (percentage >= 0.4) return 3;
  if (percentage >= 0.2) return 2;
  return 1;
};

export function CurrentReportView({ onViewInsights, reportId = 3 }: CurrentReportViewProps) {
  const [themes, setThemes] = useState<Theme[]>([]);
  const [keyTakeaways, setKeyTakeaways] = useState<string[]>([]);
  const [executiveSummary, setExecutiveSummary] = useState<string>('');
  const [whatChanged, setWhatChanged] = useState<string[]>([]);
  const [whyItMatters, setWhyItMatters] = useState<string[]>([]);
  const [recommendedActions, setRecommendedActions] = useState<string[]>([]);
  const [reportCreatedAt, setReportCreatedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [showExportDialog, setShowExportDialog] = useState(false);

  const handleExportClick = async () => {
    setShowExportDialog(true);
    try {
      await fetch('/api/track/feature-interest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ featureName: 'export_report' }),
      });
    } catch (error) {
      console.error('Failed to track feature interest:', error);
    }
  };

  const formatLongDate = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [topicsResponse, insightsResponse] = await Promise.all([
          fetch(`/api/reports/${reportId}/topics`, { credentials: 'include' }),
          fetch(`/api/reports/${reportId}/insights`, { credentials: 'include' }),
        ]);
        
        if (topicsResponse.ok) {
          const topicsData: { topic: string; count: number }[] = await topicsResponse.json();
          
          if (topicsData.length > 0) {
            const maxCount = Math.max(...topicsData.map(t => t.count));
            const convertedThemes: Theme[] = topicsData.map(t => ({
              text: t.topic,
              weight: calculateWeight(t.count, maxCount),
            }));
            setThemes(convertedThemes);
          }
        }
        
        if (insightsResponse.ok) {
          const insightsData = await insightsResponse.json();
          if (insightsData.keyTakeaways) {
            setKeyTakeaways(insightsData.keyTakeaways);
          }
          if (insightsData.executiveSummary) {
            setExecutiveSummary(insightsData.executiveSummary);
          }
          if (insightsData.whatChanged) {
            setWhatChanged(insightsData.whatChanged);
          }
          if (insightsData.whyItMatters) {
            setWhyItMatters(insightsData.whyItMatters);
          }
          if (insightsData.recommendedActions) {
            setRecommendedActions(insightsData.recommendedActions);
          }
          if (insightsData.createdAt) {
            setReportCreatedAt(insightsData.createdAt);
          }
        }
      } catch (error) {
        console.error('Error fetching report data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [reportId]);

  const handleTopicClick = (topic: string) => {
    onViewInsights?.(reportId, topic);
  };

  return (
    <div className="px-4 lg:px-5 pt-6 pb-8">
      {/* Report Header */}
      <div className="mb-6">
        <h2 className="text-[#0F172A] mb-1 text-[31px] font-medium">Your News Insights</h2>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-[#64748B]">
            <Calendar className="w-4 h-4" />
            <span>{reportCreatedAt ? formatLongDate(reportCreatedAt) : 'Loading...'}</span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="text-[#1F6FEB] hover:bg-[#1F6FEB]/5 -mr-2"
            onClick={handleExportClick}
          >
            <Download className="w-4 h-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      {/* Export Coming Soon Dialog */}
      <Dialog open={showExportDialog} onOpenChange={setShowExportDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Coming Soon</DialogTitle>
            <DialogDescription className="pt-2">
              Exports aren't yet available but we're working on it and will let you know when they are.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end pt-4">
            <Button 
              onClick={() => setShowExportDialog(false)}
              className="bg-[#1F6FEB] hover:bg-[#1557c0] text-white rounded-full px-6"
            >
              Got it
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Content Cards */}
      <div className="space-y-5">
        {/* Key Takeaways Card */}
        {keyTakeaways.length > 0 && (
          <KeyPointsCard 
            points={keyTakeaways}
            subtitle={executiveSummary || undefined}
            actionLabel="Get Details"
            onAction={() => onViewInsights?.(reportId)}
          />
        )}

        {/* Trending Themes Card */}
        {themes.length > 0 && (
          <TrendingThemesCard 
            themes={themes} 
            onTopicClick={handleTopicClick}
          />
        )}

        {/* What's Changed Card */}
        <WhatsChangedCard 
          whatChanged={whatChanged}
          whyItMatters={whyItMatters}
          recommendedActions={recommendedActions}
        />
      </div>
    </div>
  );
}