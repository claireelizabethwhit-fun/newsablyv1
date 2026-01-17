import { Router } from "express";
import { toolAuth } from "./auth";
import { storage } from "./storage";
import {
  discoverSourceEndpoints,
  fetchFeedItems,
  fetchSitemapUrls,
  discoverHomepageArticles,
  fetchArticle,
  fetchArticlesBatch,
  storeArticleSummary,
  listArticleSummaries,
} from "./tool-handlers";

const router = Router();

router.use(toolAuth);

router.get("/sources", async (req, res) => {
  try {
    const { industry } = req.query;
    if (industry && typeof industry === 'string') {
      const sources = await storage.getSourcesByIndustry(industry);
      return res.json(sources);
    }
    const sources = await storage.getSources();
    res.json(sources);
  } catch (error) {
    console.error("Error fetching sources:", error);
    res.status(500).json({ error: "Failed to fetch sources" });
  }
});

router.post("/discover_source_endpoints", async (req, res) => {
  const result = await discoverSourceEndpoints(req.body);
  res.json(result);
});

router.post("/fetch_feed_items", async (req, res) => {
  const result = await fetchFeedItems(req.body);
  res.json(result);
});

router.post("/fetch_sitemap_urls", async (req, res) => {
  const result = await fetchSitemapUrls(req.body);
  res.json(result);
});

router.post("/discover_homepage_articles", async (req, res) => {
  const result = await discoverHomepageArticles(req.body);
  res.json(result);
});

router.post("/fetch_article", async (req, res) => {
  const result = await fetchArticle(req.body);
  res.json(result);
});

router.post("/fetch_articles_batch", async (req, res) => {
  const result = await fetchArticlesBatch(req.body);
  res.json(result);
});

router.post("/store_article_summary", async (req, res) => {
  const result = await storeArticleSummary(req.body);
  res.json(result);
});

router.post("/list_article_summaries", async (req, res) => {
  const result = await listArticleSummaries(req.body);
  res.json(result);
});

export default router;
