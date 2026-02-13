export function createLogger(namespace: string) {
  return {
    log: (...args: any[]) => console.log(`[${namespace}]`, ...args),
    error: (...args: any[]) => console.error(`[${namespace}]`, ...args),
    warn: (...args: any[]) => console.warn(`[${namespace}]`, ...args),
  }
}
