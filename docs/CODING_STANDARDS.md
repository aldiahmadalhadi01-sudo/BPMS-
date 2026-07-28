# BPMS Coding Standards & Design Principles

## 1. Core Principles

- **ES2022 Standard**: Modern JavaScript / TypeScript capabilities (nullish coalescing, optional chaining, async/await).
- **SOLID Design Principles**:
  - *Single Responsibility*: Each component or hook performs one clean action.
  - *Open/Closed*: Components open for extension via props, closed for modification.
  - *Liskov Substitution*: Strict TypeScript interfaces ensure prop type compatibility.
  - *Interface Segregation*: Granular prop definitions.
  - *Dependency Inversion*: API clients and store handlers injected via hooks and providers.
- **Clean Architecture & Atomic Design**:
  - `components/ui`: Primitive, unstyled/styled atomic components.
  - `components/common`: Composite UI structural components.
  - `components/architecture`: Domain-agnostic blueprint tools.

## 2. Naming Conventions

- **Variables & Functions**: `camelCase` (e.g., `calculateTotalCost`, `useGASQuery`)
- **Components & Layouts**: `PascalCase` (e.g., `MainLayout`, `FolderTreeViewer`)
- **Constants**: `UPPER_SNAKE_CASE` (e.g., `DEFAULT_TIMEOUT_MS`, `API_ENDPOINTS`)
- **Files**: `.tsx` for React components, `.ts` for TypeScript utilities, `.gs` for Apps Script.
