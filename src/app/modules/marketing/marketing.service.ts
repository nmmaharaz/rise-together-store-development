import { CacheService } from "../../../utils/cacheService";
import { prisma } from "../../lib/prisma";
import { IMarketingConfig } from "./marketing.type";

const getConfigByStoreId = async (storeId: string) => {

  const cacheKey = `marketing:config:${storeId}`;

  return CacheService.getOrFetch(
    cacheKey,
    async () => {
      return await prisma.marketingIntegration.findUnique({
        where: { storeId },
        select: {
          facebookPixel: true,
          gtmId: true,
          tiktokPixel: true,
          googleConsoleKey: true,
        },
      });
    },
    {
      ttl: 600,
      staleTime: 120,
      tags: [`store:${storeId}`],
    }
  );
};

const updateConfigIntoDB = async (storeId: string, payload: IMarketingConfig) => {

  const result = await prisma.marketingIntegration.upsert({
    where: { storeId },
    update: payload,
    create: { ...payload, storeId },
  });

  // clear store cache
  await CacheService.deleteByTag(`store:${storeId}`);

  return result;
};

const generateXmlFeedData = async (storeId: string) => {

  const cacheKey = `marketing:feed:${storeId}`;

  return CacheService.getOrFetch(
    cacheKey,
    async () => {

      const store = await prisma.store.findUnique({
        where: { id: storeId },
        include: {
          domains: { where: { status: "ACTIVE" }, take: 1 },
          products: {
            where: { isDeleted: false, status: "ACTIVE" },
            include: {
              productMedia: { where: { isMain: true }, take: 1 },
              variants: { where: { isDefault: true }, take: 1 },
              category: true
            }
          }
        }
      });

      if (!store) throw new Error("Store not found");

      const domain =
        store.domains[0]?.customDomain ||
        store.domains[0]?.subdomain ||
        `${store.slug}.yourplatform.com`;

      const baseUrl = `https://${domain}`;

      const items = store.products
        .map((p) => {
          const mainImage = p.productMedia?.[0]?.url || "";
          const variant = p.variants?.[0];
          const description =
            p.description?.replace(/<[^>]*>?/gm, "").substring(0, 500) ||
            p.name;

          return `
          <item>
            <g:id>${p.id}</g:id>
            <g:title><![CDATA[${p.name}]]></g:title>
            <g:description><![CDATA[${description}]]></g:description>
            <g:link>${baseUrl}/product/${p.slug}</g:link>
            <g:image_link>${mainImage}</g:image_link>
            <g:brand><![CDATA[${p.brand || store.name}]]></g:brand>
            <g:condition>new</g:condition>
            <g:availability>${
              (variant?.stock ?? 0) > 0 ? "in stock" : "out of stock"
            }</g:availability>
            <g:price>${variant?.price || 0} BDT</g:price>
            <g:google_product_category><![CDATA[${
              p.category?.name || "General"
            }]]></g:google_product_category>
            <g:shipping_label>Standard</g:shipping_label>
          </item>`;
        })
        .join("");

      return `<?xml version="1.0" encoding="UTF-8"?>
<rss xmlns:g="http://base.google.com/ns/1.0" version="2.0">
<channel>
<title>${store.name} Product Feed</title>
<link>${baseUrl}</link>
<description>SEO Product Feed</description>
${items}
</channel>
</rss>`;
    },
    {
      ttl: 3600,
      staleTime: 300,
      compress: true,
      tags: [`store:${storeId}`],
    }
  );
};

const generateSitemapXml = async (storeId: string) => {

  const cacheKey = `marketing:sitemap:${storeId}`;

  return CacheService.getOrFetch(
    cacheKey,
    async () => {

      const store = await prisma.store.findUnique({
        where: { id: storeId },
        include: {
          domains: { where: { status: "ACTIVE" }, take: 1 },
          products: {
            where: { isDeleted: false, status: "ACTIVE" },
            select: { slug: true, updatedAt: true },
          },
        },
      });

      if (!store) throw new Error("Store not found");

      const domain =
        store.domains?.[0]?.customDomain ||
        store.domains?.[0]?.subdomain ||
        `${store.slug}.yourplatform.com`;

      const baseUrl = `https://${domain}`;

      const productUrls = store.products
        .map(
          (p) => `
      <url>
        <loc>${baseUrl}/product/${p.slug}</loc>
        <lastmod>${p.updatedAt.toISOString()}</lastmod>
        <changefreq>daily</changefreq>
        <priority>0.8</priority>
      </url>`
        )
        .join("");

      return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
<url>
<loc>${baseUrl}</loc>
<lastmod>${new Date().toISOString()}</lastmod>
<changefreq>daily</changefreq>
<priority>1.0</priority>
</url>
${productUrls}
</urlset>`;
    },
    {
      ttl: 7200,
      staleTime: 600,
      compress: true,
      tags: [`store:${storeId}`],
    }
  );
};




export const MarketingService = {
  updateConfigIntoDB,
  generateXmlFeedData,
  getConfigByStoreId,
  generateSitemapXml,
};