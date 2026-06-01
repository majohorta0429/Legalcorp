export function logStep(
  executionId: string,
  step: string,
  message: string
) {
  console.log(`[${executionId}] ${step} ${message}`);
}

export function logError(
  executionId: string,
  error: any
) {
  console.error(`[${executionId}] ERROR:`, error);
}