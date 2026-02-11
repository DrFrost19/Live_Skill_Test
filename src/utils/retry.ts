export async function withRetry<T>(
    fn: () => Promise<T>,
    maxRetries: number = 3,
    label: string = "operation"
): Promise<T> {
    let lastError: Error | undefined;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
            return await fn();
        } catch (error) {
            lastError = error instanceof Error ? error : new Error(String(error));
            console.error(
                `[Retry] ${label} - Attempt ${attempt}/${maxRetries} failed: ${lastError.message}`
            );

            if (attempt < maxRetries) {
                await new Promise((resolve) => setTimeout(resolve, 100 * attempt));
            }
        }
    }

    throw new Error(
        `[Retry] ${label} - All ${maxRetries} attempts failed. Last error: ${lastError?.message}`
    );
}
