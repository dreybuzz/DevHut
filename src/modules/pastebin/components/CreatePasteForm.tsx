interface CreatePasteFormProps {
  value: string
  onChange: (value: string) => void
  onSubmit: () => void
  disabled: boolean
}

export default function CreatePasteForm({ value, onChange, onSubmit, disabled }: CreatePasteFormProps) {
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault()
      onSubmit()
    }
  }

  return (
    <div className="bg-white dark:bg-devhut-gray-800 rounded-xl shadow-sm border border-devhut-gray-200 dark:border-devhut-gray-700 p-4">
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Share a note, code snippet, or thought..."
        rows={3}
        className="w-full p-3 border border-devhut-gray-200 dark:border-devhut-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-devhut-blue-500 focus:border-transparent resize-none text-devhut-gray-900 dark:text-devhut-gray-100 bg-white dark:bg-devhut-gray-700 placeholder-devhut-gray-400 dark:placeholder-devhut-gray-500 text-sm"
      />
      <div className="flex items-center justify-between mt-3">
        <span className="text-xs text-devhut-gray-400 dark:text-devhut-gray-500">Ctrl+Enter to post</span>
        <button
          onClick={onSubmit}
          disabled={disabled || !value.trim()}
          className="bg-devhut-blue-600 text-white px-5 py-2 rounded-lg hover:bg-devhut-blue-700 disabled:bg-devhut-gray-300 dark:disabled:bg-devhut-gray-600 disabled:cursor-not-allowed font-medium text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-devhut-blue-300 focus:ring-offset-1 dark:focus:ring-offset-devhut-gray-800"
        >
          Post Note
        </button>
      </div>
    </div>
  )
}
