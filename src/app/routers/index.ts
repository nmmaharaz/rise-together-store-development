import { Router } from "express";
import { StoreRoutes } from "../modules/store/store_information/store.routes";
import { authRoute } from "../modules/auth/auth.route";
import { VendorCourierRoutes } from "../modules/vendorCourier/vendorCourier.routes";
import { CourierRoutes } from "../modules/courier/courier.routes";
import { productRoutes } from "../modules/product/product.routes";
import { ProductPaymentRoutes } from "../modules/payments/product-payments/payment.routes";
import { cartRouter } from "../modules/Cart/cart.route";
import { couponRoutes } from "../modules/coupon/coupon.routes";
import { HeroImageRoutes } from "../modules/dynamicStore/heroImage/heroImage.route";
import { ShipmentRoutes } from "../modules/shipment/shipment.routes";
import { WebCategoryRoutes } from "../modules/webCategory/webCategory.routes";
import { SubscriptionPaymentRouter } from "../modules/payments/subscription-payments/payment.route";
import { permissionsRouter } from "../modules/permissions/permissions.routes";
import { roleRouter } from "../modules/role/role.routes";
import { FeatureRouter } from "../modules/subscription-feature/feature.route";
import { SubscriptionRouter } from "../modules/subscriptionPlan/subscriptionPlan.route";
import { UserRoutes } from "../modules/users/user.routes";
import analyticsRoutes from "../modules/vendor_dashboard/analytics.routes";
import { StorePaymentMethodRoutes } from "../modules/store/store_payment_method/storePaymentMethod.routes";
import { NotificationRoutes } from "../modules/notification/notification.route";
import { AdminRoutes } from "../modules/admin/admin.settings.route";
import { ProfileRouter } from "../modules/profile/profile.routes";
import adminOverviewRoutes from "../modules/super-admin-dashboard/overview/overview.routes";
import storeManagementRoutes from "../modules/super-admin-dashboard/stores/store.routes";
import userManagementRoutes from "../modules/super-admin-dashboard/users/users.routes";
import subscriptionManagementRoutes from "../modules/super-admin-dashboard/subscription/subscription.routes";
import orderRoutes from "../modules/super-admin-dashboard/orders/order.routes";
import paymentRoutes from "../modules/super-admin-dashboard/payment-and-billing/payment-and-billing.routes";
import { OrderRoutes } from "../modules/Orders/order.routes";
import { wishlistRoutes } from "../modules/wishlist/wishlist.route";
import { categoryRoutes } from "../modules/category/category.routes";
import { authenticate, authorize } from "../middlewares/auth";
import { rolePermissionRoutes } from "../modules/rolePermission/rolePermission.routes";
import auditRoutes from "../modules/audit/audit.routes";
import { employeeRoute } from "../modules/employee/employee.routes";
import { chatRoutes } from "../modules/chat/chat.routes";
import customersRoutes from "../modules/vendor_dashboard/customers/customers.routes";
import { MarketingRoutes } from "../modules/marketing/marketing.route";
import { addressRoute } from "../modules/address/address.routes";
import { PlatformPaymentMethodRoutes } from "../modules/store/platform_payment_method/platformPaymentMethod.routes";
import { StoreGatewayCredentialRoutes } from "../modules/store/store_payment_creadentials/storeGatewayCredential.routes";
import { FlashSaleRoutes } from "../modules/flashSale/flashSale.route";
import { DeliveryRoutes } from "../modules/delivery/delivery.routes";
import { SocialAccountRoutes } from "../modules/socialAccount/socialAccount.routes";
import { faqRouter } from "../modules/faq/faq.routes";
import { policyRoutes } from "../modules/policy/policy.routes";
import { testimonialRouter } from "../modules/dynamicStore/testimonials/testimonials.route";
import { AnnouncementBarRoutes } from "../modules/dynamicStore/announcementBar/announcement.route";
import { NavigationRoutes } from "../modules/dynamicStore/navigation/navigation.route";
import { TrustBadgeRoutes } from "../modules/dynamicStore/trustBadges/trustBadges.route";
import { BrandRoutes } from "../modules/dynamicStore/brandShowcase/brandShowcase.route";
import { footerRouter } from "../modules/dynamicStore/footer/footer.route";
import { DomainRoutes } from "../modules/domain/domain.route";

const router = Router();

router.use("/categories", categoryRoutes);
router.use("/coupons", couponRoutes);

router.use("/store", StoreRoutes);
router.use("/auth", authRoute);
// router.use("/customer", customerRoutes);
router.use("/roles", authenticate, authorize("ROLES"), roleRouter);
router.use("/products", productRoutes);
router.use(
  "/permissions",
  authenticate,
  authorize("PERMISSIONS"),
  permissionsRouter,
);
router.use("/role-permissions", rolePermissionRoutes);
router.use("/users", authenticate, authorize("USERS"), UserRoutes);
router.use("/subscription-payments", SubscriptionPaymentRouter);
router.use("/product-payments", ProductPaymentRoutes);
router.use("/notifications", NotificationRoutes);

router.use("/subscriptions", SubscriptionRouter);
router.use("/features", FeatureRouter);
router.use("/carts", cartRouter);

router.use("/announcementBar", AnnouncementBarRoutes);  // ok
router.use("/navigation", NavigationRoutes);  // ok
router.use("/heroImage", HeroImageRoutes);   // ok
router.use("/trustBadge", TrustBadgeRoutes);  // ok
router.use("/testimonials", testimonialRouter);  // ok
router.use("/brandShowcase", BrandRoutes);   // ok
router.use("/footer", footerRouter);  // ok


router.use("/flash-sale", FlashSaleRoutes);





router.use("/web-category", WebCategoryRoutes);
router.use("/store-payment-method", StorePaymentMethodRoutes);
router.use("/store-payment-credentials", StoreGatewayCredentialRoutes);
router.use("/platform-payment-method", PlatformPaymentMethodRoutes);
router.use("/profile", ProfileRouter);
router.use("/admin", AdminRoutes);

router.use("/store", analyticsRoutes);

// Dashboard Routes
// superAdmin
router.use("/super-admin", adminOverviewRoutes);
router.use("/super-admin/stores", storeManagementRoutes);
router.use("/super-admin/users", userManagementRoutes);
router.use("/super-admin/subscription", subscriptionManagementRoutes);
router.use("/super-admin/orders", orderRoutes);
router.use("/super-admin/payments", paymentRoutes);

router.use("/audit-logs", auditRoutes);


//courier
router.use("/stores", VendorCourierRoutes);
router.use("/couriers", authenticate, CourierRoutes);
router.use("/orders", OrderRoutes);
router.use("/shipments", ShipmentRoutes);
router.use("/web-category", authenticate, WebCategoryRoutes);
router.use("/employee", employeeRoute);
router.use(
  "/social-accounts",
  authenticate,
  authorize("SOCIAL-ACCOUNTS"),
  SocialAccountRoutes,
);
router.use("/faq", authenticate, authorize("FAQ"), faqRouter);
router.use("/policy", authenticate, authorize("POLICY"), policyRoutes);

router.use("/wishlist", wishlistRoutes);
router.use("/stores", customersRoutes);
router.use("/chat", chatRoutes);
router.use("/marketing", MarketingRoutes);
router.use("/addresses", addressRoute);
router.use("/vendor", DeliveryRoutes);
// Custom Domain Routes
router.use("/domain", authenticate, DomainRoutes)

export default router;
