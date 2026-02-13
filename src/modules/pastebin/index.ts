import { Module, ModuleContext } from '@/core/types/module'
import { config } from './module.config'
import PasteBin from './components/PasteBin'
import PasteBinSettings from './settings'

export const pastebin: Module = {
  config,
  Component: PasteBin,
  SettingsComponent: PasteBinSettings,

  initialize: async (context: ModuleContext) => {
    context.logger.log('PasteBin module initialized')
    // In Electron, the server would be started here via IPC
    // In browser mode, we use localStorage (handled in usePastes hook)
  },

  onDisable: async () => {
    console.log('[pastebin] Module disabled')
  },
}

export default pastebin
