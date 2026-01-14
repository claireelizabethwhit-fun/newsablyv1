import { storage } from "./storage";

const STUB_DELAY_MS = 500;

function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export async function runSourceScrollingAgentForSource(sourceRunId: number): Promise<void> {
  try {
    await storage.updateSourceRun(sourceRunId, { 
      status: "running",
      startedAt: new Date()
    });

    await delay(STUB_DELAY_MS);

    const sourceRun = await storage.getSourceRun(sourceRunId);
    if (!sourceRun) {
      throw new Error(`Source run ${sourceRunId} not found`);
    }

    const source = await storage.getSource(sourceRun.sourceId);
    const sourceName = source?.name || "Unknown Source";

    const dummyArticles = [
      {
        sourceRunId,
        sourceName,
        title: `Breaking: Major Development in ${sourceName} Coverage`,
        summary: "This is a stub summary for testing the end-to-end flow. In production, this would contain an AI-generated summary of the article content.",
        url: `https://example.com/article-${sourceRunId}-1`,
        publishedAt: new Date(),
        topics: ["Technology", "Business"],
        relevanceScore: 0.85,
        selectionReason: "High relevance to user's industry and interests"
      },
      {
        sourceRunId,
        sourceName,
        title: `Analysis: Industry Trends from ${sourceName}`,
        summary: "Another stub summary demonstrating the article summarization pipeline. Real summaries would highlight key insights and actionable information.",
        url: `https://example.com/article-${sourceRunId}-2`,
        publishedAt: new Date(),
        topics: ["Market Trends", "Strategy"],
        relevanceScore: 0.78,
        selectionReason: "Matches user's selected subtopics"
      },
      {
        sourceRunId,
        sourceName,
        title: `Report: Key Metrics and Insights`,
        summary: "Third stub article summary. The source scrolling agent would analyze multiple articles and select the most relevant ones for the user's profile.",
        url: `https://example.com/article-${sourceRunId}-3`,
        publishedAt: new Date(),
        topics: ["Analytics", "Performance"],
        relevanceScore: 0.72,
        selectionReason: "Contains actionable metrics relevant to PM role"
      }
    ];

    for (const article of dummyArticles) {
      await storage.createArticleSummary(article);
    }

    await storage.updateSourceRun(sourceRunId, {
      status: "ok",
      articlesFound: 10,
      articlesFetched: 5,
      articlesSummarized: 3,
      strategyUsed: "rss_feed",
      finishedAt: new Date()
    });

  } catch (error) {
    console.error(`Error in source scrolling agent for source run ${sourceRunId}:`, error);
    await storage.updateSourceRun(sourceRunId, {
      status: "failed",
      errorMessage: error instanceof Error ? error.message : "Unknown error",
      finishedAt: new Date()
    });
    throw error;
  }
}

export async function runInsightAgentForReport(reportRunId: number): Promise<void> {
  try {
    const reportRun = await storage.getReportRun(reportRunId);
    if (!reportRun) {
      throw new Error(`Report run ${reportRunId} not found`);
    }

    const report = await storage.getReport(reportRun.reportId);
    if (!report) {
      throw new Error(`Report ${reportRun.reportId} not found`);
    }

    await delay(STUB_DELAY_MS);

    const summaries = await storage.getArticleSummariesByReportRun(reportRunId);
    const sourcesUsed = [...new Set(summaries.map(s => s.sourceName).filter(Boolean))] as string[];

    const dummyOutput = {
      generatedAt: new Date().toISOString(),
      industry: report.industry,
      roleLevel: report.roleLevel,
      geography: report.geography,
      executiveSummary: `This week's intelligence report covers ${summaries.length} articles from ${sourcesUsed.length} sources relevant to your ${report.industry} focus.`,
      keyTakeaways: [
        "Market conditions show continued growth in key segments",
        "New regulatory developments may impact product roadmaps",
        "Competitor activity suggests shifting priorities toward AI integration"
      ],
      whatChanged: [
        "Funding environment stabilizing after Q3 volatility",
        "Enterprise adoption rates exceeding analyst projections",
        "Supply chain constraints easing in APAC region"
      ],
      whyItMatters: [
        "Product teams should prioritize AI feature development",
        "Regulatory compliance may require roadmap adjustments",
        "Market timing favorable for expansion initiatives"
      ],
      recommendedActions: [
        "Review competitive positioning against new market entrants",
        "Assess regulatory impact on current product features",
        "Consider partnership opportunities in emerging segments"
      ],
      articleCount: summaries.length,
      sourcesUsed
    };

    await storage.createReportOutput({
      reportRunId,
      outputJson: dummyOutput,
      sourcesScanned: sourcesUsed.length,
      sourceCoverage: 1.0,
      executiveSummary: dummyOutput.executiveSummary,
      keyTakeaways: dummyOutput.keyTakeaways,
      whatChanged: dummyOutput.whatChanged,
      whyItMatters: dummyOutput.whyItMatters,
      recommendedActions: dummyOutput.recommendedActions,
      sourcesUsed
    });

    await storage.updateReportRunStatus(reportRunId, "complete");
    await storage.updateReportStatus(reportRun.reportId, "complete");

  } catch (error) {
    console.error(`Error in insight agent for report run ${reportRunId}:`, error);
    
    const reportRun = await storage.getReportRun(reportRunId);
    if (reportRun) {
      await storage.updateReportRunStatus(reportRunId, "failed");
      await storage.updateReportStatus(reportRun.reportId, "failed", 
        error instanceof Error ? error.message : "Unknown error"
      );
    }
    throw error;
  }
}

export async function runReportOrchestration(reportId: number, reportRunId: number): Promise<void> {
  try {
    const sourceRuns = await storage.getSourceRunsByReportRun(reportRunId);

    for (const sourceRun of sourceRuns) {
      await runSourceScrollingAgentForSource(sourceRun.id);
    }

    await runInsightAgentForReport(reportRunId);

    console.log(`Report ${reportId} completed successfully`);
  } catch (error) {
    console.error(`Report orchestration failed for report ${reportId}:`, error);
    
    await storage.updateReportRunStatus(reportRunId, "failed");
    await storage.updateReportStatus(reportId, "failed", 
      error instanceof Error ? error.message : "Unknown error"
    );
  }
}
