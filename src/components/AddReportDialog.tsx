import { useState } from 'react';
import { FileText, TrendingUp, Bell, Sparkles } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from './ui/dialog';
import { Button } from './ui/button';

export interface AddReportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const reportTypes = [
  {
    id: 'competitor',
    title: 'Competitor Report',
    description: 'Track and analyze competitor activities and market positioning',
    icon: TrendingUp,
    color: '#1F6FEB',
    bgColor: 'bg-[#1F6FEB]/10'
  },
  {
    id: 'breaking-news',
    title: 'Breaking News Report',
    description: 'Stay updated with real-time industry news and urgent alerts',
    icon: Bell,
    color: '#FF6B6B',
    bgColor: 'bg-[#FF6B6B]/10'
  },
  {
    id: 'new-noteworthy',
    title: 'New & Noteworthy Report',
    description: 'Discover emerging trends and noteworthy industry developments',
    icon: Sparkles,
    color: '#2DD4BF',
    bgColor: 'bg-[#2DD4BF]/10'
  }
];

export function AddReportDialog({ open, onOpenChange }: AddReportDialogProps) {
  const [showComingSoonDialog, setShowComingSoonDialog] = useState(false);
  const [selectedFeature, setSelectedFeature] = useState('');

  const featureNameMap: Record<string, string> = {
    'competitor': 'competitor_report',
    'breaking-news': 'breaking_news_report',
    'new-noteworthy': 'new_noteworthy_report',
  };

  const featureDisplayMap: Record<string, string> = {
    'competitor': 'Competitor Reports',
    'breaking-news': 'Breaking News Reports',
    'new-noteworthy': 'New & Noteworthy Reports',
  };

  const handleSelectReport = async (reportId: string) => {
    setSelectedFeature(reportId);
    setShowComingSoonDialog(true);
    
    try {
      await fetch('/api/track/feature-interest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ featureName: featureNameMap[reportId] }),
      });
    } catch (error) {
      console.error('Failed to track feature interest:', error);
    }
  };

  const handleCloseComingSoon = () => {
    setShowComingSoonDialog(false);
    onOpenChange(false);
  };

  return (
    <>
      <Dialog open={open && !showComingSoonDialog} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-[425px] bg-white rounded-[20px]">
          <DialogHeader>
            <DialogTitle className="text-[#0F172A]">Add New Report</DialogTitle>
            <DialogDescription className="text-[#64748B]">
              Choose a report type to add to your dashboard
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-3 mt-4">
            {reportTypes.map((report) => {
              const Icon = report.icon;
              return (
                <button
                  key={report.id}
                  onClick={() => handleSelectReport(report.id)}
                  className="w-full bg-white border border-[#E2E8F0] rounded-[16px] p-4 hover:border-[#1F6FEB] hover:bg-[#F8FAFC] transition-all text-left group"
                >
                  <div className="flex items-start gap-3">
                    <div 
                      className={`w-10 h-10 ${report.bgColor} rounded-[12px] flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform`}
                    >
                      <Icon className="w-5 h-5" style={{ color: report.color }} />
                    </div>
                    <div className="flex-1">
                      <h3 className="text-[#0F172A] mb-1">{report.title}</h3>
                      <p className="text-sm text-[#64748B]">{report.description}</p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showComingSoonDialog} onOpenChange={setShowComingSoonDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Coming Soon</DialogTitle>
            <DialogDescription className="pt-2">
              {featureDisplayMap[selectedFeature]} aren't yet available but we're working on it and will let you know when they are.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end pt-4">
            <Button 
              onClick={handleCloseComingSoon}
              className="bg-[#1F6FEB] hover:bg-[#1557c0] text-white rounded-full px-6"
            >
              Got it
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}