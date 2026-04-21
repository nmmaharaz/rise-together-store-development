import express from "express";
import {
  createEmployeeController,
  getStoreUsers,
  getUserByEmail,
  getUsersByRole,
  verifyEmployeeController,
} from "./employee.controller";
import { authenticate } from "../../middlewares/auth";

const router = express.Router();

router.post("/create-employee", authenticate, createEmployeeController);

router.get("/verify-employee", verifyEmployeeController);

router.get("/users", authenticate, getStoreUsers);

router.get("/users/role/:role", authenticate, getUsersByRole);

router.get("/users/email/:email", authenticate, getUserByEmail);

export const employeeRoute = router;
