import { useState, useEffect, useRef } from 'react';
import { ArrowLeft, X, Loader2 } from 'lucide-react';
import { Button } from './ui/button';

const brandColors = [
  { bg: '#FF6B6B', hover: '#E85555' },  // Coral (--coral-accent)
  { bg: '#2DD4BF', hover: '#26B8A6' },  // Mint (--mint-accent)
  { bg: '#1F6FEB', hover: '#1A5FD1' },  // Blue (--primary-blue)
];

const getButtonColor = (id: number) => {
  return brandColors[id % brandColors.length];
};

interface ArticleSummary {
  id: number;
  sourceRunId: number;
  sourceName: string | null;
  title: string;
  summary: string;
  url: string;
  publishedAt: string | null;
  topics: string[];
  relevanceScore: number | null;
  selectionReason: string | null;
  createdAt: string;
}

interface SourceProgress {
  name: string;
  status: string;
  articleCount: number;
}

interface SummariesResponse {
  summaries: ArticleSummary[];
  progress: {
    completed: number;
    total: number;
    sources: SourceProgress[];
  };
  reportStatus: string;
}

export interface InsightsDetailViewProps {
  reportId: number;
  topicFilter?: string;
  onBack: () => void;
  onClearFilter?: () => void;
  isProcessingReport?: boolean;
}

export function InsightsDetailView({ reportId, topicFilter, onBack, onClearFilter, isProcessingReport = false }: InsightsDetailViewProps) {
  const [summaries, setSummaries] = useState<ArticleSummary[]>([]);
  const [progress, setProgress] = useState<SummariesResponse['progress'] | null>(null);
  const [reportStatus, setReportStatus] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    setSummaries([]);
    setProgress(null);
    setReportStatus('');
    
    const fetchSummaries = async () => {
      try {
        const url = topicFilter 
          ? `/api/reports/${reportId}/summaries?topic=${encodeURIComponent(topicFilter)}`
          : `/api/reports/${reportId}/summaries`;
        
        const response = await fetch(url, {
          credentials: 'include',
        });
        
        if (!response.ok) {
          if (response.status === 401) {
            throw new Error('Please log in to view summaries');
          }
          throw new Error('Failed to load summaries');
        }
        
        const data: SummariesResponse = await response.json();
        setSummaries(data.summaries);
        setProgress(data.progress);
        setReportStatus(data.reportStatus);
        setLoading(false);
        
        return data.reportStatus;
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load summaries');
        setLoading(false);
        return 'error';
      }
    };

    const startPolling = async () => {
      const status = await fetchSummaries();
      
      if (status === 'running') {
        pollIntervalRef.current = setInterval(async () => {
          const newStatus = await fetchSummaries();
          if (newStatus !== 'running') {
            if (pollIntervalRef.current) {
              clearInterval(pollIntervalRef.current);
              pollIntervalRef.current = null;
            }
          }
        }, 2000);
      }
    };

    startPolling();

    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
      }
    };
  }, [reportId, topicFilter]);

  const handleReadMore = (url: string) => {
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="px-4 lg:px-5 pt-6">
      <div className="mb-6">
        {!isProcessingReport && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onBack}
            className="text-[#1F6FEB] hover:bg-[#1F6FEB]/10 -ml-2 mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Report
          </Button>
        )}
        
        <h2 className="text-[#0F172A] mb-2 text-[31px] font-medium">Detailed Insights</h2>
        <p className="text-[#64748B]">
          {loading ? 'Loading...' : `${summaries.length} article ${summaries.length === 1 ? 'summary' : 'summaries'}`}
        </p>
      </div>

      {/* Processing Report Banner - shown when viewing report with summaries but no outputs yet */}
      {isProcessingReport && (
        <div className="mb-4 bg-gradient-to-r from-[#2DD4BF]/10 to-[#1F6FEB]/10 border border-[#2DD4BF]/30 rounded-xl p-4">
          <div className="flex items-center gap-3">
            <Loader2 className="w-5 h-5 text-[#2DD4BF] animate-spin" />
            <div>
              <span className="text-sm font-medium text-[#0F172A]">
                Your report is being generated
              </span>
              <p className="text-xs text-[#64748B] mt-0.5">
                We've gathered articles from your sources. The final report with insights will be ready shortly.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Progress Banner - shown when report is still running */}
      {reportStatus === 'running' && progress && (
        <div className="mb-4 bg-[#1F6FEB]/10 border border-[#1F6FEB]/20 rounded-xl p-4">
          <div className="flex items-center gap-3 mb-3">
            <Loader2 className="w-5 h-5 text-[#1F6FEB] animate-spin" />
            <span className="text-sm font-medium text-[#1F6FEB]">
              Scanning sources... {progress.completed}/{progress.total} complete
            </span>
          </div>
          <div className="w-full bg-[#E2E8F0] rounded-full h-2 mb-3">
            <div 
              className="bg-[#1F6FEB] h-2 rounded-full transition-all duration-300"
              style={{ width: `${progress.total > 0 ? (progress.completed / progress.total) * 100 : 0}%` }}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {progress.sources.map((source, idx) => (
              <span 
                key={idx}
                className={`text-xs px-2 py-1 rounded-full ${
                  source.status === 'ok' 
                    ? 'bg-[#2DD4BF]/20 text-[#0D9488]' 
                    : source.status === 'running'
                    ? 'bg-[#1F6FEB]/20 text-[#1F6FEB]'
                    : source.status === 'failed'
                    ? 'bg-[#EF4444]/20 text-[#EF4444]'
                    : 'bg-[#94A3B8]/20 text-[#64748B]'
                }`}
              >
                {source.name} {source.status === 'ok' && `(${source.articleCount})`}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Filter Banner */}
      {topicFilter && (
        <div className="mb-4 bg-[#1F6FEB]/10 border border-[#1F6FEB]/20 rounded-xl p-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-sm text-[#1F6FEB]">
              Showing articles about <span className="font-semibold">"{topicFilter}"</span>
            </span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClearFilter}
            className="text-[#1F6FEB] hover:bg-[#1F6FEB]/10 flex items-center gap-1"
          >
            <X className="w-4 h-4" />
            Remove Filter
          </Button>
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white rounded-2xl p-5 shadow-sm animate-pulse">
              <div className="h-5 bg-gray-200 rounded w-3/4 mb-3"></div>
              <div className="h-4 bg-gray-200 rounded w-full mb-2"></div>
              <div className="h-4 bg-gray-200 rounded w-5/6"></div>
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="bg-white rounded-2xl p-6 shadow-sm text-center">
          <p className="text-[#EF4444] mb-4">{error}</p>
          <Button onClick={() => window.location.reload()} variant="outline">
            Try Again
          </Button>
        </div>
      ) : summaries.length === 0 && reportStatus !== 'running' ? (
        <div className="bg-white rounded-2xl p-6 shadow-sm text-center">
          <p className="text-[#64748B]">No article summaries found for this report.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {summaries.map((summary) => (
            <div 
              key={summary.id} 
              className="bg-white rounded-2xl p-5 shadow-sm border border-[#E2E8F0] hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    {summary.sourceName && (
                      <span className="text-xs font-medium text-[#1F6FEB] bg-[#1F6FEB]/10 px-2 py-1 rounded-full">
                        {summary.sourceName}
                      </span>
                    )}
                    {summary.publishedAt && (
                      <span className="text-xs text-[#94A3B8]">
                        {new Date(summary.publishedAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric'
                        })}
                      </span>
                    )}
                  </div>
                  
                  <h3 className="text-[#0F172A] font-medium text-lg mb-2 leading-snug">
                    {summary.title}
                  </h3>
                  
                  <p className="text-[#64748B] text-sm leading-relaxed mb-4">
                    {summary.summary}
                  </p>
                  
                  <button
                    onClick={() => handleReadMore(summary.url)}
                    className="text-white rounded-full px-4 py-1.5 text-sm font-medium transition-colors"
                    style={{ backgroundColor: getButtonColor(summary.id).bg }}
                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = getButtonColor(summary.id).hover}
                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = getButtonColor(summary.id).bg}
                  >
                    Read More
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
