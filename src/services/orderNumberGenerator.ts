import * as fs from "fs/promises";
import * as path from "path";

const COUNTER_FILE = path.join(
    process.cwd(),
    "database",
    "counters.json"
);

let counterLock: Promise<void> = Promise.resolve();

interface CounterData {
    [dateKey: string]: number;
}

async function readCounters(): Promise<CounterData> {
    try {
        const data = await fs.readFile(COUNTER_FILE, "utf-8");
        return JSON.parse(data);
    } catch {
        return {};
    }
}

async function writeCounters(counters: CounterData): Promise<void> {
    const dir = path.dirname(COUNTER_FILE);
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(COUNTER_FILE, JSON.stringify(counters, null, 2), "utf-8");
}

function formatDate(date: Date): string {
    const dd = String(date.getDate()).padStart(2, "0");
    const mm = String(date.getMonth() + 1).padStart(2, "0");
    const yy = String(date.getFullYear()).slice(-2);
    return `${dd}${mm}${yy}`;
}

export async function generateOrderNumber(
    customerId: number
): Promise<string> {
    const previousLock = counterLock;
    let releaseLock!: () => void;
    counterLock = new Promise<void>((resolve) => {
        releaseLock = resolve;
    });

    try {
        await previousLock;

        const dateStr = formatDate(new Date());
        const counterKey = dateStr;

        const counters = await readCounters();
        const currentNumber = (counters[counterKey] || 0) + 1;

        counters[counterKey] = currentNumber;
        await writeCounters(counters);

        const runningNumber = String(currentNumber).padStart(5, "0");

        const orderNumber = `ORDER-${customerId}-${dateStr}-${runningNumber}`;
        console.log(`[OrderNumber] Generated: ${orderNumber}`);

        return orderNumber;
    } finally {
        releaseLock();
    }
}
