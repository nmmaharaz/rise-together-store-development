// ============================================
// FILE: src/modules/analytics/analytics.lowStock.ts
// PURPOSE: Low stock alerts and notifications
// ============================================

import { mailTransporter } from '../../../utils/mailer';
import { prisma } from '../../lib/prisma';
import * as AnalyticsService from './analytics.service';

/**
 * Generate HTML for low stock alert email
 */
const generateLowStockAlertHTML = (storeData: any, lowStockProducts: any[]) => {
  return `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: #ef4444; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
    .content { background: #fef2f2; padding: 20px; }
    .alert-box { background: white; padding: 15px; margin: 10px 0; border-radius: 8px; border-left: 4px solid #ef4444; }
    .product-name { font-weight: bold; font-size: 16px; }
    .stock-level { color: #dc2626; font-size: 14px; }
    .out-of-stock { background: #fee2e2; }
    .footer { text-align: center; padding: 20px; color: #6b7280; font-size: 12px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>⚠️ Low Stock Alert</h1>
      <p>${storeData.name}</p>
    </div>
    
    <div class="content">
      <h2>Products Running Low</h2>
      <p>The following products need restocking:</p>
      
      ${lowStockProducts.map(product => `
        <div class="alert-box ${product.stock === 0 ? 'out-of-stock' : ''}">
          <div class="product-name">${product.productName}</div>
          ${product.brand ? `<div style="color: #6b7280; font-size: 14px;">${product.brand}</div>` : ''}
          <div class="stock-level">
            ${product.stock === 0 ? '🔴 OUT OF STOCK' : `⚠️ Only ${product.stock} units remaining`}
          </div>
          <div style="margin-top: 5px; color: #6b7280; font-size: 12px;">Price: ৳${product.price.toLocaleString()}</div>
        </div>
      `).join('')}
      
      <div style="margin-top: 20px; padding: 15px; background: white; border-radius: 8px;">
        <strong>Action Required:</strong>
        <ul>
          <li>Review your inventory</li>
          <li>Place restock orders</li>
          <li>Update product availability</li>
        </ul>
      </div>
    </div>
    
    <div class="footer">
      <p>This is an automated alert. Login to your dashboard to manage inventory.</p>
      <p>&copy; ${new Date().getFullYear()} Your Store Platform</p>
    </div>
  </div>
</body>
</html>
  `;
};

/**
 * Send low stock alert to store owner
 */
export const sendLowStockAlert = async (storeId: string, threshold: number = 20) => {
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

    if (!store || !store.user.email) {
      console.log(`⚠️ No email for store ${storeId}`);
      return;
    }

    // Check if alerts are enabled
    const alertSettings = await prisma.lowStockAlertSettings.findUnique({
      where: { storeId },
    });

    if (alertSettings && !alertSettings.enabled) {
      console.log(`⚠️ Low stock alerts disabled for store ${storeId}`);
      return;
    }

    // Get low stock products
    const lowStockProducts = await AnalyticsService.getLowStockProducts(
      storeId,
      alertSettings?.threshold || threshold
    );

    if (lowStockProducts.length === 0) {
      console.log(`✅ No low stock products for store ${storeId}`);
      return;
    }

    // Check if we already sent alert recently (within last 24 hours)
    const recentAlert = await prisma.lowStockAlertLog.findFirst({
      where: {
        storeId,
        sentAt: {
          gte: new Date(Date.now() - 24 * 60 * 60 * 1000),
        },
      },
      orderBy: { sentAt: 'desc' },
    });

    if (recentAlert) {
      console.log(`⏳ Low stock alert already sent recently for store ${storeId}`);
      return;
    }

    // Generate HTML
    const html = generateLowStockAlertHTML(store, lowStockProducts);

    // Send email
    await mailTransporter.sendMail({
      from: `"Inventory Alerts" <${process.env.SMTP_USER}>`,
      to: store.user.email,
      subject: `⚠️ Low Stock Alert - ${store.name}`,
      html,
    });

    console.log(`✅ Low stock alert sent to ${store.user.email}`);

    // Log alert sent
    await prisma.lowStockAlertLog.create({
      data: {
        storeId,
        productCount: lowStockProducts.length,
        sentAt: new Date(),
        status: 'SUCCESS',
      },
    });

    // Create in-app notification
    await prisma.notification.create({
      data: {
        userId: store.userId,
        type: 'LOW_STOCK',
        title: 'Low Stock Alert',
        message: `${lowStockProducts.length} products are running low on stock`,
        metadata: JSON.stringify({ storeId, productCount: lowStockProducts.length }),
        isRead: false,
      },
    });

  } catch (error: any) {
    console.error(`❌ Failed to send low stock alert for store ${storeId}:`, error);
    
    await prisma.lowStockAlertLog.create({
      data: {
        storeId,
        productCount: 0,
        sentAt: new Date(),
        status: 'FAILED',
        error: error.message,
      },
    });
  }
};

/**
 * Check all stores for low stock and send alerts
 */
export const checkLowStockForAllStores = async () => {
  console.log('⚠️ Checking low stock for all stores...');

  const stores = await prisma.store.findMany({
    where: { isActive: true },
    select: { id: true },
  });

  console.log(`⚠️ Checking ${stores.length} stores for low stock`);

  for (const store of stores) {
    await sendLowStockAlert(store.id);
    await new Promise(resolve => setTimeout(resolve, 1000));
  }

  console.log('✅ Low stock check completed');
};