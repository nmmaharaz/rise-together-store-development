import { Router } from "express";
import * as CustomersController from "./customers.controller";
import { authenticate } from "../../../middlewares/auth";
import validateRequest from "../../../middlewares/validateRequest";
import { customerIdSchema, customerOrdersSchema, getAllCustomersSchema } from "./customers.validation";

const router = Router();

router.use(authenticate);

router.get("/:storeId/customers", validateRequest(getAllCustomersSchema), CustomersController.getAllCustomers);

router.get("/:storeId/customers/new", CustomersController.getNewCustomers);

router.get("/:storeId/customers/top-buyers", CustomersController.getTopBuyers);

router.get("/:storeId/customers/most-active", CustomersController.getMostActiveCustomers);

router.get("/:storeId/customers/blocked", CustomersController.getBlockedCustomers);

router.get("/:storeId/customers/inactive", CustomersController.getInactiveCustomers);

router.get("/:storeId/customers/:customerId", validateRequest(customerIdSchema), CustomersController.getCustomerDetails);

router.get("/:storeId/customers/:customerId/orders", validateRequest(customerOrdersSchema), CustomersController.getCustomerOrders);

router.get("/:storeId/customers/:customerId/activity", CustomersController.getCustomerActivity);

export default router;