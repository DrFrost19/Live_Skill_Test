import { delay } from "../utils/delay";
import { generateOrderNumber } from "./orderNumberGenerator";
import { saveOrderFile } from "./fileService";
import { lockManager } from "./lockManager";

interface OrderItem {
    id_product: number;
    name: string;
    price: number;
    qty: number;
}

export interface OrderRequest {
    id_customer: number;
    name: string;
    email: string;
    address: string;
    payment_type: string;
    items: OrderItem[];
}

interface OrderData {
    no_order: string;
    id_customer: number;
    name: string;
    email: string;
    address: string;
    payment_type: string;
    items: OrderItem[];
    total: number;
    status: string;
}

export async function processOrder(
    orderRequest: OrderRequest
): Promise<{ order_number: string }> {
    const customerId = String(orderRequest.id_customer);

    console.log(`[OrderService] Acquiring lock for customer ${customerId}...`);
    const releaseLock = await lockManager.acquire(customerId);

    try {
        console.log(
            `[OrderService] Processing order for customer ${customerId}, delay 3 seconds...`
        );
        await delay(3000);

        const orderNumber = await generateOrderNumber(orderRequest.id_customer);

        const total = orderRequest.items.reduce(
            (sum, item) => sum + item.price * item.qty,
            0
        );

        const orderData: OrderData = {
            no_order: orderNumber,
            id_customer: orderRequest.id_customer,
            name: orderRequest.name,
            email: orderRequest.email,
            address: orderRequest.address,
            payment_type: orderRequest.payment_type,
            items: orderRequest.items,
            total,
            status: "Order Diterima",
        };

        await saveOrderFile(orderNumber, orderData);

        console.log(
            `[OrderService] Order ${orderNumber} berhasil diproses untuk customer ${customerId}`
        );

        return { order_number: orderNumber };
    } finally {
        releaseLock();
    }
}
