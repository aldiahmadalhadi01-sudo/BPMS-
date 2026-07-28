# BPMS React 19 Frontend Architecture

## Stack
- React 19
- Vite 6
- React Router v7
- Tailwind CSS v4
- TanStack Query v5
- Zustand v5
- Axios

## Structure
The active application source is located in `/src`.
- `/src/api`: Axios & GAS client configuration
- `/src/components`: UI Primitives (shadcn/ui), Common components & Architectural inspection tools
- `/src/config`: Environment accessors & constants
- `/src/context`: React Context providers
- `/src/hooks`: Custom hooks & query hooks
- `/src/layouts`: Main Shell Layout & Auth Shell Layout
- `/src/pages`: Architecture views & documentation inspection pages
- `/src/routes`: React Router configuration
- `/src/store`: Zustand global state managers
- `/src/types`: TypeScript schemas & interfaces
- `/src/utils`: Styling & formatting utilities
