// utils/generateOTP.ts
export const generateOTP = (): string => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// In your auth controller
const verificationOTP = generateOTP();
// Store OTP in database with expiration
// Send email with OTP instead of token