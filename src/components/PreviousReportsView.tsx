import { useState, useEffect } from 'react';
import { ChevronRight, FileText, Calendar, Loader2 } from 'lucide-react';

interface PreviousReport {
  id: number;
  createdAt: string;
  executiveSummary: string | null;
  keyTakeaways: string[];
  status: string;
  hasSummariesOnly?: boolean;
}

interface PreviousReportsViewProps {
  onSelectReport: (reportId: number, hasSummariesOnly?: boolean) => void;
  currentReportId?: number | null;
  reportType?: 'daily' | 'weekly';
}

const REPORTS_PER_PAGE = 5;

function formatLongDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
}

function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength).trim() + '...';
}

export function PreviousReportsView({ onSelectReport, currentReportId, reportType = 'weekly' }: PreviousReportsViewProps) {
  const [reports, setReports] = useState<PreviousReport[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(REPORTS_PER_PAGE);

  useEffect(() => {
    const fetchReports = async () => {
      try {
        const response = await fetch(`/api/reports/with-outputs?type=${reportType}`, {
          credentials: 'include'
        });
        if (!response.ok) {
          throw new Error('Failed to fetch reports');
        }
        const data = await response.json();
        setReports(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load reports');
      } finally {
        setIsLoading(false);
      }
    };

    fetchReports();
  }, [reportType]);

  const handleLoadMore = () => {
    setVisibleCount(prev => prev + REPORTS_PER_PAGE);
  };

  const visibleReports = reports.slice(0, visibleCount);
  const hasMoreReports = visibleCount < reports.length;

  if (isLoading) {
    return (
      <div className="px-4 lg:px-5 pt-6 flex items-center justify-center min-h-[300px]">
        <Loader2 className="w-8 h-8 text-[#1F6FEB] animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="px-4 lg:px-5 pt-6">
        <div className="text-center text-[#64748B] py-12">
          <p>{error}</p>
        </div>
      </div>
    );
  }

  if (reports.length === 0) {
    return (
      <div className="px-4 lg:px-5 pt-6">
        <div className="mb-6">
          <h2 className="text-[#0F172A] mb-1 text-[31px] font-medium">Report History</h2>
          <p className="text-[#64748B]">Browse through past insights and reports</p>
        </div>
        <div className="text-center text-[#64748B] py-12">
          <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
          <p>No reports yet</p>
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 lg:px-5 pt-6">
      <div className="mb-6">
        <h2 className="text-[#0F172A] mb-1 text-[31px] font-medium">Report History</h2>
        <p className="text-[#64748B]">Browse through past insights and reports</p>
      </div>

      <div className="space-y-3">
        {visibleReports.map((report) => {
          const isCurrentReport = report.id === currentReportId;
          const displayTitle = report.executiveSummary 
            ? truncateText(report.executiveSummary, 55)
            : 'Report in progress...';
          const takeawaysCount = report.keyTakeaways?.length || 0;

          return (
            <button
              key={report.id}
              className={`w-full bg-white rounded-2xl p-4 border shadow-sm transition-all duration-200 text-left group ${
                isCurrentReport 
                  ? 'border-[#1F6FEB] ring-2 ring-[#1F6FEB]/20' 
                  : 'border-[#E2E8F0] hover:border-[#1F6FEB] hover:shadow-md'
              }`}
              onClick={() => onSelectReport(report.id, report.hasSummariesOnly)}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                    isCurrentReport 
                      ? 'bg-[#1F6FEB] text-white' 
                      : 'bg-gradient-to-br from-[#1F6FEB]/10 to-[#1557c0]/10'
                  }`}>
                    <FileText className={`w-5 h-5 ${isCurrentReport ? '' : 'text-[#1F6FEB]'}`} />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <Calendar className="w-3.5 h-3.5 text-[#64748B]" />
                      <span className="text-sm text-[#64748B]">{formatLongDate(report.createdAt)}</span>
                      {isCurrentReport && (
                        <span className="text-xs bg-[#1F6FEB]/10 text-[#1F6FEB] px-2 py-0.5 rounded-full">
                          Current
                        </span>
                      )}
                    </div>
                    <p className="text-[#0F172A] mb-2 line-clamp-2">{displayTitle}</p>
                    <div className="flex items-center gap-3 text-xs text-[#64748B]">
                      <span>{takeawaysCount} key takeaways</span>
                    </div>
                  </div>
                </div>

                <ChevronRight className={`w-5 h-5 transition-colors flex-shrink-0 ${
                  isCurrentReport ? 'text-[#1F6FEB]' : 'text-[#64748B] group-hover:text-[#1F6FEB]'
                }`} />
              </div>
            </button>
          );
        })}
      </div>

      {hasMoreReports && (
        <button 
          onClick={handleLoadMore}
          className="w-full mt-6 py-3 text-[#1F6FEB] hover:bg-[#1F6FEB]/5 rounded-xl transition-colors font-medium"
        >
          Load More Reports
        </button>
      )}
    </div>
  );
}
