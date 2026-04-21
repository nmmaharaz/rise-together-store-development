import ApiError from "../../../utils/apiErrors";
import httpStatus from "http-status";
import { prisma } from "../../lib/prisma";

// normalize address
const normalizeText = (value: string) =>
  value
    .toLowerCase()
    .replace(/[-_,]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

export const calculateDeliveryCharge = async (
  deliveryAddress: string,
  weightKg: number,
  courierCode: string
) => {
  if (!deliveryAddress) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Delivery address required");
  }

  if (!weightKg || weightKg <= 0) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Invalid weight");
  }

  // 🔥normalize input
  const normalizedAddress = normalizeText(deliveryAddress);


  // 1. FIND DELIVERY ZONE

  const zones = await prisma.deliveryZone.findMany({
    where: {
      status: "ACTIVE",
    },
  });

  let matchedZone = zones.find((zone) =>
    zone.cities.some(
      (city) => normalizeText(city) === normalizedAddress
    )
  );

  //  fallback zone (Outside Dhaka)
  if (!matchedZone) {
    matchedZone = zones.find((z) =>
      normalizeText(z.zoneName).includes("outside")
    );
  }

  if (!matchedZone) {
    throw new ApiError(
      httpStatus.NOT_FOUND,
      "Delivery zone not found"
    );
  }

  
  // 2. FIND MATCHING RULE
 
  let rule = await prisma.weightRule.findFirst({
    where: {
      isActive: true,
      courierCode,
      zoneId: matchedZone.id,
      minWeight: { lte: weightKg },
      OR: [
        { maxWeight: null },
        { maxWeight: { gte: weightKg } },
      ],
    },
    orderBy: {
      minWeight: "desc",
    },
  });

  //  fallback to global rule
  if (!rule) {
    rule = await prisma.weightRule.findFirst({
      where: {
        isActive: true,
        courierCode,
        zoneId: null,
        minWeight: { lte: weightKg },
        OR: [
          { maxWeight: null },
          { maxWeight: { gte: weightKg } },
        ],
      },
      orderBy: {
        minWeight: "desc",
      },
    });
  }

  if (!rule) {
    throw new ApiError(
      httpStatus.NOT_FOUND,
      `No weight rule for ${weightKg}kg in zone ${matchedZone.zoneName}`
    );
  }

 
  // 3. CALCULATE CHARGE

  let finalCharge = rule.price;


  if (rule.maxWeight && weightKg > rule.maxWeight) {
    const extraWeight = weightKg - rule.maxWeight;

    const extraCharge =
      Math.ceil(extraWeight) * (rule.extraPerKg || 0);

    finalCharge += extraCharge;
  }

  
  if (rule.codPercent) {
    const codFee = (finalCharge * rule.codPercent) / 100;
    finalCharge += codFee;
  }

  return {
    finalCharge: Number(finalCharge.toFixed(2)),
    matchedZone,
    appliedRule: rule,
  };
};