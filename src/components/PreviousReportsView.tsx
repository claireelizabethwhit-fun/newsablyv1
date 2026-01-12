import { ChevronRight, FileText, Calendar } from 'lucide-react';

interface PreviousReport {
  id: string;
  date: string;
  insightCount: number;
  topInsight: string;
  readTime: string;
}

// Mock data for previous reports
const previousReports: PreviousReport[] = [
  {
    id: '1',
    date: 'December 8, 2025',
    insightCount: 8,
    topInsight: 'Feature adoption increased 35% after UI refresh',
    readTime: '5 min read'
  },
  {
    id: '2',
    date: 'December 7, 2025',
    insightCount: 6,
    topInsight: 'Customer feedback indicates strong demand for API access',
    readTime: '4 min read'
  },
  {
    id: '3',
    date: 'December 6, 2025',
    insightCount: 7,
    topInsight: 'Competitive analysis reveals pricing strategy gaps',
    readTime: '6 min read'
  },
  {
    id: '4',
    date: 'December 5, 2025',
    insightCount: 9,
    topInsight: 'User retention improves with personalized onboarding',
    readTime: '5 min read'
  },
  {
    id: '5',
    date: 'December 4, 2025',
    insightCount: 5,
    topInsight: 'Mobile conversion rates up 28% this quarter',
    readTime: '3 min read'
  },
  {
    id: '6',
    date: 'December 3, 2025',
    insightCount: 7,
    topInsight: 'Enterprise clients request advanced security features',
    readTime: '5 min read'
  },
  {
    id: '7',
    date: 'December 2, 2025',
    insightCount: 6,
    topInsight: 'Product-led growth strategy shows positive results',
    readTime: '4 min read'
  }
];

export function PreviousReportsView() {
  return (
    <div className="px-4 lg:px-5 pt-6">
      {/* Header */}
      <div className="mb-6">
        <h2 className="text-[#0F172A] mb-1 text-[31px] font-medium">Report History</h2>
        <p className="text-[#64748B]">Browse through past insights and reports</p>
      </div>

      {/* Reports List */}
      <div className="space-y-3">
        {previousReports.map((report) => (
          <button
            key={report.id}
            className="w-full bg-white rounded-2xl p-4 border border-[#E2E8F0] hover:border-[#1F6FEB] hover:shadow-md transition-all duration-200 text-left group"
            onClick={() => console.log(`Viewing report ${report.id}`)}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 flex-1 min-w-0">
                {/* Icon */}
                <div className="w-10 h-10 bg-gradient-to-br from-[#1F6FEB]/10 to-[#1557c0]/10 rounded-xl flex items-center justify-center flex-shrink-0">
                  <FileText className="w-5 h-5 text-[#1F6FEB]" />
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <Calendar className="w-3.5 h-3.5 text-[#64748B]" />
                    <span className="text-sm text-[#64748B]">{report.date}</span>
                  </div>
                  <p className="text-[#0F172A] mb-2 line-clamp-2">{report.topInsight}</p>
                  <div className="flex items-center gap-3 text-xs text-[#64748B]">
                    <span>{report.insightCount} insights</span>
                    <span>•</span>
                    <span>{report.readTime}</span>
                  </div>
                </div>
              </div>

              {/* Arrow */}
              <ChevronRight className="w-5 h-5 text-[#64748B] group-hover:text-[#1F6FEB] transition-colors flex-shrink-0" />
            </div>
          </button>
        ))}
      </div>

      {/* Load More */}
      <button className="w-full mt-6 py-3 text-[#1F6FEB] hover:bg-[#1F6FEB]/5 rounded-xl transition-colors">
        Load More Reports
      </button>
    </div>
  );
}