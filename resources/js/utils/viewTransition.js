/**
 * Progressively enhance SPA transitions with the native View Transitions API,
 * respecting prefers-reduced-motion and falling back cleanly on unsupported browsers.
 */
export function withViewTransition(callback) {
    if (
        typeof document !== 'undefined'
        && typeof document.startViewTransition === 'function'
        && !window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
    ) {
        document.startViewTransition(callback);
        return;
    }
    callback();
}
