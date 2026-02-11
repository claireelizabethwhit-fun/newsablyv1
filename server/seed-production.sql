-- ============================================
-- Production Data Sync Script
-- ============================================

-- STEP 1: Insert missing sources (IDs 27-71)
INSERT INTO sources (id, name, homepage_url, allowed_domains, seed_rss_urls, seed_sitemap_urls, is_active) VALUES
(27, 'FinTech Futures', 'https://www.fintechfutures.com', '["https://fintechfutures.com","https://www.fintechfutures.com"]', '["https://www.fintechfutures.com/feed/"]', '["https://www.fintechfutures.com/sitemap_index.xml"]', true),
(28, 'The Block', 'https://www.theblock.co', '["https://theblock.co","https://www.theblock.com"]', '["https://www.theblock.co/rss.xml"]', '["https://www.theblock.co/sitemap.xml"]', true),
(29, 'Insurance Business', 'https://www.insurancebusinessmag.com', '["https://insurancebusinessmag.com","https://www.insurancebusinessmag.com"]', '["https://www.insurancebusinessmag.com/rss/"]', '["https://www.insurancebusinessmag.com/sitemap.xml"]', true),
(30, 'Digital Insurance', 'https://www.dig-in.com', '["https://dig-in.com","https://www.dig-in.com"]', '["https://www.dig-in.com/rss"]', '["https://www.dig-in.com/sitemap.xml"]', true),
(31, 'Coverager', 'https://coverager.com', '["https://coverager.com"]', '["https://coverager.com/feed/"]', '["https://coverager.com/sitemap_index.xml"]', true),
(32, 'InsurTech Digital', 'https://insurtechdigital.com', '["https://insurtechdigital.com"]', '["https://insurtechdigital.com/feed"]', '["https://insurtechdigital.com/sitemap.xml"]', true),
(33, 'HR Dive', 'https://www.hrdive.com', '["https://hrdive.com","https://www.hrdive.com"]', '["https://www.hrdive.com/feeds/news/"]', '["https://www.hrdive.com/sitemap.xml"]', true),
(34, 'WorkLife', 'https://www.worklife.news', '["https://worklife.news"]', '["https://www.worklife.news/feed/"]', '["https://www.worklife.news/sitemap.xml"]', true),
(35, 'People Managing People', 'https://peoplemanagingpeople.com', '["https://peoplemanagingpeople.com"]', '["https://peoplemanagingpeople.com/feed/"]', '["https://peoplemanagingpeople.com/sitemap.xml"]', true),
(36, 'Recruiting Daily', 'https://recruitingdaily.com', '["https://recruitingdaily.com"]', '["https://recruitingdaily.com/feed/"]', '["https://recruitingdaily.com/sitemap.xml"]', true),
(37, 'Healthcare Dive', 'https://www.healthcaredive.com', '["https://healthcaredive.com","https://www.healthcaredive.com"]', '["https://www.healthcaredive.com/feeds/news/"]', '["https://www.healthcaredive.com/sitemap.xml"]', true),
(38, 'MedCity News', 'https://medcitynews.com', '["https://medcitynews.com"]', '["https://medcitynews.com/feed/"]', '["https://medcitynews.com/sitemap.xml"]', true),
(39, 'MarTech.org', 'https://martech.org', '["https://martech.org"]', '["https://martech.org/feed/"]', '["https://martech.org/sitemap.xml"]', true),
(40, 'Sales Hacker', 'https://www.saleshacker.com', '["https://saleshacker.com"]', '["https://www.saleshacker.com/feed/"]', '["https://www.saleshacker.com/sitemap.xml"]', true),
(41, 'Canary Media', 'https://www.canarymedia.com', '["https://canarymedia.com","https://www.canarymedia.com"]', '["https://www.canarymedia.com/rss"]', '["https://www.canarymedia.com/sitemap.xml"]', true),
(42, 'CleanTechnica', 'https://cleantechnica.com', '["https://cleantechnica.com"]', '["https://cleantechnica.com/feed/"]', '["https://cleantechnica.com/sitemap.xml"]', true),
(43, 'Energy Monitor', 'https://www.energymonitor.ai', '["https://energymonitor.ai"]', '["https://www.energymonitor.ai/feed"]', '["https://www.energymonitor.ai/sitemap.xml"]', true),
(44, 'FreightWaves', 'https://www.freightwaves.com', '["https://freightwaves.com"]', '["https://www.freightwaves.com/feed/"]', '["https://www.freightwaves.com/sitemap_index.xml"]', true),
(45, 'Logistics Management', 'https://www.logisticsmgmt.com', '["https://logisticsmgmt.com","https://www.logisticsmgmt.com"]', '["https://www.logisticsmgmt.com/rss"]', '["https://www.logisticsmgmt.com/sitemap.xml"]', true),
(46, 'Inbound Logistics', 'https://www.inboundlogistics.com', '["https://inboundlogistics.com"]', '["https://www.inboundlogistics.com/rss"]', '["https://www.inboundlogistics.com/sitemap.xml"]', true),
(47, 'InfoQ', 'https://www.infoq.com', '["https://infoq.com","https://www.infoq.com"]', '["https://www.infoq.com/feed/"]', '["https://www.infoq.com/sitemap.xml"]', true),
(48, 'InfoWorld', 'https://www.infoworld.com', '["https://infoworld.com","https://www.infoworld.com"]', '["https://www.infoworld.com/index.rss"]', '["https://www.infoworld.com/sitemap.xml"]', true),
(49, 'DevOps.com', 'https://devops.com', '["https://devops.com"]', '["https://devops.com/feed/"]', '["https://devops.com/sitemap.xml"]', true),
(50, 'Social Media Today', 'https://www.socialmediatoday.com', '["https://socialmediatoday.com","https://www.socialmediatoday.com"]', '["https://www.socialmediatoday.com/rss"]', '["https://www.socialmediatoday.com/sitemap.xml"]', true),
(51, 'The Markup', 'https://themarkup.org', '["https://themarkup.org"]', '["https://themarkup.org/feed"]', '["https://themarkup.org/sitemap.xml"]', true),
(52, 'MIT Technology Review', 'https://www.technologyreview.com', '["https://technologyreview.com","https://www.technologyreview.com"]', '["https://www.technologyreview.com/feed/"]', '["https://www.technologyreview.com/sitemap.xml"]', true),
(53, 'Wareable', 'https://www.wareable.com', '["https://wareable.com","https://www.wareable.com"]', '["https://www.wareable.com/feed"]', '["https://www.wareable.com/sitemap.xml"]', true),
(54, 'The Verge Wearables', 'https://www.theverge.com/wearables', '["https://theverge.com","https://www.theverge.com"]', '["https://www.theverge.com/rss/wearables/index.xml"]', '["https://www.theverge.com/sitemap.xml"]', true),
(55, 'Engadget', 'https://www.engadget.com', '["https://engadget.com","https://www.engadget.com"]', '["https://www.engadget.com/rss.xml"]', '["https://www.engadget.com/sitemap.xml"]', true),
(56, 'Digital Commerce 360', 'https://www.digitalcommerce360.com', '["https://digitalcommerce360.com"]', '["https://www.digitalcommerce360.com/feed/"]', '["https://www.digitalcommerce360.com/sitemap.xml"]', true),
(57, 'Practical Ecommerce', 'https://www.practicalecommerce.com', '["https://practicalecommerce.com"]', '["https://www.practicalecommerce.com/feed/"]', '["https://www.practicalecommerce.com/sitemap.xml"]', true),
(58, 'Artificial Lawyer', 'https://www.artificiallawyer.com', '["https://artificiallawyer.com"]', '["https://www.artificiallawyer.com/feed/"]', '["https://www.artificiallawyer.com/sitemap.xml"]', true),
(59, 'LawSites', 'https://www.lawsitesblog.com', '["https://lawsitesblog.com"]', '["https://www.lawsitesblog.com/feed/"]', '["https://www.lawsitesblog.com/sitemap.xml"]', true),
(60, 'Legaltech News', 'https://www.law.com/legaltechnews', '["https://law.com"]', '["https://www.law.com/legaltechnews/rss"]', '["https://www.law.com/sitemap.xml"]', true),
(61, 'ABA Journal', 'https://www.abajournal.com', '["https://abajournal.com","https://www.abajournal.com"]', '["https://www.abajournal.com/rss"]', '["https://www.abajournal.com/sitemap.xml"]', true),
(62, 'Futurism', 'https://futurism.com', '["https://futurism.com"]', '["https://futurism.com/feed"]', '["https://futurism.com/sitemap.xml"]', true),
(63, 'Tech.eu', 'https://tech.eu', '["tech.eu"]', '["https://tech.eu/feed"]', '["https://tech.eu/sitemap_index.xml"]', true),
(64, 'Rest of World', 'https://restofworld.org', '["restofworld.org"]', '["https://restofworld.org/feed"]', '["https://restofworld.org/sitemap.xml"]', true),
(65, 'Axios', 'https://www.axios.com', '["axios.com"]', '["https://www.axios.com/technology/rss.xml"]', '["https://www.axios.com/sitemap.xml"]', true),
(66, 'Crunchbase News', 'https://news.crunchbase.com', '["news.crunchbase.com","crunchbase.com"]', '["https://news.crunchbase.com/feed"]', '["https://news.crunchbase.com/sitemap_index.xml"]', true),
(67, 'Tech in Asia', 'https://www.techinasia.com', '["techinasia.com"]', '["https://www.techinasia.com/feed"]', '["https://www.techinasia.com/sitemap.xml"]', true),
(68, 'DealStreetAsia', 'https://www.dealstreetasia.com', '["dealstreetasia.com"]', '["https://www.dealstreetasia.com/feed"]', '["https://www.dealstreetasia.com/sitemap_index.xml"]', true),
(69, 'TechCabal', 'https://techcabal.com', '["techcabal.com"]', '["https://techcabal.com/feed"]', '["https://techcabal.com/sitemap_index.xml"]', true),
(70, 'Disrupt Africa', 'https://disrupt-africa.com', '["disrupt-africa.com"]', '["https://disrupt-africa.com/feed"]', '["https://disrupt-africa.com/sitemap.xml"]', true),
(71, 'Contxto', 'https://contxto.com', '["contxto.com"]', '["https://contxto.com/feed"]', '["https://contxto.com/sitemap.xml"]', true)
ON CONFLICT (id) DO NOTHING;

-- STEP 2: Update Sifted RSS feed URL
UPDATE sources SET seed_rss_urls = '["https://sifted.eu/feed"]' WHERE id = 11;

-- Reset sequence
SELECT setval('sources_id_seq', (SELECT MAX(id) FROM sources));

-- STEP 3: Rename MarTech to MarTech & SalesTech
UPDATE source_industry_mappings SET industry = 'MarTech & SalesTech' WHERE industry = 'MarTech';

-- STEP 4: Add missing industry mappings for existing industries (using WHERE NOT EXISTS to prevent duplicates)

-- Climate Tech additions
INSERT INTO source_industry_mappings (source_id, industry, status)
SELECT 41, 'Climate Tech', 'active' WHERE NOT EXISTS (SELECT 1 FROM source_industry_mappings WHERE source_id = 41 AND industry = 'Climate Tech');

INSERT INTO source_industry_mappings (source_id, industry, status)
SELECT 42, 'Climate Tech', 'active' WHERE NOT EXISTS (SELECT 1 FROM source_industry_mappings WHERE source_id = 42 AND industry = 'Climate Tech');

-- Ecommerce additions
INSERT INTO source_industry_mappings (source_id, industry, status)
SELECT 56, 'Ecommerce', 'active' WHERE NOT EXISTS (SELECT 1 FROM source_industry_mappings WHERE source_id = 56 AND industry = 'Ecommerce');

INSERT INTO source_industry_mappings (source_id, industry, status)
SELECT 57, 'Ecommerce', 'active' WHERE NOT EXISTS (SELECT 1 FROM source_industry_mappings WHERE source_id = 57 AND industry = 'Ecommerce');

-- Fintech additions
INSERT INTO source_industry_mappings (source_id, industry, status)
SELECT 27, 'Fintech', 'active' WHERE NOT EXISTS (SELECT 1 FROM source_industry_mappings WHERE source_id = 27 AND industry = 'Fintech');

INSERT INTO source_industry_mappings (source_id, industry, status)
SELECT 28, 'Fintech', 'active' WHERE NOT EXISTS (SELECT 1 FROM source_industry_mappings WHERE source_id = 28 AND industry = 'Fintech');

-- HealthTech additions
INSERT INTO source_industry_mappings (source_id, industry, status)
SELECT 37, 'HealthTech', 'active' WHERE NOT EXISTS (SELECT 1 FROM source_industry_mappings WHERE source_id = 37 AND industry = 'HealthTech');

INSERT INTO source_industry_mappings (source_id, industry, status)
SELECT 38, 'HealthTech', 'active' WHERE NOT EXISTS (SELECT 1 FROM source_industry_mappings WHERE source_id = 38 AND industry = 'HealthTech');

-- MarTech & SalesTech additions
INSERT INTO source_industry_mappings (source_id, industry, status)
SELECT 39, 'MarTech & SalesTech', 'active' WHERE NOT EXISTS (SELECT 1 FROM source_industry_mappings WHERE source_id = 39 AND industry = 'MarTech & SalesTech');

INSERT INTO source_industry_mappings (source_id, industry, status)
SELECT 40, 'MarTech & SalesTech', 'active' WHERE NOT EXISTS (SELECT 1 FROM source_industry_mappings WHERE source_id = 40 AND industry = 'MarTech & SalesTech');

-- Supply Chain additions
INSERT INTO source_industry_mappings (source_id, industry, status)
SELECT 44, 'Supply Chain', 'active' WHERE NOT EXISTS (SELECT 1 FROM source_industry_mappings WHERE source_id = 44 AND industry = 'Supply Chain');

INSERT INTO source_industry_mappings (source_id, industry, status)
SELECT 45, 'Supply Chain', 'active' WHERE NOT EXISTS (SELECT 1 FROM source_industry_mappings WHERE source_id = 45 AND industry = 'Supply Chain');

INSERT INTO source_industry_mappings (source_id, industry, status)
SELECT 46, 'Supply Chain', 'active' WHERE NOT EXISTS (SELECT 1 FROM source_industry_mappings WHERE source_id = 46 AND industry = 'Supply Chain');

-- STEP 5: Insert ALL mappings for NEW industries

-- HR Tech
INSERT INTO source_industry_mappings (source_id, industry, status)
SELECT 1, 'HR Tech', 'active' WHERE NOT EXISTS (SELECT 1 FROM source_industry_mappings WHERE source_id = 1 AND industry = 'HR Tech');

INSERT INTO source_industry_mappings (source_id, industry, status)
SELECT 6, 'HR Tech', 'active' WHERE NOT EXISTS (SELECT 1 FROM source_industry_mappings WHERE source_id = 6 AND industry = 'HR Tech');

INSERT INTO source_industry_mappings (source_id, industry, status)
SELECT 23, 'HR Tech', 'active' WHERE NOT EXISTS (SELECT 1 FROM source_industry_mappings WHERE source_id = 23 AND industry = 'HR Tech');

INSERT INTO source_industry_mappings (source_id, industry, status)
SELECT 33, 'HR Tech', 'active' WHERE NOT EXISTS (SELECT 1 FROM source_industry_mappings WHERE source_id = 33 AND industry = 'HR Tech');

INSERT INTO source_industry_mappings (source_id, industry, status)
SELECT 34, 'HR Tech', 'active' WHERE NOT EXISTS (SELECT 1 FROM source_industry_mappings WHERE source_id = 34 AND industry = 'HR Tech');

INSERT INTO source_industry_mappings (source_id, industry, status)
SELECT 35, 'HR Tech', 'active' WHERE NOT EXISTS (SELECT 1 FROM source_industry_mappings WHERE source_id = 35 AND industry = 'HR Tech');

INSERT INTO source_industry_mappings (source_id, industry, status)
SELECT 36, 'HR Tech', 'active' WHERE NOT EXISTS (SELECT 1 FROM source_industry_mappings WHERE source_id = 36 AND industry = 'HR Tech');

-- Insurtech
INSERT INTO source_industry_mappings (source_id, industry, status)
SELECT 1, 'Insurtech', 'active' WHERE NOT EXISTS (SELECT 1 FROM source_industry_mappings WHERE source_id = 1 AND industry = 'Insurtech');

INSERT INTO source_industry_mappings (source_id, industry, status)
SELECT 6, 'Insurtech', 'active' WHERE NOT EXISTS (SELECT 1 FROM source_industry_mappings WHERE source_id = 6 AND industry = 'Insurtech');

INSERT INTO source_industry_mappings (source_id, industry, status)
SELECT 23, 'Insurtech', 'active' WHERE NOT EXISTS (SELECT 1 FROM source_industry_mappings WHERE source_id = 23 AND industry = 'Insurtech');

INSERT INTO source_industry_mappings (source_id, industry, status)
SELECT 29, 'Insurtech', 'active' WHERE NOT EXISTS (SELECT 1 FROM source_industry_mappings WHERE source_id = 29 AND industry = 'Insurtech');

INSERT INTO source_industry_mappings (source_id, industry, status)
SELECT 30, 'Insurtech', 'active' WHERE NOT EXISTS (SELECT 1 FROM source_industry_mappings WHERE source_id = 30 AND industry = 'Insurtech');

INSERT INTO source_industry_mappings (source_id, industry, status)
SELECT 31, 'Insurtech', 'active' WHERE NOT EXISTS (SELECT 1 FROM source_industry_mappings WHERE source_id = 31 AND industry = 'Insurtech');

INSERT INTO source_industry_mappings (source_id, industry, status)
SELECT 32, 'Insurtech', 'active' WHERE NOT EXISTS (SELECT 1 FROM source_industry_mappings WHERE source_id = 32 AND industry = 'Insurtech');

-- LegalTech
INSERT INTO source_industry_mappings (source_id, industry, status)
SELECT 1, 'LegalTech', 'active' WHERE NOT EXISTS (SELECT 1 FROM source_industry_mappings WHERE source_id = 1 AND industry = 'LegalTech');

INSERT INTO source_industry_mappings (source_id, industry, status)
SELECT 6, 'LegalTech', 'active' WHERE NOT EXISTS (SELECT 1 FROM source_industry_mappings WHERE source_id = 6 AND industry = 'LegalTech');

INSERT INTO source_industry_mappings (source_id, industry, status)
SELECT 23, 'LegalTech', 'active' WHERE NOT EXISTS (SELECT 1 FROM source_industry_mappings WHERE source_id = 23 AND industry = 'LegalTech');

INSERT INTO source_industry_mappings (source_id, industry, status)
SELECT 58, 'LegalTech', 'active' WHERE NOT EXISTS (SELECT 1 FROM source_industry_mappings WHERE source_id = 58 AND industry = 'LegalTech');

INSERT INTO source_industry_mappings (source_id, industry, status)
SELECT 59, 'LegalTech', 'active' WHERE NOT EXISTS (SELECT 1 FROM source_industry_mappings WHERE source_id = 59 AND industry = 'LegalTech');

INSERT INTO source_industry_mappings (source_id, industry, status)
SELECT 60, 'LegalTech', 'active' WHERE NOT EXISTS (SELECT 1 FROM source_industry_mappings WHERE source_id = 60 AND industry = 'LegalTech');

INSERT INTO source_industry_mappings (source_id, industry, status)
SELECT 61, 'LegalTech', 'active' WHERE NOT EXISTS (SELECT 1 FROM source_industry_mappings WHERE source_id = 61 AND industry = 'LegalTech');

-- Infrastructure
INSERT INTO source_industry_mappings (source_id, industry, status)
SELECT 1, 'Infrastructure', 'active' WHERE NOT EXISTS (SELECT 1 FROM source_industry_mappings WHERE source_id = 1 AND industry = 'Infrastructure');

INSERT INTO source_industry_mappings (source_id, industry, status)
SELECT 6, 'Infrastructure', 'active' WHERE NOT EXISTS (SELECT 1 FROM source_industry_mappings WHERE source_id = 6 AND industry = 'Infrastructure');

INSERT INTO source_industry_mappings (source_id, industry, status)
SELECT 23, 'Infrastructure', 'active' WHERE NOT EXISTS (SELECT 1 FROM source_industry_mappings WHERE source_id = 23 AND industry = 'Infrastructure');

INSERT INTO source_industry_mappings (source_id, industry, status)
SELECT 25, 'Infrastructure', 'active' WHERE NOT EXISTS (SELECT 1 FROM source_industry_mappings WHERE source_id = 25 AND industry = 'Infrastructure');

INSERT INTO source_industry_mappings (source_id, industry, status)
SELECT 47, 'Infrastructure', 'active' WHERE NOT EXISTS (SELECT 1 FROM source_industry_mappings WHERE source_id = 47 AND industry = 'Infrastructure');

INSERT INTO source_industry_mappings (source_id, industry, status)
SELECT 48, 'Infrastructure', 'active' WHERE NOT EXISTS (SELECT 1 FROM source_industry_mappings WHERE source_id = 48 AND industry = 'Infrastructure');

INSERT INTO source_industry_mappings (source_id, industry, status)
SELECT 49, 'Infrastructure', 'active' WHERE NOT EXISTS (SELECT 1 FROM source_industry_mappings WHERE source_id = 49 AND industry = 'Infrastructure');

-- Social & Wellbeing
INSERT INTO source_industry_mappings (source_id, industry, status)
SELECT 1, 'Social & Wellbeing', 'active' WHERE NOT EXISTS (SELECT 1 FROM source_industry_mappings WHERE source_id = 1 AND industry = 'Social & Wellbeing');

INSERT INTO source_industry_mappings (source_id, industry, status)
SELECT 6, 'Social & Wellbeing', 'active' WHERE NOT EXISTS (SELECT 1 FROM source_industry_mappings WHERE source_id = 6 AND industry = 'Social & Wellbeing');

INSERT INTO source_industry_mappings (source_id, industry, status)
SELECT 23, 'Social & Wellbeing', 'active' WHERE NOT EXISTS (SELECT 1 FROM source_industry_mappings WHERE source_id = 23 AND industry = 'Social & Wellbeing');

INSERT INTO source_industry_mappings (source_id, industry, status)
SELECT 26, 'Social & Wellbeing', 'active' WHERE NOT EXISTS (SELECT 1 FROM source_industry_mappings WHERE source_id = 26 AND industry = 'Social & Wellbeing');

INSERT INTO source_industry_mappings (source_id, industry, status)
SELECT 50, 'Social & Wellbeing', 'active' WHERE NOT EXISTS (SELECT 1 FROM source_industry_mappings WHERE source_id = 50 AND industry = 'Social & Wellbeing');

INSERT INTO source_industry_mappings (source_id, industry, status)
SELECT 51, 'Social & Wellbeing', 'active' WHERE NOT EXISTS (SELECT 1 FROM source_industry_mappings WHERE source_id = 51 AND industry = 'Social & Wellbeing');

INSERT INTO source_industry_mappings (source_id, industry, status)
SELECT 52, 'Social & Wellbeing', 'active' WHERE NOT EXISTS (SELECT 1 FROM source_industry_mappings WHERE source_id = 52 AND industry = 'Social & Wellbeing');

-- Sports & Wearables
INSERT INTO source_industry_mappings (source_id, industry, status)
SELECT 1, 'Sports & Wearables', 'active' WHERE NOT EXISTS (SELECT 1 FROM source_industry_mappings WHERE source_id = 1 AND industry = 'Sports & Wearables');

INSERT INTO source_industry_mappings (source_id, industry, status)
SELECT 6, 'Sports & Wearables', 'active' WHERE NOT EXISTS (SELECT 1 FROM source_industry_mappings WHERE source_id = 6 AND industry = 'Sports & Wearables');

INSERT INTO source_industry_mappings (source_id, industry, status)
SELECT 23, 'Sports & Wearables', 'active' WHERE NOT EXISTS (SELECT 1 FROM source_industry_mappings WHERE source_id = 23 AND industry = 'Sports & Wearables');

INSERT INTO source_industry_mappings (source_id, industry, status)
SELECT 53, 'Sports & Wearables', 'active' WHERE NOT EXISTS (SELECT 1 FROM source_industry_mappings WHERE source_id = 53 AND industry = 'Sports & Wearables');

INSERT INTO source_industry_mappings (source_id, industry, status)
SELECT 54, 'Sports & Wearables', 'active' WHERE NOT EXISTS (SELECT 1 FROM source_industry_mappings WHERE source_id = 54 AND industry = 'Sports & Wearables');

INSERT INTO source_industry_mappings (source_id, industry, status)
SELECT 55, 'Sports & Wearables', 'active' WHERE NOT EXISTS (SELECT 1 FROM source_industry_mappings WHERE source_id = 55 AND industry = 'Sports & Wearables');

INSERT INTO source_industry_mappings (source_id, industry, status)
SELECT 62, 'Sports & Wearables', 'active' WHERE NOT EXISTS (SELECT 1 FROM source_industry_mappings WHERE source_id = 62 AND industry = 'Sports & Wearables');

-- STEP 6: Insert ALL region mappings (production currently has ZERO)
INSERT INTO source_region_mappings (source_id, region)
SELECT 11, 'Europe' WHERE NOT EXISTS (SELECT 1 FROM source_region_mappings WHERE source_id = 11 AND region = 'Europe');

INSERT INTO source_region_mappings (source_id, region)
SELECT 11, 'Global' WHERE NOT EXISTS (SELECT 1 FROM source_region_mappings WHERE source_id = 11 AND region = 'Global');

INSERT INTO source_region_mappings (source_id, region)
SELECT 63, 'Europe' WHERE NOT EXISTS (SELECT 1 FROM source_region_mappings WHERE source_id = 63 AND region = 'Europe');

INSERT INTO source_region_mappings (source_id, region)
SELECT 64, 'Asia-Pacific (APAC)' WHERE NOT EXISTS (SELECT 1 FROM source_region_mappings WHERE source_id = 64 AND region = 'Asia-Pacific (APAC)');

INSERT INTO source_region_mappings (source_id, region)
SELECT 65, 'North America' WHERE NOT EXISTS (SELECT 1 FROM source_region_mappings WHERE source_id = 65 AND region = 'North America');

INSERT INTO source_region_mappings (source_id, region)
SELECT 65, 'Global' WHERE NOT EXISTS (SELECT 1 FROM source_region_mappings WHERE source_id = 65 AND region = 'Global');

INSERT INTO source_region_mappings (source_id, region)
SELECT 66, 'North America' WHERE NOT EXISTS (SELECT 1 FROM source_region_mappings WHERE source_id = 66 AND region = 'North America');

INSERT INTO source_region_mappings (source_id, region)
SELECT 66, 'Global' WHERE NOT EXISTS (SELECT 1 FROM source_region_mappings WHERE source_id = 66 AND region = 'Global');

INSERT INTO source_region_mappings (source_id, region)
SELECT 67, 'Asia-Pacific (APAC)' WHERE NOT EXISTS (SELECT 1 FROM source_region_mappings WHERE source_id = 67 AND region = 'Asia-Pacific (APAC)');

INSERT INTO source_region_mappings (source_id, region)
SELECT 67, 'Global' WHERE NOT EXISTS (SELECT 1 FROM source_region_mappings WHERE source_id = 67 AND region = 'Global');

INSERT INTO source_region_mappings (source_id, region)
SELECT 68, 'Asia-Pacific (APAC)' WHERE NOT EXISTS (SELECT 1 FROM source_region_mappings WHERE source_id = 68 AND region = 'Asia-Pacific (APAC)');

INSERT INTO source_region_mappings (source_id, region)
SELECT 69, 'Africa' WHERE NOT EXISTS (SELECT 1 FROM source_region_mappings WHERE source_id = 69 AND region = 'Africa');

INSERT INTO source_region_mappings (source_id, region)
SELECT 69, 'Global' WHERE NOT EXISTS (SELECT 1 FROM source_region_mappings WHERE source_id = 69 AND region = 'Global');

INSERT INTO source_region_mappings (source_id, region)
SELECT 70, 'Africa' WHERE NOT EXISTS (SELECT 1 FROM source_region_mappings WHERE source_id = 70 AND region = 'Africa');

INSERT INTO source_region_mappings (source_id, region)
SELECT 71, 'Latin America (LatAm)' WHERE NOT EXISTS (SELECT 1 FROM source_region_mappings WHERE source_id = 71 AND region = 'Latin America (LatAm)');

INSERT INTO source_region_mappings (source_id, region)
SELECT 71, 'Global' WHERE NOT EXISTS (SELECT 1 FROM source_region_mappings WHERE source_id = 71 AND region = 'Global');
