import React from 'react'

interface CardProps {
  children: React.ReactNode
  className?: string
  hoverable?: boolean
  padding?: 'none' | 'sm' | 'md' | 'lg'
}

const paddingMap: Record<string, string> = { none: '', sm: 'p-3', md: 'p-4', lg: 'p-6' }

export const Card: React.FC<CardProps> = ({
  children,
  className = '',
  hoverable = true,
  padding = 'md',
}) => (
  <div
    className={`bg-white dark:bg-devhut-gray-800 border border-devhut-gray-200 dark:border-devhut-gray-700 rounded-lg shadow-sm ${
      hoverable ? 'hover:shadow-md transition-shadow' : ''
    } ${paddingMap[padding]} ${className}`}
  >
    {children}
  </div>
)
