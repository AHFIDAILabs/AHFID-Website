import { env } from '../Configs/env';

/**
 * The public site is a static export, so content changes only appear after a rebuild.
 * When SITE_DEPLOY_HOOK_URL is set (e.g. a Render deploy hook), schedule one POST shortly after the
 * last change. Bursts of edits are collapsed into a single rebuild.
 */
let timer: NodeJS.Timeout | null = null;

export function scheduleSiteRebuild(reason = 'content change') {
  if (!env.siteDeployHook) return;
  if (timer) clearTimeout(timer);
  timer = setTimeout(async () => {
    timer = null;
    try {
      const res = await fetch(env.siteDeployHook, { method: 'POST' });
      console.log(`[rebuild] triggered (${reason}) -> ${res.status}`);
    } catch (err) {
      console.error('[rebuild] failed to trigger', err);
    }
  }, env.rebuildDebounceMs);
  timer.unref?.();
}
