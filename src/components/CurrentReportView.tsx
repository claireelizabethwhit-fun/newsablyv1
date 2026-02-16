import { useState, useEffect } from 'react';
import { TrendingThemesCard, Theme } from './TrendingThemesCard';
import { WhatsChangedCard, WatchedChangeItem } from './WhatsChangedCard';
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
  watchedChanges: WatchedChangeItem[] | string[];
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
  const [watchedChanges, setWatchedChanges] = useState<WatchedChangeItem[] | string[]>([]);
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
            // Sort by count descending and take top 10
            const top10Topics = topicsData
              .sort((a, b) => b.count - a.count)
              .slice(0, 10);
            
            const maxCount = Math.max(...top10Topics.map(t => t.count));
            const convertedThemes: Theme[] = top10Topics.map(t => ({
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
          if (insightsData.watchedChanges) {
            setWatchedChanges(insightsData.watchedChanges);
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

  const getNextMonday = (): string => {
    const now = new Date();
    const dayOfWeek = now.getDay();
    const daysUntilMonday = dayOfWeek === 0 ? 1 : (8 - dayOfWeek);
    const nextMonday = new Date(now);
    nextMonday.setDate(now.getDate() + daysUntilMonday);
    return nextMonday.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric'
    });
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
        <p className="text-[#64748B] text-sm" style={{ marginTop: '8px' }}>
          Your next report will be available on {getNextMonday()}
        </p>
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
            subtitle="Top 10 topics by mentions this week"
            onTopicClick={handleTopicClick}
          />
        )}

        {/* What's Changed Card */}
        <WhatsChangedCard 
          watchedChanges={watchedChanges}
        />
      </div>
    </div>
  );
}