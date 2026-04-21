import bcrypt from "bcrypt";
import crypto from "crypto";
import { prisma } from "../../lib/prisma";
import { sendVerificationEmailForEmployee } from "../../../utils/sentVerificationEmail";
import getVendorStoreId from "../../helpers/getVendorStoreId";

export const createEmployee = async (
  vendorId: string,
  payload: {
    userName: string;
    email: string;
    password: string;
    roleId: string;
  },
) => {
  // find vendor store
  const store = await prisma.store.findFirst({
    where: { userId: vendorId },
  });

  if (!store) {
    throw new Error("Store not found for this vendor");
  }

  const hashedPassword = await bcrypt.hash(payload.password, 10);

  const verificationCode = crypto.randomBytes(32).toString("hex");

  const employee = await prisma.user.create({
    data: {
      name: payload.userName,
      email: payload.email,
      password: hashedPassword,
      roleId: payload.roleId,
      storeId: store.id,
      emailVerified: false,
      emailVerificationCode: verificationCode,
      emailVerificationExpiry: new Date(Date.now() + 1000 * 60 * 60),
    },
  });

  // send email to vendor
  const vendor = await prisma.user.findUnique({
    where: { id: vendorId },
  });

  const verifyLink = `${process.env.BACKEND_URL}/api/v1/employee/verify-employee?code=${verificationCode}`;

  await sendVerificationEmailForEmployee(
    payload.email,
    "Verify Employee Creation",
    `Click this link to verify employee: ${verifyLink}`,
  );

  return employee;
};

export const verifyEmployee = async (code: string) => {
  const employee = await prisma.user.findFirst({
    where: {
      emailVerificationCode: code,
      emailVerificationExpiry: {
        gt: new Date(),
      },
    },
  });

  if (!employee) {
    throw new Error("Invalid or expired verification code");
  }

  const updatedEmployee = await prisma.user.update({
    where: { id: employee.id },
    data: {
      emailVerified: true,
      emailVerificationCode: null,
      emailVerificationExpiry: null,
    },
  });

  return updatedEmployee;
};

export const getStoreUsersService = async (vendorId: string) => {
  const storeId = await getVendorStoreId(vendorId);

  const users = await prisma.user.findMany({
    where: {
      storeId,
    },
  });

  return users;
};

export const getUsersByRoleService = async (
  vendorId: string,
  roleId: string,
) => {
  const storeId = await getVendorStoreId(vendorId);

  const users = await prisma.user.findMany({
    where: {
      storeId,
      roleId,
    },
  });

  return users;
};

export const getUserByEmailService = async (
  vendorId: string,
  email: string,
) => {
  const storeId = await getVendorStoreId(vendorId);

  const user = await prisma.user.findFirst({
    where: {
      storeId,
      email,
    },
  });

  return user;
};
