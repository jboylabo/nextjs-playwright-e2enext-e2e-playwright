import type { E2EConfig } from 'e2e';
import { web } from '@e2e-dev/web';
import { claudeCode } from '@e2e-dev/acp';

// e2e reads CI the same way: unset, '', '0', and 'false' mean a local run.
const ci = !['', '0', 'false'].includes(process.env.CI?.trim().toLowerCase() ?? '');

export default {
  // AI ステップは、ログイン済みの Claude Code で実行する（API キー不要）
  agents: { default: { executor: claudeCode({ model: 'sonnet' }) } },
  targets: [{
    engine: web(),
    app: {
      url: 'http://localhost:3000',
      // Next.js: the dev server here, or one you already started on that port.
      // CI serves the production build: run `npm run build` before `e2e run`.
      command: ci
        ? { executable: 'npm', args: ['run', 'start'] }
        : { executable: 'npm', args: ['run', 'dev'], reuseExisting: true },
    },
  }],
} satisfies E2EConfig;
