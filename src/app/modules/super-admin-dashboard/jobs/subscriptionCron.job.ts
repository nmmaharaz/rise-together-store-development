import cron from 'node-cron';
import { prisma } from '../../../lib/prisma';
import { StoreStatus, SubscriptionStatus } from '@prisma/client';
import { mailTransporter } from '../../../../utils/mailer';

// ─────────────────────────────────────
// EMAIL TEMPLATES
// ─────────────────────────────────────

const cancelledEmail = (userName: string, storeName: string, endDate: Date) => ({
  subject: '⚠️ Your Subscription Has Been Cancelled',
  html: `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <h2 style="color: #e74c3c;">Subscription Cancelled</h2>
      <p>Hi <strong>${userName}</strong>,</p>
      <p>Your subscription has been cancelled. Your store <strong>"${storeName}"</strong> will remain active for a <strong>7-day grace period</strong>.</p>
      <p>After <strong>${endDate.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</strong>, your store will be deactivated.</p>
      <p>To keep your store active, please renew your subscription before the grace period ends.</p>
      <br/>
      <p style="color: #888;">— Team Rise Together</p>
    </div>
  `,
});

const warningEmail = (userName: string, storeName: string) => ({
  subject: '🔴 Your Store Will Be Deactivated Tomorrow',
  html: `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <h2 style="color: #f39c12;">Final Warning: Store Deactivation Tomorrow</h2>
      <p>Hi <strong>${userName}</strong>,</p>
      <p>This is a reminder that your store <strong>"${storeName}"</strong> will be <strong>deactivated tomorrow</strong> due to subscription cancellation.</p>
      <p>If you wish to keep your store active, please renew your subscription <strong>today</strong>.</p>
      <p>After deactivation, your store will no longer be visible to customers.</p>
      <br/>
      <p style="color: #888;">— Team Rise Together</p>
    </div>
  `,
});

const deactivatedEmail = (userName: string, storeName: string) => ({
  subject: '🚫 Your Store Has Been Deactivated',
  html: `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <h2 style="color: #e74c3c;">Store Deactivated</h2>
      <p>Hi <strong>${userName}</strong>,</p>
      <p>Your store <strong>"${storeName}"</strong> has been <strong>deactivated today</strong> because your subscription grace period has ended.</p>
      <p>Your store is no longer visible to customers. All your products and data are still saved.</p>
      <p>To reactivate your store, please renew your subscription from your dashboard.</p>
      <br/>
      <p style="color: #888;">— Team Rise Together</p>
    </div>
  `,
});

// ─────────────────────────────────────
// HELPER: Send Email Safely
// ─────────────────────────────────────
const sendEmail = async (to: string, subject: string, html: string) => {
  try {
    await mailTransporter.sendMail({
      from: process.env.EMAIL_USER || 'noreply@risetogether.com',
      to,
      subject,
      html,
    });
    console.log(`📧 Email sent to: ${to} | Subject: ${subject}`);
  } catch (error) {
    console.error(`❌ Failed to send email to: ${to}`, error);
  }
};

// ─────────────────────────────────────
// TASK 1: Send Warning Email (1 day before)
// ─────────────────────────────────────
const sendWarningEmails = async () => {
  // Find cancelled subscriptions where endDate is tomorrow
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(0, 0, 0, 0);

  const dayAfterTomorrow = new Date(tomorrow);
  dayAfterTomorrow.setDate(dayAfterTomorrow.getDate() + 1);

  const subscriptions = await prisma.subscription.findMany({
    where: {
      status: SubscriptionStatus.CANCELLED,
      endDate: {
        gte: tomorrow,
        lt: dayAfterTomorrow,
      },
    },
    include: {
      user: {
        select: {
          name: true,
          email: true,
          stores: {
            select: { name: true },
            where: { isDeleted: false, isActive: true },
          },
        },
      },
    },
  });

  console.log(`⚠️ Found ${subscriptions.length} subscriptions expiring tomorrow`);

  for (const sub of subscriptions) {
    const storeName = sub.user.stores[0]?.name || 'Your Store';
    const email = warningEmail(sub.user.name || 'User', storeName);
    await sendEmail(sub.user.email, email.subject, email.html);
  }
};

// ─────────────────────────────────────
// TASK 2: Deactivate Expired Stores
// ─────────────────────────────────────
const deactivateExpiredStores = async () => {
  const now = new Date();

  // Find cancelled subscriptions where endDate has passed
  const subscriptions = await prisma.subscription.findMany({
    where: {
      status: SubscriptionStatus.CANCELLED,
      endDate: {
        lte: now,
      },
      user: {
        isActive: true,
        stores: {
          some: {
            isActive: true,
            isDeleted: false,
          },
        },
      },
    },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          stores: {
            select: { id: true, name: true, status: true },
            where: { isDeleted: false, isActive: true },
          },
        },
      },
    },
  });

  console.log(`🔴 Found ${subscriptions.length} subscriptions to deactivate`);

  for (const sub of subscriptions) {
    // Deactivate all active stores for this user
    await prisma.store.updateMany({
      where: {
        userId: sub.user.id,
        isDeleted: false,
        isActive: true,
      },
      data: {
        status: StoreStatus.SUSPENDED,
        isActive: false,
      },
    });

    // Update subscription status to EXPIRED
    await prisma.subscription.update({
      where: { id: sub.id },
      data: { status: SubscriptionStatus.EXPIRED },
    });

    // Send deactivation email
    const storeName = sub.user.stores[0]?.name || 'Your Store';
    const email = deactivatedEmail(sub.user.name || 'User', storeName);
    await sendEmail(sub.user.email, email.subject, email.html);
  }
};

// ─────────────────────────────────────
// CRON JOB: Runs daily at midnight
// ─────────────────────────────────────
export const startSubscriptionCron = () => {
  // Runs every day at 00:00 (midnight)
  cron.schedule('0 0 * * *', async () => {
    console.log('\n🕛 [CRON] Subscription check started at:', new Date().toISOString());

    try {
      await sendWarningEmails();
      await deactivateExpiredStores();
      console.log('✅ [CRON] Subscription check completed\n');
    } catch (error) {
      console.error('❌ [CRON] Subscription check failed:', error);
    }
  });

  console.log('⏰ Subscription cron job scheduled (daily at midnight)');
};

// ─────────────────────────────────────
// EXPORT: Send cancellation email
// (Used by subscription.service.ts)
// ─────────────────────────────────────
export const sendCancellationEmail = async (
  userEmail: string,
  userName: string,
  storeName: string,
  endDate: Date,
) => {
  const email = cancelledEmail(userName, storeName, endDate);
  await sendEmail(userEmail, email.subject, email.html);
};