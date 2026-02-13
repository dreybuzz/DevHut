import React from 'react'

interface LogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl'
  className?: string
  showText?: boolean
}

const sizeMap = { sm: 24, md: 32, lg: 48, xl: 64 }

export const Logo: React.FC<LogoProps> = ({
  size = 'md',
  className = '',
  showText = false,
}) => {
  const dimension = sizeMap[size]

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <svg
        width={dimension}
        height={dimension}
        viewBox="0 0 200 200"
        xmlns="http://www.w3.org/2000/svg"
        className="flex-shrink-0"
      >
        <circle cx="100" cy="100" r="20" fill="#3B82F6" opacity="0.9" />
        <rect x="40" y="40" width="28" height="28" rx="4" fill="#3B82F6" opacity="0.7" />
        <rect x="132" y="40" width="28" height="28" rx="4" fill="#F59E0B" opacity="0.7" />
        <rect x="40" y="132" width="28" height="28" rx="4" fill="#A855F7" opacity="0.7" />
        <rect x="132" y="132" width="28" height="28" rx="4" fill="#10B981" opacity="0.7" />
        <line x1="100" y1="100" x2="54" y2="54" stroke="#3B82F6" strokeWidth="2" opacity="0.4" />
        <line x1="100" y1="100" x2="146" y2="54" stroke="#3B82F6" strokeWidth="2" opacity="0.4" />
        <line x1="100" y1="100" x2="54" y2="146" stroke="#3B82F6" strokeWidth="2" opacity="0.4" />
        <line x1="100" y1="100" x2="146" y2="146" stroke="#3B82F6" strokeWidth="2" opacity="0.4" />
      </svg>
      {showText && (
        <span
          className={`font-bold text-devhut-blue-600 dark:text-devhut-blue-400 ${
            size === 'sm' ? 'text-sm' : size === 'md' ? 'text-base' : size === 'lg' ? 'text-lg' : 'text-xl'
          }`}
        >
          DevHut
        </span>
      )}
    </div>
  )
}

export default Logo
