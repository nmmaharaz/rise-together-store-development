// ============================================
// FILE: src/jobs/emailReports.job.ts
// COMPLETE VERSION with all scheduled jobs
// ============================================

import cron from 'node-cron';
import { sendWeeklyReportsToAllStores } from './analytics.email';
import { checkLowStockForAllStores } from './analytics.lowStock';

/**
 * Schedule weekly email reports
 * Runs every Monday at 9 AM
 */
export const scheduleWeeklyReports = () => {
  cron.schedule('0 9 * * 1', async () => {
    console.log('⏰ Running weekly email reports job...');
    await sendWeeklyReportsToAllStores();
  }, {
    timezone: 'Asia/Dhaka'
  });

  console.log('✅ Weekly email reports scheduled (Mondays at 9 AM)');
};

/**
 * Schedule daily low stock alerts
 * Runs every day at 8 AM
 */
export const scheduleLowStockAlerts = () => {
  cron.schedule('0 8 * * *', async () => {
    console.log('⏰ Running low stock alerts job...');
    await checkLowStockForAllStores();
  }, {
    timezone: 'Asia/Dhaka'
  });

  console.log('✅ Low stock alerts scheduled (Daily at 8 AM)');
};

/**
 * Initialize all scheduled jobs
 */
export const initializeScheduledJobs = () => {
  console.log('📅 Initializing scheduled jobs...');
  scheduleWeeklyReports();
  scheduleLowStockAlerts();
  console.log('✅ All scheduled jobs initialized');
};