// /routes/customerRoutes.js
import express from "express";
import { exportCustomers } from "../controllers/customerController.js";

const router = express.Router();

// ✅ Route: GET /api/customers
router.get("/", exportCustomers);

export default router;
