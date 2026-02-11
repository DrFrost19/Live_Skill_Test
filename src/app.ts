import express from "express";
import orderRoutes from "./routes/orderRoutes";
import { initDirectories } from "./services/fileService";
import { startWorker } from "./worker/orderWorker";

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.use("/api", orderRoutes);

app.get("/health", (_req, res) => {
    res.json({
        status: "OK",
        timestamp: new Date().toISOString(),
    });
});

async function main() {
    try {
        await initDirectories();

        app.listen(PORT, () => {
            console.log(`  Order Management System`);
            console.log(`  Server running on port ${PORT}`);
            console.log(`  http://localhost:${PORT}`);

            startWorker();
        });
    } catch (error) {
        console.error("Failed to start server:", error);
        process.exit(1);
    }
}

main();
