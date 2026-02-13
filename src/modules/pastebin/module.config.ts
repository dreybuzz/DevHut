import { ModuleConfig } from '@/core/types/module'

export const config: ModuleConfig = {
  id: 'pastebin',
  name: 'Local PasteBin',
  description: 'Network-accessible note sharing. Like sticky notes + pastebin.',
  version: '1.0.0',
  icon: '📋',
  author: 'Dammy',
  permissions: ['network', 'storage:read', 'storage:write'],
}
