import { db } from '../server/db';
import { sources, sourceIndustryMappings } from '../shared/schema';
import { safeFetch } from '../server/tool-utils';
import { eq } from 'drizzle-orm';
import Parser from 'rss-parser';

interface SourceTestResult {
  sourceId: number;
  sourceName: string;
  homepageUrl: string;
  industries: string[];
  rssResults: UrlTestResult[];
  sitemapResults: UrlTestResult[];
  overallStatus: 'success' | 'partial' | 'failed';
}

interface UrlTestResult {
  url: string;
  success: boolean;
  status?: number;
  error?: string;
  itemCount?: number;
  parseError?: string;
}

const rssParser = new Parser();

async function testRssFeed(url: string): Promise<UrlTestResult> {
  console.log(`  Testing RSS: ${url}`);
  
  const result = await safeFetch(url, { timeoutMs: 15000 });
  
  if (!result.ok) {
    return {
      url,
      success: false,
      status: result.status,
      error: result.error || `HTTP ${result.status}`,
    };
  }
  
  try {
    const feed = await rssParser.parseString(result.text!);
    return {
      url,
      success: true,
      status: result.status,
      itemCount: feed.items?.length || 0,
    };
  } catch (parseError) {
    return {
      url,
      success: false,
      status: result.status,
      parseError: (parseError as Error).message,
    };
  }
}

async function testSitemap(url: string): Promise<UrlTestResult> {
  console.log(`  Testing Sitemap: ${url}`);
  
  const result = await safeFetch(url, { timeoutMs: 15000 });
  
  if (!result.ok) {
    return {
      url,
      success: false,
      status: result.status,
      error: result.error || `HTTP ${result.status}`,
    };
  }
  
  try {
    const text = result.text!;
    const urlCount = (text.match(/<loc>/gi) || []).length;
    
    if (urlCount === 0 && !text.includes('<urlset') && !text.includes('<sitemapindex')) {
      return {
        url,
        success: false,
        status: result.status,
        parseError: 'Response does not appear to be valid XML sitemap',
      };
    }
    
    return {
      url,
      success: true,
      status: result.status,
      itemCount: urlCount,
    };
  } catch (parseError) {
    return {
      url,
      success: false,
      status: result.status,
      parseError: (parseError as Error).message,
    };
  }
}

async function testSource(source: any, industries: string[]): Promise<SourceTestResult> {
  console.log(`\nTesting source: ${source.name}`);
  
  const rssUrls: string[] = source.seedRssUrls || [];
  const sitemapUrls: string[] = source.seedSitemapUrls || [];
  
  const rssResults: UrlTestResult[] = [];
  const sitemapResults: UrlTestResult[] = [];
  
  for (const url of rssUrls) {
    const result = await testRssFeed(url);
    rssResults.push(result);
  }
  
  for (const url of sitemapUrls) {
    const result = await testSitemap(url);
    sitemapResults.push(result);
  }
  
  const allResults = [...rssResults, ...sitemapResults];
  const successCount = allResults.filter(r => r.success).length;
  
  let overallStatus: 'success' | 'partial' | 'failed';
  if (successCount === allResults.length && allResults.length > 0) {
    overallStatus = 'success';
  } else if (successCount > 0) {
    overallStatus = 'partial';
  } else {
    overallStatus = 'failed';
  }
  
  return {
    sourceId: source.id,
    sourceName: source.name,
    homepageUrl: source.homepageUrl,
    industries,
    rssResults,
    sitemapResults,
    overallStatus,
  };
}

async function main() {
  console.log('='.repeat(60));
  console.log('Source Diagnostic Test');
  console.log('='.repeat(60));
  console.log(`Started at: ${new Date().toISOString()}\n`);
  
  const allSources = await db.select().from(sources).where(eq(sources.isActive, true));
  
  const industryMappings = await db.select().from(sourceIndustryMappings);
  
  const sourceIndustriesMap = new Map<number, string[]>();
  for (const mapping of industryMappings) {
    const existing = sourceIndustriesMap.get(mapping.sourceId) || [];
    existing.push(mapping.industry);
    sourceIndustriesMap.set(mapping.sourceId, existing);
  }
  
  const results: SourceTestResult[] = [];
  
  for (const source of allSources) {
    const industries = sourceIndustriesMap.get(source.id) || [];
    const result = await testSource(source, industries);
    results.push(result);
  }
  
  console.log('\n' + '='.repeat(60));
  console.log('SUMMARY');
  console.log('='.repeat(60));
  
  const successful = results.filter(r => r.overallStatus === 'success');
  const partial = results.filter(r => r.overallStatus === 'partial');
  const failed = results.filter(r => r.overallStatus === 'failed');
  
  console.log(`\nTotal sources tested: ${results.length}`);
  console.log(`✅ Fully working: ${successful.length}`);
  console.log(`⚠️ Partial success: ${partial.length}`);
  console.log(`❌ Failed: ${failed.length}`);
  
  if (successful.length > 0) {
    console.log('\n--- WORKING SOURCES ---');
    for (const r of successful) {
      const rssItems = r.rssResults.map(rr => rr.itemCount || 0).reduce((a, b) => a + b, 0);
      const sitemapItems = r.sitemapResults.map(sr => sr.itemCount || 0).reduce((a, b) => a + b, 0);
      console.log(`✅ ${r.sourceName} [${r.industries.join(', ')}]`);
      console.log(`   RSS items: ${rssItems}, Sitemap URLs: ${sitemapItems}`);
    }
  }
  
  if (partial.length > 0) {
    console.log('\n--- PARTIALLY WORKING SOURCES ---');
    for (const r of partial) {
      console.log(`\n⚠️ ${r.sourceName} [${r.industries.join(', ')}]`);
      for (const rss of r.rssResults) {
        const status = rss.success ? '✅' : '❌';
        const detail = rss.success 
          ? `${rss.itemCount} items` 
          : (rss.error || rss.parseError || 'Unknown error');
        console.log(`   ${status} RSS: ${rss.url}`);
        console.log(`      ${detail}`);
      }
      for (const sitemap of r.sitemapResults) {
        const status = sitemap.success ? '✅' : '❌';
        const detail = sitemap.success 
          ? `${sitemap.itemCount} URLs` 
          : (sitemap.error || sitemap.parseError || 'Unknown error');
        console.log(`   ${status} Sitemap: ${sitemap.url}`);
        console.log(`      ${detail}`);
      }
    }
  }
  
  if (failed.length > 0) {
    console.log('\n--- FAILED SOURCES ---');
    for (const r of failed) {
      console.log(`\n❌ ${r.sourceName} [${r.industries.join(', ')}]`);
      for (const rss of r.rssResults) {
        console.log(`   ❌ RSS: ${rss.url}`);
        console.log(`      Error: ${rss.error || rss.parseError || 'Unknown error'}`);
      }
      for (const sitemap of r.sitemapResults) {
        console.log(`   ❌ Sitemap: ${sitemap.url}`);
        console.log(`      Error: ${sitemap.error || sitemap.parseError || 'Unknown error'}`);
      }
    }
  }
  
  console.log('\n' + '='.repeat(60));
  console.log(`Completed at: ${new Date().toISOString()}`);
  console.log('='.repeat(60));
  
  process.exit(0);
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
