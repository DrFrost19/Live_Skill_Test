import http from "http";

const BASE_URL = "http://localhost:3000";

function postOrder(data: any): Promise<{ status: number; body: any; duration: number }> {
    return new Promise((resolve, reject) => {
        const payload = JSON.stringify(data);
        const start = Date.now();

        const req = http.request(
            `${BASE_URL}/api/orders`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Content-Length": Buffer.byteLength(payload),
                },
            },
            (res) => {
                let body = "";
                res.on("data", (chunk) => (body += chunk));
                res.on("end", () => {
                    resolve({
                        status: res.statusCode || 0,
                        body: JSON.parse(body),
                        duration: Date.now() - start,
                    });
                });
            }
        );

        req.on("error", reject);
        req.write(payload);
        req.end();
    });
}

function separator(title: string) {
    console.log(`\n${"=".repeat(60)}`);
    console.log(`  ${title}`);
    console.log(`${"=".repeat(60)}`);
}

async function sleep(ms: number) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

const sampleOrder = (customerId: number, name: string, email: string) => ({
    id_customer: customerId,
    name,
    email,
    address: "Test Address",
    payment_type: "Transfer",
    items: [
        { id_product: 1, name: "Lorem Ipsum", price: 5000, qty: 2 },
        { id_product: 2, name: "Product B", price: 3000, qty: 1 },
    ],
});

async function testSingleOrder() {
    separator("TEST 1: Single Order (Point 1a, 1b, 1d, 1f)");
    console.log("Mengirim 1 order dari customer 1...\n");

    const result = await postOrder(sampleOrder(1, "Jhon Doe", "jhon.doe@gmail.com"));

    console.log(`Status: ${result.status}`);
    console.log(`Response: ${JSON.stringify(result.body, null, 2)}`);
    console.log(`Duration: ${result.duration}ms`);
}

async function testConcurrentSameCustomer() {
    separator("TEST 2: Concurrent Same Customer (Point 1e - Concurrency Control)");
    console.log("Mengirim 3 request BERSAMAAN dari customer yang SAMA (id=2)...\n");

    const start = Date.now();
    const results = await Promise.all([
        postOrder(sampleOrder(2, "Jane Doe", "jane@mail.com")),
        postOrder(sampleOrder(2, "Jane Doe", "jane@mail.com")),
        postOrder(sampleOrder(2, "Jane Doe", "jane@mail.com")),
    ]);

    const totalDuration = Date.now() - start;

    results.forEach((r, i) => {
        console.log(`  Request ${i + 1}: ${r.body.result.order_number} (${r.duration}ms)`);
    });

    console.log(`\nTotal duration: ${totalDuration}ms`);

    const orderNumbers = results.map((r) => r.body.result.order_number);
    const isUnique = new Set(orderNumbers).size === orderNumbers.length;
}

async function testConcurrentDifferentCustomers() {
    separator("TEST 3: Concurrent Different Customers (Point 1b - Async Non-Blocking)");
    console.log("Mengirim 3 request BERSAMAAN dari customer BERBEDA (id=3,4,5)...\n");

    const start = Date.now();
    const results = await Promise.all([
        postOrder(sampleOrder(3, "Alice", "alice@mail.com")),
        postOrder(sampleOrder(4, "Bob", "bob@mail.com")),
        postOrder(sampleOrder(5, "Charlie", "charlie@mail.com")),
    ]);

    const totalDuration = Date.now() - start;

    results.forEach((r, i) => {
        console.log(`  Request ${i + 1}: ${r.body.result.order_number} (${r.duration}ms)`);
    });

    console.log(`\nTotal duration: ${totalDuration}ms`);
}

async function testWorker() {
    separator("TEST 4: Worker Update Status (Point 2)");
    console.log("Mengirim 1 order, lalu menunggu worker memproses...\n");

    const result = await postOrder(sampleOrder(6, "Worker Test", "worker@mail.com"));
    console.log(`Order created: ${result.body.result.order_number}`);

    const fs = await import("fs/promises");
    const path = await import("path");

    const customerOrderDir = path.join(process.cwd(), "database", "customer-order");
    const deliveredOrderDir = path.join(process.cwd(), "database", "delivered-order");
    const fileName = `${result.body.result.order_number}.json`;

    const filesBefore = await fs.readdir(customerOrderDir);
    console.log(`\nFiles di customer-order (sebelum worker): ${filesBefore.length}`);
    console.log(`  ${filesBefore.join(", ") || "(kosong)"}`);

    await sleep(12000);

    const filesAfterCustomer = await fs.readdir(customerOrderDir);
    const filesAfterDelivered = await fs.readdir(deliveredOrderDir);

    console.log(`\nFiles di customer-order (setelah worker): ${filesAfterCustomer.length}`);
    console.log(`  ${filesAfterCustomer.join(", ") || "(kosong)"}`);
    console.log(`Files di delivered-order: ${filesAfterDelivered.length}`);
    console.log(`  ${filesAfterDelivered.join(", ")}`);

    try {
        const deliveredPath = path.join(deliveredOrderDir, fileName);
        const content = JSON.parse(await fs.readFile(deliveredPath, "utf-8"));
        console.log(`\nStatus order: "${content.status}"`);
    } catch {
        console.log(`\nFile ${fileName} belum ada di delivered-order`);
    }
}

async function testValidation() {
    separator("TEST 5: Input Validation");
    console.log("Mengirim request tanpa id_customer...\n");

    const result = await postOrder({ address: "Test", items: [] });
    console.log(`Status: ${result.status}`);
    console.log(`Response: ${JSON.stringify(result.body, null, 2)}`);
}

async function main() {
    console.log("╔══════════════════════════════════════════════════════════╗");
    console.log("║        ORDER MANAGEMENT SYSTEM - AUTOMATED TEST        ║");
    console.log("╚══════════════════════════════════════════════════════════╝");
    console.log(`\nServer: ${BASE_URL}`);
    console.log(`Time: ${new Date().toLocaleString()}\n`);

    try {
        await testSingleOrder();
        await testConcurrentSameCustomer();
        await testConcurrentDifferentCustomers();
        await testWorker();
        await testValidation();

        separator("ALL TESTS COMPLETED");
    } catch (error) {
        console.error("\nTest failed:", error);
    }

    process.exit(0);
}

main();
