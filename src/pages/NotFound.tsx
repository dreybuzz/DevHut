import { useNavigate } from 'react-router-dom'
import { Logo } from '@/core/ui'

export default function NotFound() {
  const navigate = useNavigate()

  return (
    <div className="flex items-center justify-center h-full bg-devhut-gray-50 dark:bg-devhut-gray-900">
      <div className="text-center">
        <Logo size="xl" className="justify-center mb-6" />
        <h1 className="text-6xl font-bold text-devhut-gray-200 dark:text-devhut-gray-700 mb-2">404</h1>
        <p className="text-lg text-devhut-gray-600 dark:text-devhut-gray-400 mb-6">Page not found</p>
        <button
          onClick={() => navigate('/')}
          className="bg-devhut-blue-600 text-white px-6 py-2.5 rounded-lg hover:bg-devhut-blue-700 font-medium transition-colors"
        >
          Back to Dashboard
        </button>
      </div>
    </div>
  )
}
