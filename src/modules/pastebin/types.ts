export interface Paste {
  id: string
  content: string
  username: string
  createdAt: number
}

export interface PasteStore {
  pastes: Paste[]
}
