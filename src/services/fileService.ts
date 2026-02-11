import * as fs from "fs/promises";
import * as path from "path";
import { withRetry } from "../utils/retry";

const BASE_DIR = path.join(process.cwd(), "database");
const CUSTOMER_ORDER_DIR = path.join(BASE_DIR, "customer-order");
const DELIVERED_ORDER_DIR = path.join(BASE_DIR, "delivered-order");

export async function initDirectories(): Promise<void> {
    await fs.mkdir(CUSTOMER_ORDER_DIR, { recursive: true });
    await fs.mkdir(DELIVERED_ORDER_DIR, { recursive: true });
    console.log("[FileService] Directories initialized");
}

export async function saveOrderFile(
    orderNumber: string,
    orderData: object
): Promise<void> {
    const filePath = path.join(CUSTOMER_ORDER_DIR, `${orderNumber}.json`);

    await withRetry(
        async () => {
            await fs.writeFile(
                filePath,
                JSON.stringify(orderData, null, 2),
                "utf-8"
            );
            console.log(`[FileService] Order saved: ${filePath}`);
        },
        3,
        `saveOrderFile(${orderNumber})`
    );
}

export async function readCustomerOrders(): Promise<string[]> {
    try {
        const files = await fs.readdir(CUSTOMER_ORDER_DIR);
        return files.filter((f) => f.endsWith(".json"));
    } catch {
        return [];
    }
}

export async function readOrderFile(fileName: string): Promise<any> {
    const filePath = path.join(CUSTOMER_ORDER_DIR, fileName);
    const data = await fs.readFile(filePath, "utf-8");
    return JSON.parse(data);
}

export async function existsInDelivered(fileName: string): Promise<boolean> {
    try {
        await fs.access(path.join(DELIVERED_ORDER_DIR, fileName));
        return true;
    } catch {
        return false;
    }
}

export async function moveToDelivered(fileName: string): Promise<void> {
    await withRetry(
        async () => {
            const sourcePath = path.join(CUSTOMER_ORDER_DIR, fileName);
            const destPath = path.join(DELIVERED_ORDER_DIR, fileName);

            const alreadyExists = await existsInDelivered(fileName);
            if (alreadyExists) {
                console.log(
                    `[FileService] File ${fileName} sudah ada di delivered-order, skip.`
                );
                return;
            }

            const data = await fs.readFile(sourcePath, "utf-8");
            const orderData = JSON.parse(data);

            orderData.status = "Dikirim ke customer";

            await fs.writeFile(
                destPath,
                JSON.stringify(orderData, null, 2),
                "utf-8"
            );

            await fs.unlink(sourcePath);

            console.log(`[FileService] Order ${fileName} moved to delivered-order`);
        },
        3,
        `moveToDelivered(${fileName})`
    );
}

export { CUSTOMER_ORDER_DIR, DELIVERED_ORDER_DIR };
