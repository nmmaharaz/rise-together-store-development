// scripts/verify-pathao-store.ts

import { PathaoTokenService } from "../app/modules/shipment/pathao-token.service";

//import { PathaoTokenService } from "../src/app/modules/shipment/pathao-token.service";

async function verifyStore() {
  try {
    const accessToken = await PathaoTokenService.getValidPathaoToken(
      "2146d436-d8aa-4435-a976-9e95c4eb2c8a",
      "785af3f4-fb0f-424b-abaf-403d55f20ff4",
    );

    console.log("✅ Access token obtained\n");

    // 1. Get list of stores
    const storesResponse = await fetch(
      "https://courier-api-sandbox.pathao.com/aladdin/api/v1/stores",
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          Accept: "application/json",
        },
      },
    );

    const storesData = await storesResponse.json();

    console.log("📦 Your accessible stores:");
    console.log(JSON.stringify(storesData, null, 2));

    if (storesData.data && storesData.data.data) {
      const stores = storesData.data.data;
      console.log(`\n✅ Found ${stores.length} store(s):\n`);

      stores.forEach((store: any) => {
        console.log(`  Store ID: ${store.store_id}`);
        console.log(`  Name: ${store.store_name}`);
        console.log(`  Address: ${store.store_address}`);
        console.log(`  Status: ${store.store_status}`);
        console.log(`  ---`);
      });

      // Check if 369415 exists
      const targetStore = stores.find((s: any) => s.store_id === 369415);
      if (targetStore) {
        console.log("\n✅ Store 369415 found and accessible!");
      } else {
        console.log("\n❌ Store 369415 NOT found in accessible stores");
        console.log(
          "This means your API credentials belong to a different account",
        );
      }
    }
  } catch (error: any) {
    console.error("❌ Error:", error.message);
  }
}

verifyStore();
