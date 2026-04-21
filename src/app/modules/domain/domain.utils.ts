import dns from "dns/promises"
import config from "../../config"

const SERVER_IP = config.ip_address
const PLATFORM_DOMAIN = config.domain

export const checkARecord = async (domain: string) => {
  try {
    const records = await dns.resolve4(domain)
    return records.includes(SERVER_IP)
  } catch {
    return false
  }
}

export const checkCNAME = async (domain: string) => {
  try {
    const records = await dns.resolveCname(domain)
    return records.includes(PLATFORM_DOMAIN)
  } catch {
    return false
  }
}

export const formatCustomDomain = (result: any) => {
  return {
    id: result.id,
    customDomain: result.customDomain,
    storeId: result.storeId,
  };
};
