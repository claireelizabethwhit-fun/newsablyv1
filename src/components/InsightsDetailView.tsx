import { useState, useEffect } from 'react';
import { ArrowLeft, X } from 'lucide-react';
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

export interface InsightsDetailViewProps {
  reportId: number;
  topicFilter?: string;
  onBack: () => void;
  onClearFilter?: () => void;
}

export function InsightsDetailView({ reportId, topicFilter, onBack, onClearFilter }: InsightsDetailViewProps) {
  const [summaries, setSummaries] = useState<ArticleSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchSummaries = async () => {
      setLoading(true);
      setError(null);
      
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
        
        const data = await response.json();
        setSummaries(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load summaries');
      } finally {
        setLoading(false);
      }
    };

    fetchSummaries();
  }, [reportId, topicFilter]);

  const handleReadMore = (url: string) => {
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="px-4 lg:px-5 pt-6">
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
        
        <h2 className="text-[#0F172A] mb-2 text-[31px] font-medium">Detailed Insights</h2>
        <p className="text-[#64748B]">
          {loading ? 'Loading...' : `${summaries.length} article ${summaries.length === 1 ? 'summary' : 'summaries'}`}
        </p>
      </div>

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
      ) : summaries.length === 0 ? (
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
