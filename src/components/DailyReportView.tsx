import { useState, useEffect } from 'react';
import { KeyPointsCard } from './KeyPointsCard';
import { FileText, TrendingUp, Clock } from 'lucide-react';

interface DailyReportViewProps {
  reportId: number | null;
  onViewInsights?: () => void;
  onViewPreviousReport?: () => void;
}

export function DailyReportView({ reportId, onViewInsights, onViewPreviousReport }: DailyReportViewProps) {
  const [loading, setLoading] = useState(true);
  const [reportData, setReportData] = useState<any>(null);
  const [articleCount, setArticleCount] = useState(0);

  useEffect(() => {
    if (!reportId) {
      setLoading(false);
      return;
    }

    const fetchData = async () => {
      try {
        const [insightsRes, topicsRes] = await Promise.all([
          fetch(`/api/reports/${reportId}/insights`, { credentials: 'include' }),
          fetch(`/api/reports/${reportId}/topics`, { credentials: 'include' }),
        ]);

        if (insightsRes.ok) {
          const data = await insightsRes.json();
          setReportData(data);
          setArticleCount(data.sourcesScanned || 0);
        }
      } catch (error) {
        console.error('Failed to fetch daily report:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [reportId]);

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[300px]">
        <div className="w-8 h-8 border-4 border-[#1F6FEB] border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!reportId || !reportData) {
    return (
      <div className="px-4 lg:px-5 pt-6 pb-8">
        <div className="mb-6">
          <h2 className="text-[#0F172A] mb-1 text-[31px] font-medium">Daily Update</h2>
          <p className="text-[#64748B]">{today}</p>
        </div>
        <div className="bg-white rounded-2xl p-8 border border-[#E2E8F0] shadow-sm text-center">
          <Clock className="w-12 h-12 text-[#CBD5E1] mx-auto mb-4" />
          <h3 className="text-[#0F172A] text-lg font-medium mb-2">Nothing New Today</h3>
          <p className="text-[#64748B] mb-4">No new articles were found in the last 24 hours.</p>
          {onViewPreviousReport && (
            <button
              onClick={onViewPreviousReport}
              className="text-[#1F6FEB] text-sm font-medium hover:underline"
            >
              View previous day's report
            </button>
          )}
        </div>
      </div>
    );
  }

  const keyTakeaways: string[] = reportData.keyTakeaways || [];

  return (
    <div className="px-4 lg:px-5 pt-6 pb-8">
      <div className="mb-6">
        <h2 className="text-[#0F172A] mb-1 text-[31px] font-medium">Daily Update</h2>
        <p className="text-[#64748B]">{today}</p>
      </div>

      <div className="space-y-5">
        <div className="bg-white rounded-2xl p-5 border border-[#E2E8F0] shadow-sm">
          <h3 className="text-[#0F172A] mb-4">Today's Coverage</h3>
          <div className="bg-gradient-to-br from-[#1F6FEB] to-[#1557c0] rounded-xl p-6 text-white">
            <div className="flex items-start justify-between mb-3">
              <div>
                <div className="text-[40px] font-medium leading-none mb-2">{articleCount}</div>
                <div className="text-white/90 text-sm">Articles Analyzed</div>
              </div>
              <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                <FileText className="w-6 h-6 text-white" />
              </div>
            </div>
            {reportData.sourcesUsed && reportData.sourcesUsed.length > 0 && (
              <div className="flex items-center gap-2 pt-3 border-t border-white/20">
                <TrendingUp className="w-4 h-4" />
                <span className="text-sm">From {reportData.sourcesUsed.length} sources</span>
              </div>
            )}
          </div>
        </div>

        {keyTakeaways.length > 0 && (
          <KeyPointsCard
            points={keyTakeaways}
            actionLabel="View All Articles"
            onAction={onViewInsights}
          />
        )}


        {reportData.executiveSummary && (
          <div className="bg-white rounded-2xl p-5 border border-[#E2E8F0] shadow-sm">
            <h3 className="text-[#0F172A] mb-3 font-medium">Summary</h3>
            <p className="text-[#475569] text-sm leading-relaxed">{reportData.executiveSummary}</p>
          </div>
        )}
      </div>
    </div>
  );
}
