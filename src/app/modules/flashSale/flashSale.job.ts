import cron from "node-cron";
import { FlashSaleService } from "./flashSale.service";

export const startFlashSaleCleanupJob = () => {
  // every 5 minutes check for expired flash sales and deactivate them 
  cron.schedule("*/5 * * * *", async () => {
    try {
      console.log("🕒 Checking for expired flash sales...");
      await FlashSaleService.deactivateExpiredSales();
    } catch (error) {
      console.error("❌ Flash Sale Cron Error:", error);
    }
  });
};