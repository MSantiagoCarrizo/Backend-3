import { Router } from "express";
import { getDeliveries, getDeliveryById, createDelivery, updateDeliveryStatus, uploadDeliveryProof, deleteDelivery } from "../controllers/delivery.controller.js";
import { uploadProof } from "../middlewares/upload.middleware.js";

const router = Router();

router.get("/", getDeliveries);
router.get("/:did", getDeliveryById);
router.post("/", createDelivery);
router.put("/:did/status", updateDeliveryStatus);
router.post("/:did/proof", uploadProof, uploadDeliveryProof);
router.delete("/:did", deleteDelivery);

export default router;