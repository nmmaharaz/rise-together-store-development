// ============================================
// FILE: src/modules/analytics/analytics.email.ts
// PURPOSE: Generate and send email reports
// ============================================

import { mailTransporter } from '../../../utils/mailer';
import { prisma } from '../../lib/prisma';
import * as AnalyticsService from './analytics.service';

/**
 * Generate HTML email template for weekly report
 */
const generateWeeklyReportHTML = (storeData: any, analyticsData: any) => {
  return `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: #4F46E5; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
    .content { background: #f9fafb; padding: 20px; }
    .metric { background: white; padding: 15px; margin: 10px 0; border-radius: 8px; border-left: 4px solid #4F46E5; }
    .metric-label { font-size: 12px; color: #6b7280; text-transform: uppercase; }
    .metric-value { font-size: 24px; font-weight: bold; color: #1f2937; }
    .positive { color: #10b981; }
    .negative { color: #ef4444; }
    .product-list { background: white; padding: 15px; margin: 10px 0; border-radius: 8px; }
    .footer { text-align: center; padding: 20px; color: #6b7280; font-size: 12px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>📊 Weekly Analytics Report</h1>
      <p>${storeData.name}</p>
    </div>
    
    <div class="content">
      <h2>Last 7 Days Performance</h2>
      
      <div class="metric">
        <div class="metric-label">Total Revenue</div>
        <div class="metric-value">৳${analyticsData.overview.totalRevenue.toLocaleString()}</div>
        <div class="${analyticsData.overview.revenueGrowth >= 0 ? 'positive' : 'negative'}">
          ${analyticsData.overview.revenueGrowth >= 0 ? '↑' : '↓'} ${Math.abs(analyticsData.overview.revenueGrowth)}% vs last week
        </div>
      </div>
      
      <div class="metric">
        <div class="metric-label">Total Orders</div>
        <div class="metric-value">${analyticsData.overview.totalOrders}</div>
        <div class="${analyticsData.overview.orderGrowth >= 0 ? 'positive' : 'negative'}">
          ${analyticsData.overview.orderGrowth >= 0 ? '↑' : '↓'} ${Math.abs(analyticsData.overview.orderGrowth)}% vs last week
        </div>
      </div>
      
      <div class="metric">
        <div class="metric-label">Average Order Value</div>
        <div class="metric-value">৳${analyticsData.overview.averageOrderValue.toLocaleString()}</div>
      </div>
      
      ${analyticsData.topProducts.length > 0 ? `
      <div class="product-list">
        <h3>🏆 Top 5 Products</h3>
        <ol>
          ${analyticsData.topProducts.slice(0, 5).map((p: any) => `
            <li><strong>${p.productName}</strong> - ${p.totalSold} sold</li>
          `).join('')}
        </ol>
      </div>
      ` : ''}
      
      ${analyticsData.lowStock.length > 0 ? `
      <div class="product-list" style="border-left: 4px solid #ef4444;">
        <h3>⚠️ Low Stock Alert</h3>
        <ul>
          ${analyticsData.lowStock.slice(0, 3).map((p: any) => `
            <li><strong>${p.productName}</strong> - Only ${p.stock} left</li>
          `).join('')}
        </ul>
      </div>
      ` : ''}
    </div>
    
    <div class="footer">
      <p>This is an automated report. Login to your dashboard for more details.</p>
      <p>&copy; ${new Date().getFullYear()} Your Store Platform</p>
    </div>
  </div>
</body>
</html>
  `;
};

/**
 * Send weekly report to store owner
 */
export const sendWeeklyReport = async (storeId: string) => {
  try {
    // Get store info
    const store = await prisma.store.findUnique({
      where: { id: storeId },
      include: {
        user: {
          select: { email: true, name: true },
        },
      },
    });

    if (!store || !store.user?.email) {
      console.log(`⚠️ No email for store ${storeId}`);
      return;
    }


    
    // Check if user has email reports enabled
    const emailSettings = await prisma.emailReportSettings.findUnique({
      where: { storeId },
    });

    if (emailSettings && !emailSettings.enabled) {
      console.log(`⚠️ Email reports disabled for store ${storeId}`);
      return;
    }

    // Get analytics data (last 7 days)
    const [overview, topProducts, lowStock] = await Promise.all([
      AnalyticsService.getDashboardOverview(storeId),
      AnalyticsService.getTopSellingProducts(storeId, 5),
      AnalyticsService.getLowStockProducts(storeId, 20),
    ]);

    const analyticsData = {
      overview,
      topProducts,
      lowStock,
    };

    // Generate HTML
    const html = generateWeeklyReportHTML(store, analyticsData);

    // Send email
    await mailTransporter.sendMail({
      from: `"Analytics Reports" <${process.env.SMTP_USER}>`,
      to: store.user.email,
      subject: `📊 Weekly Report - ${store.name}`,
      html,
    });

    console.log(`✅ Weekly report sent to ${store.user.email}`);

    // Log report sent
    await prisma.emailReportLog.create({
      data: {
        storeId,
        type: 'WEEKLY',
        sentAt: new Date(),
        status: 'SUCCESS',
      },
    });

  } catch (error: any) {
    console.error(`❌ Failed to send weekly report for store ${storeId}:`, error);
    
    // Log error
    await prisma.emailReportLog.create({
      data: {
        storeId,
        type: 'WEEKLY',
        sentAt: new Date(),
        status: 'FAILED',
        error: error.message,
      },
    });
  }
};

/**
 * Send reports to all active stores
 */
export const sendWeeklyReportsToAllStores = async () => {
  console.log('📧 Starting weekly reports...');

  const stores = await prisma.store.findMany({
    where: {
      isActive: true,
    },
    select: { id: true },
  });

  console.log(`📧 Sending reports to ${stores.length} stores`);

  for (const store of stores) {
    await sendWeeklyReport(store.id);
    // Wait 1 second between emails to avoid rate limits
    await new Promise(resolve => setTimeout(resolve, 1000));
  }

  console.log('✅ Weekly reports completed');
};