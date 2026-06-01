export function generateExecutionId() {
  return Math.random()
    .toString(36)
    .substring(7)
    .toUpperCase();
}