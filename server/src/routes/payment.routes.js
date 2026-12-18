import express from "express";
import { createOrder, verifyPayment, getRecentPayments } from "../controllers/payment.controller.js";
import { protect } from "../middlewares/authMiddleware.js";

const router = express.Router();

router.post("/create-order", createOrder);
router.post("/verify", verifyPayment);
router.get("/recent", protect, getRecentPayments);

export default router;
