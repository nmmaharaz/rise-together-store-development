import httpStatus from "http-status";
import ApiError from "../../../../utils/apiErrors";
import { prisma } from "../../../lib/prisma";

type WeightRulePayload = {
  courierCode?: string | null;
  zoneId?: string | null;
  minWeight: number;
  maxWeight?: number | null;
  price: number;
  extraPerKg?: number | null;
  codPercent?: number | null;
  isActive?: boolean;
};

const validatePayload = (payload: WeightRulePayload) => {
  if (payload.minWeight < 0) {
    throw new ApiError(httpStatus.BAD_REQUEST, "minWeight cannot be negative");
  }

  if (payload.price < 0) {
    throw new ApiError(httpStatus.BAD_REQUEST, "price cannot be negative");
  }

  if (
    payload.extraPerKg !== undefined &&
    payload.extraPerKg !== null &&
    payload.extraPerKg < 0
  ) {
    throw new ApiError(httpStatus.BAD_REQUEST, "extraPerKg cannot be negative");
  }

  if (
    payload.codPercent !== undefined &&
    payload.codPercent !== null &&
    payload.codPercent < 0
  ) {
    throw new ApiError(httpStatus.BAD_REQUEST, "codPercent cannot be negative");
  }

  if (
    payload.maxWeight !== undefined &&
    payload.maxWeight !== null &&
    payload.maxWeight <= payload.minWeight
  ) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "maxWeight must be greater than minWeight"
    );
  }
};

const checkOverlap = async (
  payload: WeightRulePayload,
  excludeId?: string
) => {
  const sameScopeWhere = {
    courierCode: payload.courierCode ?? null,
    zoneId: payload.zoneId ?? null,
    ...(excludeId ? { NOT: { id: excludeId } } : {}),
  };

  const rules = await prisma.weightRule.findMany({
    where: sameScopeWhere,
  });

  const newMin = payload.minWeight;
  const newMax = payload.maxWeight ?? Infinity;

  for (const rule of rules) {
    const existingMin = rule.minWeight;
    const existingMax = rule.maxWeight ?? Infinity;

    const isOverlapping = newMin <= existingMax && newMax >= existingMin;

    if (isOverlapping) {
      throw new ApiError(
        httpStatus.BAD_REQUEST,
        "Weight range overlaps with an existing rule"
      );
    }
  }

  const openEndedExists = await prisma.weightRule.findFirst({
    where: {
      courierCode: payload.courierCode ?? null,
      zoneId: payload.zoneId ?? null,
      maxWeight: null,
      ...(excludeId ? { NOT: { id: excludeId } } : {}),
    },
  });

  if (payload.maxWeight == null && openEndedExists) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Only one open-ended weight rule is allowed per courier and zone"
    );
  }
};


const getAll = async () => {
  return prisma.weightRule.findMany({
    orderBy: [{ zoneId: "asc" }, { minWeight: "asc" }],
  });
};

const create = async (payload: WeightRulePayload) => {
  validatePayload(payload);
  await checkOverlap(payload);

  return prisma.weightRule.create({
    data: {
      courierCode: payload.courierCode ?? null,
      zoneId: payload.zoneId ?? null,
      minWeight: payload.minWeight,
      maxWeight: payload.maxWeight ?? null,
      price: payload.price,
      extraPerKg: payload.extraPerKg ?? null,
      codPercent: payload.codPercent ?? null,
      isActive: payload.isActive ?? true,
    },
  });
};

const update = async (id: string, payload: WeightRulePayload) => {
  const exists = await prisma.weightRule.findUnique({ where: { id } });
  if (!exists) {
    throw new ApiError(httpStatus.NOT_FOUND, "Weight rule not found");
  }

  validatePayload(payload);
  await checkOverlap(payload, id);

  return prisma.weightRule.update({
    where: { id },
    data: {
      courierCode: payload.courierCode ?? null,
      zoneId: payload.zoneId ?? null,
      minWeight: payload.minWeight,
      maxWeight: payload.maxWeight ?? null,
      price: payload.price,
      extraPerKg: payload.extraPerKg ?? null,
      codPercent: payload.codPercent ?? null,
      isActive: payload.isActive ?? true,
    },
  });
};

const remove = async (id: string) => {
  const exists = await prisma.weightRule.findUnique({ where: { id } });
  if (!exists) {
    throw new ApiError(httpStatus.NOT_FOUND, "Weight rule not found");
  }

  return prisma.weightRule.delete({ where: { id } });
};

const findApplicableRule = async (
  weight: number,
  courierCode?: string | null,
  zoneId?: string | null
) => {
  let rule = await prisma.weightRule.findFirst({
    where: {
      isActive: true,
      courierCode: courierCode ?? null,
      zoneId: zoneId ?? null,
      minWeight: { lte: weight },
      OR: [{ maxWeight: null }, { maxWeight: { gte: weight } }],
    },
    orderBy: { minWeight: "desc" },
  });

  if (!rule && zoneId) {
    rule = await prisma.weightRule.findFirst({
      where: {
        isActive: true,
        courierCode: courierCode ?? null,
        zoneId: null,
        minWeight: { lte: weight },
        OR: [{ maxWeight: null }, { maxWeight: { gte: weight } }],
      },
      orderBy: { minWeight: "desc" },
    });
  }

  if (!rule) {
    throw new ApiError(
      httpStatus.NOT_FOUND,
      "No weight rule found for this shipment"
    );
  }

  return rule;
};
const generateBulkRules = async (payload: {
  courierCode?: string | null;
  zoneId?: string | null;
  basePrice: number;
  step: number; // 1kg interval
  maxLimit: number; // upto 5kg / 10kg
}) => {
  const { basePrice, step, maxLimit, courierCode, zoneId } = payload;

  const rules = [];

  let currentMin = 0;
  let currentPrice = basePrice;

  while (currentMin < maxLimit) {
    const currentMax = currentMin + step;

    rules.push({
      courierCode: courierCode ?? null,
      zoneId: zoneId ?? null,
      minWeight: currentMin,
      maxWeight: currentMax,
      price: currentPrice,
      isActive: true,
    });

    currentMin = currentMax;

    // price increment logic (customize it)
    currentPrice += 30;
  }

  return prisma.weightRule.createMany({
    data: rules,
    skipDuplicates: true,
  });
};

export const WeightRuleService = {
  getAll,
  create,
  update,
  remove,
  findApplicableRule,
   generateBulkRules,
};