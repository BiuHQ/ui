# @biudev/cli

[![Version](https://img.shields.io/badge/version-0.1.0-0969DA?style=flat&logo=semver&logoColor=white)](https://ui.biu.dev)
[![License: MIT](https://img.shields.io/badge/license-MIT-2EA44F?style=flat&logo=opensourceinitiative&logoColor=white)](https://github.com/BiuHQ/ui/blob/main/LICENSE)
[![Node.js >=20](https://img.shields.io/badge/Node.js-%3E%3D20-339933?style=flat&logo=nodedotjs&logoColor=white)](https://nodejs.org)
[![shadcn Registry](https://img.shields.io/badge/registry-shadcn-18181B?style=flat&logo=shadcnui&logoColor=white)](https://ui.biu.dev/r/0.1.0/registry.json)

CLI installer for copying self-contained BIU UI React 19 component and starter block source files directly into your project.

## Quick start

After this package is published, initialize configuration (`biuui.json`) in your React / Next.js / Vite project:

```bash
npx @biudev/cli init
```

Add components or starter blocks (automatically resolves component dependencies and checks `@base-ui/react`):

```bash
npx @biudev/cli add button sidebar chat-composer
npx @biudev/cli add auth-screen app-shell-flat --install
```

Check local edits against the upstream registry or list all available open-source items:

```bash
npx @biudev/cli diff
npx @biudev/cli list
```

Default registry: `https://ui.biu.dev/r/0.1.0`. Pass `--registry <url>` to override at any time.

## License

MIT
