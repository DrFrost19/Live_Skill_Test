import { Router, Request, Response } from "express";
import { processOrder, OrderRequest } from "../services/orderService";

const router = Router();

router.post("/orders", async (req: Request, res: Response): Promise<void> => {
    try {
        const orderRequest: OrderRequest = req.body;

        if (!orderRequest.id_customer) {
            res.status(400).json({ message: "id_customer is required" });
            return;
        }
        if (!orderRequest.name) {
            res.status(400).json({ message: "name is required" });
            return;
        }
        if (!orderRequest.email) {
            res.status(400).json({ message: "email is required" });
            return;
        }
        if (!orderRequest.address) {
            res.status(400).json({ message: "address is required" });
            return;
        }
        if (!orderRequest.payment_type) {
            res.status(400).json({ message: "payment_type is required" });
            return;
        }
        if (!orderRequest.items || !Array.isArray(orderRequest.items) || orderRequest.items.length === 0) {
            res.status(400).json({ message: "items must be a non-empty array" });
            return;
        }

        console.log(
            `[Route] Received order request from customer ${orderRequest.id_customer}`
        );
        const result = await processOrder(orderRequest);

        res.status(201).json({
            message: "Order berhasil diproses",
            result,
        });
    } catch (error) {
        const errorMessage =
            error instanceof Error ? error.message : "Unknown error occurred";
        console.error(`[Route] Error processing order: ${errorMessage}`);
        res.status(500).json({
            message: "Order gagal diproses",
            error: errorMessage,
        });
    }
});

export default router;
