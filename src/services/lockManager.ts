type ReleaseFn = () => void;

class LockManager {
    private locks: Map<string, Promise<void>> = new Map();

    async acquire(customerId: string): Promise<ReleaseFn> {
        while (this.locks.has(customerId)) {
            console.log(
                `[Lock] Customer ${customerId} sedang diproses, request baru menunggu...`
            );
            try {
                await this.locks.get(customerId);
            } catch {
            }
        }

        let releaseFn!: ReleaseFn;
        const lockPromise = new Promise<void>((resolve) => {
            releaseFn = resolve;
        });

        this.locks.set(customerId, lockPromise);
        console.log(`[Lock] Lock acquired untuk customer ${customerId}`);

        return () => {
            this.locks.delete(customerId);
            releaseFn();
            console.log(`[Lock] Lock released untuk customer ${customerId}`);
        };
    }

    isLocked(customerId: string): boolean {
        return this.locks.has(customerId);
    }
}

export const lockManager = new LockManager();
