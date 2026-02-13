import { useSharedStore } from '@/core/store'

export function useSharedData(key: string) {
  const { globalData, setGlobalData } = useSharedStore()
  return {
    value: globalData[key],
    set: (value: any) => setGlobalData(key, value),
  }
}
