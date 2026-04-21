import httpStatus from "http-status";
import ApiError from "./apiErrors";


export const getParamId = (value: unknown, fieldName = "id"): string => {
  if (typeof value === "string" && value.trim().length > 0) return value;
  if (Array.isArray(value) && typeof value[0] === "string" && value[0].trim().length > 0)
    return value[0];

  throw new ApiError(httpStatus.BAD_REQUEST, `${fieldName} is required`);
};