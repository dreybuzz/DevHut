# DevHut

A modular, open-source developer tool suite delivered as an Electron desktop application.

## Features

- **Modular Architecture**: Each tool is a self-contained module with its own state, storage, and UI
- **Local PasteBin**: Network-accessible collaborative note sharing (first module)
- **Permission System**: Modules declare required permissions at load time
- **Real-time Updates**: WebSocket-powered live updates across network clients
- **Auto-Updates**: Built-in update mechanism via GitHub releases
- **Design System**: Consistent, accessible UI with the DevHut brand

## Tech Stack

- **Frontend**: React 18 + TypeScript + Tailwind CSS + Zustand
- **Desktop**: Electron 28+
- **Server**: Express.js + WebSocket (per-module)
- **Build**: Vite + electron-builder

## Quick Start

```bash
# Install dependencies
pnpm install

# Start development (React only - browser mode)
pnpm dev

# Start with Electron
pnpm electron:dev

# Build for production
pnpm electron:build
```

## Project Structure

```
devhut/
├── electron/          # Electron main process
│   ├── main.ts        # Entry point
│   ├── preload.ts     # IPC bridge
│   └── ipc/           # IPC handlers
├── src/
│   ├── core/          # Framework (types, storage, modules, UI)
│   ├── modules/       # Self-contained module packages
│   │   └── pastebin/  # Local PasteBin module
│   └── pages/         # App pages (Home, Settings, etc.)
└── public/            # Static assets
```

## Creating a New Module

1. Create a folder in `src/modules/your-module/`
2. Define `module.config.ts` with metadata and permissions
3. Export a `Module` object from `index.ts`
4. Register in `src/core/ModuleLoader.ts`

See `src/modules/pastebin/` for a complete example.

## Design System

DevHut uses a custom design system with:
- **Primary Blue** (#3B82F6): Main interactive elements
- **Accent Amber** (#F59E0B): Secondary actions
- **Tertiary Purple** (#A855F7): Creative accents

All colors are available via Tailwind classes (`devhut-blue-*`, `devhut-amber-*`, etc.) and CSS variables.

## License

MIT
