import { create } from 'zustand'
import { Paste } from './types'

interface PasteBinState {
  pastes: Paste[]
  loading: boolean
  username: string | null
  setPastes: (pastes: Paste[]) => void
  addPaste: (paste: Paste) => void
  removePaste: (id: string) => void
  setLoading: (loading: boolean) => void
  setUsername: (username: string) => void
}

export const usePasteBinStore = create<PasteBinState>()((set) => ({
  pastes: [],
  loading: false,
  username: null,

  setPastes: (pastes) => set({ pastes }),
  addPaste: (paste) => set((state) => ({ pastes: [...state.pastes, paste] })),
  removePaste: (id) =>
    set((state) => ({ pastes: state.pastes.filter((p) => p.id !== id) })),
  setLoading: (loading) => set({ loading }),
  setUsername: (username) => set({ username }),
}))
