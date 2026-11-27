/** Coalesce browser resume signals only. Explicit invalidations bypass this scheduler.
 * Contains no data, session, permissions or response cache.
 */
export function createResumeRefresh(refresh: () => void, isPending: () => boolean) {
  let timer: ReturnType<typeof setTimeout> | undefined
  let disposed = false
  const cancel = () => { if (timer !== undefined) clearTimeout(timer); timer = undefined }
  return {
    signal() {
      if (disposed || isPending()) return
      cancel()
      // Browser focus and visibility events can arrive in separate tasks.
      timer = setTimeout(() => {
        timer = undefined
        if (!disposed && !isPending()) refresh()
      }, 100)
    },
    cancel,
    dispose() { disposed = true; cancel() },
  }
}
