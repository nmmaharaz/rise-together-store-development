import { Router } from "express";
import { footerController } from "./footer.controller";




const router = Router();
router.post("/:storeId", footerController.createFooter);
router.get("/:storeId",footerController.getFooterByStore);
router.patch("/:storeId",footerController.updateFooter);
router.delete("/:storeId",footerController.deleteFooter);

export const footerRouter = router;