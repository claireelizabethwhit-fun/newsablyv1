import { useState, useEffect } from 'react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from './ui/tabs';
import { FileText, Menu, User, Settings, Plus, ChevronRight, LogOut, Rss, Sliders, Clock, CalendarDays } from 'lucide-react';
import { CurrentReportView } from './CurrentReportView';
import { PreviousReportsView } from './PreviousReportsView';
import { InsightsDetailView } from './InsightsDetailView';
import { DailyReportView } from './DailyReportView';
import { ManageAccountView } from './ManageAccountView';
import { AddReportDialog } from './AddReportDialog';
import { EmailNotificationPrompt } from './EmailNotificationPrompt';
import { PreferencesUpdateFlow } from './PreferencesUpdateFlow';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
} from './ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from './ui/dialog';
import { Button } from './ui/button';

interface ReportScreenProps {
  onLogout?: () => void;
  onboardingReportId?: number | null;
  onOnboardingViewed?: () => void;
}

export function ReportScreen({ onLogout, onboardingReportId, onOnboardingViewed }: ReportScreenProps) {
  const [reportView, setReportView] = useState<'daily' | 'weekly'>('daily');
  const [activeTab, setActiveTab] = useState('current');
  const [showInsightsDetail, setShowInsightsDetail] = useState(false);
  const [showManageAccount, setShowManageAccount] = useState(false);
  const [showAddReportDialog, setShowAddReportDialog] = useState(false);
  const [showNotificationBell, setShowNotificationBell] = useState(false);
  const [notificationPopoverOpen, setNotificationPopoverOpen] = useState(false);
  const [currentReportId, setCurrentReportId] = useState<number | null>(null);
  const [topicFilter, setTopicFilter] = useState<string | undefined>(undefined);
  const [isLoadingInitialReport, setIsLoadingInitialReport] = useState(true);
  const [showCustomSourceDialog, setShowCustomSourceDialog] = useState(false);
  const [scrollToEmailSection, setScrollToEmailSection] = useState(false);
  const [showManageReportsModal, setShowManageReportsModal] = useState(false);
  const [showPreferencesFlow, setShowPreferencesFlow] = useState(false);
  const [currentReportHasSummariesOnly, setCurrentReportHasSummariesOnly] = useState(false);
  const [isGeneratingNewReport, setIsGeneratingNewReport] = useState(false);
  const [lastReportIdBeforeUpdate, setLastReportIdBeforeUpdate] = useState<number | null>(null);

  // Check if notification bell should be shown (not permanently dismissed or within 30-day snooze)
  useEffect(() => {
    const permanentlyDismissed = localStorage.getItem('notification_bell_dismissed_permanently');
    const snoozedUntil = localStorage.getItem('notification_bell_snoozed_until');
    
    if (permanentlyDismissed === 'true') {
      setShowNotificationBell(false);
    } else if (snoozedUntil) {
      const snoozeDate = new Date(snoozedUntil);
      if (new Date() < snoozeDate) {
        setShowNotificationBell(false);
      } else {
        localStorage.removeItem('notification_bell_snoozed_until');
        setShowNotificationBell(true);
      }
    } else {
      setShowNotificationBell(true);
    }
  }, []);

  // Track if we've handled onboarding to prevent fetch override
  const [hasHandledOnboarding, setHasHandledOnboarding] = useState(false);

  // Handle onboarding completion - show the summaries detail view directly
  useEffect(() => {
    console.log('[REPORT] onboardingReportId:', onboardingReportId, 'hasHandledOnboarding:', hasHandledOnboarding);
    if (onboardingReportId && !hasHandledOnboarding) {
      console.log('[REPORT] Setting up onboarding view for report:', onboardingReportId);
      setCurrentReportId(onboardingReportId);
      setCurrentReportHasSummariesOnly(true);
      setShowInsightsDetail(true);
      setIsLoadingInitialReport(false);
      setHasHandledOnboarding(true);
      onOnboardingViewed?.();
    }
  }, [onboardingReportId, hasHandledOnboarding, onOnboardingViewed]);

  // Fetch the most recent report on mount (skip if coming from onboarding)
  useEffect(() => {
    if (onboardingReportId || hasHandledOnboarding) return;
    
    const fetchMostRecentReport = async () => {
      try {
        const response = await fetch(`/api/reports/with-outputs?type=${reportView}`, {
          credentials: 'include'
        });
        if (response.ok) {
          const reports = await response.json();
          if (reports.length > 0) {
            const mostRecentReport = reports[0];
            setCurrentReportId(mostRecentReport.id);
            
            // If the report has article summaries but no outputs, auto-show InsightsDetailView
            if (mostRecentReport.hasSummariesOnly) {
              setCurrentReportHasSummariesOnly(true);
              setShowInsightsDetail(true);
            }
          } else {
            setCurrentReportId(null);
          }
        }
      } catch (error) {
        console.error('Failed to fetch reports:', error);
      } finally {
        setIsLoadingInitialReport(false);
      }
    };
    setIsLoadingInitialReport(true);
    fetchMostRecentReport();
  }, [onboardingReportId, hasHandledOnboarding, reportView]);

  // Poll for new report after preferences update
  useEffect(() => {
    if (!isGeneratingNewReport) return;
    
    const pollInterval = setInterval(async () => {
      try {
        const response = await fetch(`/api/reports/with-outputs?type=${reportView}`, {
          credentials: 'include'
        });
        if (response.ok) {
          const reports = await response.json();
          if (reports.length > 0) {
            const mostRecentReport = reports[0];
            // Check if we have a NEW report (different ID from before update, or any report if there was none)
            if (lastReportIdBeforeUpdate === null || mostRecentReport.id !== lastReportIdBeforeUpdate) {
              // New report found! Stop polling and show it
              setIsGeneratingNewReport(false);
              setLastReportIdBeforeUpdate(null);
              setCurrentReportId(mostRecentReport.id);
              setActiveTab('current');
              
              // Show the InsightsDetailView if it only has summaries (no insights yet)
              if (mostRecentReport.hasSummariesOnly) {
                setCurrentReportHasSummariesOnly(true);
                setShowInsightsDetail(true);
              } else {
                setCurrentReportHasSummariesOnly(false);
                setShowInsightsDetail(false);
              }
            }
          }
        }
      } catch (error) {
        console.error('Failed to poll for new report:', error);
      }
    }, 5000); // Poll every 5 seconds
    
    // Stop polling after 5 minutes max
    const timeout = setTimeout(() => {
      setIsGeneratingNewReport(false);
      setLastReportIdBeforeUpdate(null);
    }, 300000);
    
    return () => {
      clearInterval(pollInterval);
      clearTimeout(timeout);
    };
  }, [isGeneratingNewReport, lastReportIdBeforeUpdate]);

  // Track insight polling state
  const [insightPollingActive, setInsightPollingActive] = useState(false);
  const [insightError, setInsightError] = useState<string | null>(null);

  // Poll for insight completion when viewing a report that only has summaries
  useEffect(() => {
    if (!currentReportHasSummariesOnly || !currentReportId) {
      setInsightPollingActive(false);
      return;
    }
    
    setInsightPollingActive(true);
    setInsightError(null);
    let stopped = false;
    
    const pollInterval = setInterval(async () => {
      if (stopped) return;
      
      try {
        const response = await fetch(`/api/reports/${currentReportId}/insight-status`, {
          credentials: 'include'
        });
        if (response.ok) {
          const status = await response.json();
          
          if (status.status === 'completed' && status.hasOutput) {
            // Insights are ready! Transition to the report view
            console.log('[REPORT] Insights ready for report:', currentReportId);
            stopped = true;
            setInsightPollingActive(false);
            setCurrentReportHasSummariesOnly(false);
            setShowInsightsDetail(false);
            setActiveTab('current');
          } else if (status.status === 'failed') {
            // Insight generation failed
            console.error('[REPORT] Insight generation failed:', status.error);
            stopped = true;
            setInsightPollingActive(false);
            setInsightError(status.error || 'Insight generation failed');
          }
        }
      } catch (error) {
        console.error('Failed to poll for insight status:', error);
      }
    }, 5000); // Poll every 5 seconds
    
    // Stop polling after 10 minutes max
    const timeout = setTimeout(() => {
      if (!stopped) {
        console.log('[REPORT] Insight polling timeout for report:', currentReportId);
        stopped = true;
        setInsightPollingActive(false);
      }
    }, 600000);
    
    return () => {
      stopped = true;
      clearInterval(pollInterval);
      clearTimeout(timeout);
    };
  }, [currentReportHasSummariesOnly, currentReportId]);

  // Handle navigation to insights detail view
  const handleViewInsights = (reportId: number, topicFilter?: string) => {
    setCurrentReportId(reportId);
    setTopicFilter(topicFilter);
    setShowInsightsDetail(true);
  };

  // Handle back navigation from insights detail
  const handleBackToReport = () => {
    setShowInsightsDetail(false);
    setTopicFilter(undefined);
    setCurrentReportHasSummariesOnly(false);
  };

  // Handle clearing the topic filter
  const handleClearFilter = () => {
    setTopicFilter(undefined);
  };

  // Handle navigation to manage account
  const handleManageAccount = () => {
    setShowManageAccount(true);
  };

  // Handle back navigation from manage account
  const handleBackFromAccount = (enabledNotifications?: boolean) => {
    setShowManageAccount(false);
    handleAccountPageClosed(enabledNotifications || false);
  };

  // Handle add news source click (tracking)
  const handleAddNewsSource = async () => {
    setShowCustomSourceDialog(true);
    try {
      await fetch('/api/track/feature-interest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ featureName: 'custom_news_source' }),
      });
    } catch (error) {
      console.error('Failed to track feature interest:', error);
    }
  };

  // Handle add report options
  const handleAddReport = () => {
    setShowAddReportDialog(true);
  };

  // Handle notification "Yes" - navigate to email notifications section
  const handleNotificationYes = () => {
    setNotificationPopoverOpen(false);
    setShowNotificationBell(false);
    setScrollToEmailSection(true);
    setShowManageAccount(true);
  };

  // Handle notification "No" - snooze the bell for 30 days
  const handleNotificationNo = () => {
    setNotificationPopoverOpen(false);
    setShowNotificationBell(false);
    const snoozeUntil = new Date();
    snoozeUntil.setDate(snoozeUntil.getDate() + 30);
    localStorage.setItem('notification_bell_snoozed_until', snoozeUntil.toISOString());
  };

  // Handle when user enables email notifications - permanently dismiss bell
  const handleEmailEnabled = () => {
    localStorage.setItem('notification_bell_dismissed_permanently', 'true');
    setShowNotificationBell(false);
  };

  // Handle when user leaves account page without enabling notifications - snooze for 30 days
  const handleAccountPageClosed = (enabledNotifications: boolean) => {
    setScrollToEmailSection(false);
    if (!enabledNotifications) {
      const snoozeUntil = new Date();
      snoozeUntil.setDate(snoozeUntil.getDate() + 30);
      localStorage.setItem('notification_bell_snoozed_until', snoozeUntil.toISOString());
    }
  };

  // Handle selecting a report from Previous Reports
  const handleSelectReport = (reportId: number, hasSummariesOnly?: boolean) => {
    setCurrentReportId(reportId);
    setActiveTab('current');
    
    // If the report only has summaries (no insights yet), show the InsightsDetailView
    if (hasSummariesOnly) {
      setCurrentReportHasSummariesOnly(true);
      setShowInsightsDetail(true);
    } else {
      setCurrentReportHasSummariesOnly(false);
      setShowInsightsDetail(false);
    }
  };

  // Handle Manage Reports click
  const handleManageReports = () => {
    setShowManageReportsModal(true);
  };

  // Handle preferences update complete - start polling for new report
  const handlePreferencesComplete = () => {
    // Save the current report ID so we can detect when a new one appears
    setLastReportIdBeforeUpdate(currentReportId);
    setIsGeneratingNewReport(true);
    setShowPreferencesFlow(false);
    // Ensure user sees the loading state on the current tab
    setActiveTab('current');
    setShowInsightsDetail(false);
    setShowManageAccount(false);
  };

  // Handle preferences update cancel
  const handlePreferencesCancel = () => {
    setShowPreferencesFlow(false);
  };

  // Handle tab change - clear insights detail when switching to previous reports
  const handleTabChange = (value: string) => {
    setActiveTab(value);
    if (value === 'previous') {
      setShowInsightsDetail(false);
    }
  };

  // Show preferences update flow if active
  if (showPreferencesFlow) {
    return (
      <PreferencesUpdateFlow
        onComplete={handlePreferencesComplete}
        onCancel={handlePreferencesCancel}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F9FA]">
      {/* Header */}
      <header className="bg-white border-b border-[#E2E8F0] sticky top-0 z-10">
        <div className="px-5 lg:px-6 py-5 flex items-center justify-between">
          <button 
            onClick={() => {
              setActiveTab('current');
              setShowInsightsDetail(false);
              setShowManageAccount(false);
              setTopicFilter(undefined);
              setCurrentReportHasSummariesOnly(false);
            }}
            className="flex items-center gap-3 cursor-pointer hover:opacity-80 transition-opacity"
          >
            <div className="w-11 h-11 bg-gradient-to-br from-[#1F6FEB] to-[#1557c0] rounded-[14px] flex items-center justify-center">
              <FileText className="w-5 h-5 text-white" />
            </div>
            <div className="text-left">
              <h1 className="text-[#0F172A]">Newsably</h1>
              <p className="text-[#64748B] text-sm">Real world insights, delivered</p>
            </div>
          </button>
          
          {/* Right side icons */}
          <div className="flex items-center gap-2">
            {/* Account Dropdown Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="w-10 h-10 rounded-full bg-[#F8FAFC] flex items-center justify-center hover:bg-[#E2E8F0] transition-colors">
                  <User className="w-5 h-5 text-[#64748B]" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 bg-white">
                <DropdownMenuItem 
                  onClick={handleManageAccount}
                  className="cursor-pointer"
                >
                  <Settings className="w-4 h-4 mr-2" />
                  Manage Account
                </DropdownMenuItem>
                
                <DropdownMenuItem 
                  onClick={handleManageReports}
                  className="cursor-pointer"
                >
                  <Sliders className="w-4 h-4 mr-2" />
                  Manage Reports
                </DropdownMenuItem>
                
                <DropdownMenuSeparator />
                
                <DropdownMenuItem 
                  onClick={handleAddReport}
                  className="cursor-pointer"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Reports
                </DropdownMenuItem>
                
                <DropdownMenuItem 
                  onClick={handleAddNewsSource}
                  className="cursor-pointer"
                >
                  <Rss className="w-4 h-4 mr-2" />
                  + Add News Source
                </DropdownMenuItem>
                
                <DropdownMenuSeparator />
                
                <DropdownMenuItem 
                  onClick={onLogout}
                  className="cursor-pointer text-[#FF6B6B]"
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  Log Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      {/* Report View Navigation */}
      <div className="bg-white px-5 lg:px-6 pt-4 pb-2">
        <div className="flex gap-2">
          <button
            onClick={() => { setReportView('daily'); setActiveTab('current'); setShowInsightsDetail(false); setCurrentReportId(null); setIsLoadingInitialReport(true); }}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium transition-all ${
              reportView === 'daily'
                ? 'bg-[#1F6FEB] text-white'
                : 'text-[#64748B] hover:bg-[#F1F5F9]'
            }`}
          >
            <Clock className="w-4 h-4" />
            Daily Update
          </button>
          <button
            onClick={() => { setReportView('weekly'); setActiveTab('current'); setShowInsightsDetail(false); setCurrentReportId(null); setIsLoadingInitialReport(true); }}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium transition-all ${
              reportView === 'weekly'
                ? 'bg-[#1F6FEB] text-white'
                : 'text-[#64748B] hover:bg-[#F1F5F9]'
            }`}
          >
            <CalendarDays className="w-4 h-4" />
            Weekly Insight
          </button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="bg-white px-5 lg:px-6 py-4">
        <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
          <TabsList className="w-full h-auto bg-[#F8FAFC] p-1.5 rounded-[16px] border-0">
            <TabsTrigger 
              value="current" 
              className="flex-1 h-11 rounded-[12px] border-0 text-[#64748B] data-[state=active]:bg-white data-[state=active]:text-[#1F6FEB] data-[state=active]:shadow-sm bg-transparent transition-all duration-200"
            >
              Current Report
            </TabsTrigger>
            <TabsTrigger 
              value="previous" 
              className="flex-1 h-11 rounded-[12px] border-0 text-[#64748B] data-[state=active]:bg-white data-[state=active]:text-[#1F6FEB] data-[state=active]:shadow-sm bg-transparent transition-all duration-200"
            >
              Previous Reports
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Content */}
      <main className="pb-6">
        {showManageAccount ? (
          <ManageAccountView 
            onBack={handleBackFromAccount}
            scrollToEmailSection={scrollToEmailSection}
            onEmailEnabled={handleEmailEnabled}
            onLogout={onLogout}
          />
        ) : showInsightsDetail && currentReportId ? (
          <InsightsDetailView 
            reportId={currentReportId} 
            topicFilter={topicFilter}
            onBack={handleBackToReport}
            onClearFilter={handleClearFilter}
            isProcessingReport={currentReportHasSummariesOnly}
          />
        ) : (
          <>
            {activeTab === 'current' ? (
              isLoadingInitialReport ? (
                <div className="flex items-center justify-center min-h-[300px]">
                  <div className="w-8 h-8 border-4 border-[#1F6FEB] border-t-transparent rounded-full animate-spin"></div>
                </div>
              ) : isGeneratingNewReport && (currentReportId === lastReportIdBeforeUpdate || currentReportId === null) ? (
                <div className="flex flex-col items-center justify-center min-h-[300px] text-[#64748B]">
                  <div className="w-12 h-12 border-4 border-[#1F6FEB] border-t-transparent rounded-full animate-spin mb-4"></div>
                  <p className="text-lg font-medium text-[#0F172A]">Generating your new report...</p>
                  <p className="text-sm mt-2 text-center max-w-md">
                    We're scanning news sources based on your updated preferences. This usually takes a minute or two.
                  </p>
                </div>
              ) : reportView === 'daily' ? (
                <DailyReportView 
                  reportId={currentReportId}
                  onViewInsights={() => currentReportId && handleViewInsights(currentReportId)}
                  onViewPreviousReport={() => setActiveTab('previous')}
                />
              ) : currentReportId ? (
                <CurrentReportView 
                  reportId={currentReportId}
                  onViewInsights={handleViewInsights} 
                />
              ) : (
                <div className="flex flex-col items-center justify-center min-h-[300px] text-[#64748B]">
                  <FileText className="w-12 h-12 mb-4 opacity-50" />
                  <p>No reports available yet</p>
                </div>
              )
            ) : (
              <PreviousReportsView 
                onSelectReport={handleSelectReport}
                currentReportId={currentReportId}
                reportType={reportView}
              />
            )}
          </>
        )}
      </main>

      {/* Add Report Dialog */}
      <AddReportDialog 
        open={showAddReportDialog} 
        onOpenChange={setShowAddReportDialog}
      />

      {/* Custom Source Coming Soon Dialog */}
      <Dialog open={showCustomSourceDialog} onOpenChange={setShowCustomSourceDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Coming Soon</DialogTitle>
            <DialogDescription className="pt-2">
              Custom sources aren't yet available but we're working on it and will let you know when they are.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end pt-4">
            <Button 
              onClick={() => setShowCustomSourceDialog(false)}
              className="bg-[#1F6FEB] hover:bg-[#1557c0] text-white rounded-full px-6"
            >
              Got it
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Manage Reports Modal */}
      <Dialog open={showManageReportsModal} onOpenChange={setShowManageReportsModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold text-[#0F172A]">Manage Reports</DialogTitle>
            <DialogDescription className="pt-2 text-[#64748B]">
              Update your personalization settings to get more relevant insights. You can change your industry, interests, role level, and geographic focus at any time.
            </DialogDescription>
          </DialogHeader>
          <div className="pt-4 space-y-3">
            <Button 
              onClick={() => {
                setShowManageReportsModal(false);
                setShowPreferencesFlow(true);
              }}
              className="w-full h-12 bg-[#1F6FEB] hover:bg-[#1557c0] text-white rounded-xl"
            >
              <Sliders className="w-4 h-4 mr-2" />
              Update Report Settings
            </Button>
            <Button 
              variant="ghost"
              onClick={() => setShowManageReportsModal(false)}
              className="w-full h-10 text-[#64748B] hover:bg-[#F1F5F9] rounded-xl"
            >
              Cancel
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Floating Notification Bell - Bottom Right */}
      {showNotificationBell && (
        <div className="fixed bottom-6 right-4 z-50">
          <EmailNotificationPrompt
            open={notificationPopoverOpen}
            onOpenChange={setNotificationPopoverOpen}
            onYes={handleNotificationYes}
            onNo={handleNotificationNo}
          />
        </div>
      )}
    </div>
  );
}