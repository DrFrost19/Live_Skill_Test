import { readCustomerOrders, moveToDelivered } from "../services/fileService";

const MAX_CONCURRENT = 10;
const WORKER_INTERVAL_MS = 10000;

async function processBatch(files: string[]): Promise<void> {
    for (let i = 0; i < files.length; i += MAX_CONCURRENT) {
        const batch = files.slice(i, i + MAX_CONCURRENT);
        console.log(
            `[Worker] Processing batch ${Math.floor(i / MAX_CONCURRENT) + 1}: ${batch.length} files`
        );

        const results = await Promise.allSettled(
            batch.map(async (fileName) => {
                try {
                    await moveToDelivered(fileName);
                    console.log(`[Worker] ✅ ${fileName} berhasil diproses`);
                } catch (error) {
                    const errorMessage =
                        error instanceof Error ? error.message : String(error);
                    console.error(
                        `[Worker] ❌ ${fileName} gagal diproses setelah semua retry: ${errorMessage}`
                    );
                }
            })
        );

        const fulfilled = results.filter((r) => r.status === "fulfilled").length;
        const rejected = results.filter((r) => r.status === "rejected").length;
        console.log(
            `[Worker] Batch complete: ${fulfilled} success, ${rejected} failed`
        );
    }
}

async function runWorker(): Promise<void> {
    try {
        const files = await readCustomerOrders();

        if (files.length === 0) {
            return;
        }

        console.log(
            `[Worker] Found ${files.length} order(s) to process`
        );

        await processBatch(files);

        console.log(`[Worker] Processing cycle complete`);
    } catch (error) {
        const errorMessage =
            error instanceof Error ? error.message : String(error);
        console.error(`[Worker] Error in worker cycle: ${errorMessage}`);
    }
}

let workerInterval: NodeJS.Timeout | null = null;

export function startWorker(): void {
    if (workerInterval) {
        console.log("[Worker] Worker already running");
        return;
    }

    console.log(
        `[Worker] Starting worker (interval: ${WORKER_INTERVAL_MS / 1000}s, max concurrent: ${MAX_CONCURRENT})`
    );

    workerInterval = setInterval(runWorker, WORKER_INTERVAL_MS);
}

export function stopWorker(): void {
    if (workerInterval) {
        clearInterval(workerInterval);
        workerInterval = null;
        console.log("[Worker] Worker stopped");
    }
}
