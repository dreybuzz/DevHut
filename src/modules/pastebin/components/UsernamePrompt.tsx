import { useState } from 'react'

interface UsernamePromptProps {
  onSubmit: (username: string) => void
}

export default function UsernamePrompt({ onSubmit }: UsernamePromptProps) {
  const [input, setInput] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = input.trim()
    if (!trimmed) { setError('Username cannot be empty'); return }
    if (trimmed.length > 30) { setError('Username too long (max 30 characters)'); return }
    onSubmit(trimmed)
  }

  return (
    <div className="flex items-center justify-center h-full bg-gradient-to-br from-devhut-blue-50 to-devhut-purple-50 dark:from-devhut-gray-900 dark:to-devhut-gray-800">
      <div className="bg-white dark:bg-devhut-gray-800 rounded-xl shadow-xl p-8 w-full max-w-sm border border-devhut-gray-200 dark:border-devhut-gray-700">
        <div className="text-center mb-6">
          <div className="text-4xl mb-3">📋</div>
          <h1 className="text-2xl font-bold text-devhut-gray-900 dark:text-devhut-gray-100 mb-1">Local PasteBin</h1>
          <p className="text-devhut-gray-500 dark:text-devhut-gray-400 text-sm">Enter your username to get started</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <input
              type="text"
              value={input}
              onChange={(e) => { setInput(e.target.value); setError('') }}
              placeholder="e.g., john_dev"
              autoFocus
              className="w-full px-4 py-2.5 border border-devhut-gray-300 dark:border-devhut-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-devhut-blue-500 focus:border-transparent text-devhut-gray-900 dark:text-devhut-gray-100 bg-white dark:bg-devhut-gray-700 placeholder-devhut-gray-400 dark:placeholder-devhut-gray-500"
            />
            {error && <p className="text-red-500 text-sm mt-1.5">{error}</p>}
          </div>
          <button
            type="submit"
            className="w-full bg-devhut-blue-600 text-white py-2.5 rounded-lg hover:bg-devhut-blue-700 font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-devhut-blue-300 focus:ring-offset-1 dark:focus:ring-offset-devhut-gray-800"
          >
            Continue
          </button>
        </form>

        <p className="text-xs text-devhut-gray-400 dark:text-devhut-gray-500 text-center mt-4">
          Your username is stored locally and visible to other users on the network.
        </p>
      </div>
    </div>
  )
}
