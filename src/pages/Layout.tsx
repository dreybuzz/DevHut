import { useState, useEffect, useMemo } from 'react'
import { Outlet, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { Logo } from '@/core/ui'
import { moduleRegistry } from '@/core/ModuleRegistry'
import { useSharedStore } from '@/core/store'
import { Module } from '@/core/types/module'
import { isElectron } from '@/core/utils/helpers'

export default function Layout() {
  const [modules, setModules] = useState<Module[]>([])
  const { moduleStatuses } = useSharedStore()
  const location = useLocation()
  const navigate = useNavigate()
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  useEffect(() => {
    setModules(moduleRegistry.getAllModules())
  }, [moduleStatuses])

  const enabledModules = modules.filter((m) => moduleStatuses[m.config.id] !== false)

  // Detect which module is active from the route
  const activeModule = useMemo(() => {
    const match = location.pathname.match(/^\/modules\/([^/]+)/)
    if (match) {
      return modules.find((m) => m.config.id === match[1]) || null
    }
    return null
  }, [location.pathname, modules])

  const isMac = typeof navigator !== 'undefined' && /Mac/.test(navigator.platform)
  const inElectron = isElectron()
  // Extra top padding on macOS Electron for traffic light buttons
  const macPadding = isMac && inElectron

  const navLinkClass = (isActive: boolean) =>
    `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors electron-no-drag ${
      isActive
        ? 'bg-devhut-blue-50 text-devhut-blue-700 dark:bg-devhut-blue-900/30 dark:text-devhut-blue-300'
        : 'text-devhut-gray-600 hover:bg-devhut-gray-100 hover:text-devhut-gray-900 dark:text-devhut-gray-400 dark:hover:bg-devhut-gray-700/50 dark:hover:text-devhut-gray-200'
    }`

  return (
    <div className="flex h-screen bg-devhut-gray-50 dark:bg-devhut-gray-900">
      {/* Sidebar */}
      <aside
        className={`bg-white dark:bg-devhut-gray-800 border-r border-devhut-gray-200 dark:border-devhut-gray-700 flex flex-col transition-all duration-200 ${
          sidebarCollapsed ? 'w-16' : 'w-60'
        }`}
      >
        {/* Header / Logo area — with macOS traffic light safe zone */}
        <div
          className={`flex items-center justify-between px-4 py-4 border-b border-devhut-gray-200 dark:border-devhut-gray-700 electron-drag ${
            macPadding ? 'pt-10' : ''
          }`}
        >
          {activeModule ? (
            // Show active module icon + name
            <div className="flex items-center gap-2 min-w-0 electron-no-drag">
              <span className={`flex-shrink-0 ${sidebarCollapsed ? 'text-xl' : 'text-2xl'}`}>
                {activeModule.config.icon || '📦'}
              </span>
              {!sidebarCollapsed && (
                <span className="font-semibold text-sm text-devhut-gray-900 dark:text-devhut-gray-100 truncate">
                  {activeModule.config.name}
                </span>
              )}
            </div>
          ) : (
            // Show DevHut logo
            <div className="electron-no-drag">
              <Logo size={sidebarCollapsed ? 'sm' : 'md'} showText={!sidebarCollapsed} />
            </div>
          )}
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="text-devhut-gray-400 hover:text-devhut-gray-600 dark:hover:text-devhut-gray-300 p-1 rounded electron-no-drag flex-shrink-0"
            title={sidebarCollapsed ? 'Expand' : 'Collapse'}
          >
            <svg
              className={`w-4 h-4 transition-transform ${sidebarCollapsed ? 'rotate-180' : ''}`}
              fill="none" viewBox="0 0 24 24" stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
            </svg>
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {/* Dashboard */}
          <NavLink to="/" end className={({ isActive }) => navLinkClass(isActive)}>
            <svg className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
            </svg>
            {!sidebarCollapsed && <span>Dashboard</span>}
          </NavLink>

          {/* Modules section */}
          {enabledModules.length > 0 && (
            <div className="pt-4 pb-2">
              {!sidebarCollapsed && (
                <p className="px-3 text-xs font-semibold text-devhut-gray-400 dark:text-devhut-gray-500 uppercase tracking-wider">
                  Modules
                </p>
              )}
            </div>
          )}
          {enabledModules.map((mod) => (
            <NavLink
              key={mod.config.id}
              to={`/modules/${mod.config.id}`}
              className={({ isActive }) => navLinkClass(isActive)}
            >
              <span className="text-lg flex-shrink-0">{mod.config.icon || '📦'}</span>
              {!sidebarCollapsed && <span>{mod.config.name}</span>}
            </NavLink>
          ))}
        </nav>

        {/* Bottom section: Settings */}
        <div className="px-3 py-3 border-t border-devhut-gray-200 dark:border-devhut-gray-700 space-y-1">
          {/* If a module is active and has settings, show module settings link */}
          {activeModule && activeModule.SettingsComponent && (
            <NavLink
              to={`/modules/${activeModule.config.id}/settings`}
              className={({ isActive }) => navLinkClass(isActive)}
            >
              <svg className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
              </svg>
              {!sidebarCollapsed && <span>Module Settings</span>}
            </NavLink>
          )}
          <NavLink to="/settings" className={({ isActive }) => navLinkClass(isActive)}>
            <svg className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            {!sidebarCollapsed && <span>General Settings</span>}
          </NavLink>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-hidden">
        <Outlet />
      </main>
    </div>
  )
}
