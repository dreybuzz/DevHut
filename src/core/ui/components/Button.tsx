import React from 'react'

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'
  size?: 'sm' | 'md' | 'lg'
  isLoading?: boolean
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  isLoading,
  children,
  className = '',
  ...props
}) => {
  const base =
    'font-medium rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-offset-1 inline-flex items-center justify-center dark:focus:ring-offset-devhut-gray-900'

  const variants: Record<string, string> = {
    primary: 'bg-devhut-blue-600 text-white hover:bg-devhut-blue-700 focus:ring-devhut-blue-300',
    secondary: 'bg-devhut-amber-600 text-white hover:bg-devhut-amber-700 focus:ring-devhut-amber-300',
    outline:
      'border-2 border-devhut-blue-600 text-devhut-blue-600 hover:bg-devhut-blue-50 focus:ring-devhut-blue-300 dark:border-devhut-blue-400 dark:text-devhut-blue-400 dark:hover:bg-devhut-blue-900/30',
    ghost:
      'text-devhut-blue-600 hover:bg-devhut-blue-50 focus:ring-devhut-blue-300 dark:text-devhut-blue-400 dark:hover:bg-devhut-blue-900/30',
    danger: 'bg-red-600 text-white hover:bg-red-700 focus:ring-red-300',
  }

  const sizes: Record<string, string> = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-sm',
    lg: 'px-6 py-3 text-base',
  }

  return (
    <button
      className={`${base} ${variants[variant]} ${sizes[size]} disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
      disabled={isLoading || props.disabled}
      {...props}
    >
      {isLoading && (
        <svg className="animate-spin -ml-1 mr-2 h-4 w-4" viewBox="0 0 24 24" fill="none">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
      )}
      {children}
    </button>
  )
}
