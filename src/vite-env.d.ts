/// <reference types="vite/client" />

declare global {
  interface Window {
    electron?: {
      ipcRenderer: {
        send: (channel: string, data?: any) => void
        invoke: (channel: string, data?: any) => Promise<any>
        on: (channel: string, callback: (...args: any[]) => void) => void
        removeAllListeners: (channel: string) => void
      }
      platform: string
      versions: {
        node: string
        electron: string
        chrome: string
      }
    }
  }
}

export {}
