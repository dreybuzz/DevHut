import React from 'react'

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  helperText?: string
}

export const Input: React.FC<InputProps> = ({ label, error, helperText, className = '', ...props }) => (
  <div className="space-y-1">
    {label && <label className="block text-sm font-medium text-devhut-gray-700 dark:text-devhut-gray-300">{label}</label>}
    <input
      className={`w-full px-3 py-2 border rounded-lg text-devhut-gray-900 dark:text-devhut-gray-100 bg-white dark:bg-devhut-gray-800 placeholder-devhut-gray-400 dark:placeholder-devhut-gray-500 focus:outline-none focus:ring-2 focus:ring-devhut-blue-500 focus:border-transparent transition-colors ${
        error ? 'border-red-500 focus:ring-red-500' : 'border-devhut-gray-300 dark:border-devhut-gray-600'
      } ${className}`}
      {...props}
    />
    {error && <p className="text-sm text-red-500">{error}</p>}
    {helperText && !error && <p className="text-sm text-devhut-gray-500 dark:text-devhut-gray-400">{helperText}</p>}
  </div>
)
