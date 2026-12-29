import { useEffect, useRef } from 'react';

/**
 * Makes the phone's back gesture close whatever is open instead of leaving the site.
 *
 * One extra "guard" history entry exists while anything is open. Going back removes it
 * and runs the most recently opened handler; it is added again if something is still open.
 */
const handlers: { current: () => void }[] = [];
let guarded = window.history.state?.guard === true;
let removing = false;

function sync(): void {
  if (removing) return;
  if (handlers.length > 0 && !guarded) {
    window.history.pushState({ guard: true }, '');
    guarded = true;
  } else if (handlers.length === 0 && guarded) {
    removing = true;
    window.history.back();
  }
}

// Deferred so that swapping one screen for another doesn't touch history.
const scheduleSync = () => setTimeout(sync, 0);

window.addEventListener('popstate', (e) => {
  guarded = e.state?.guard === true;
  if (removing) removing = false;
  else if (!guarded) handlers[handlers.length - 1]?.current();
  scheduleSync();
});

export function useBackHandler(active: boolean, onBack: () => void): void {
  const handler = useRef(onBack);
  handler.current = onBack;
  useEffect(() => {
    if (active) handlers.push(handler);
    scheduleSync();
    return () => {
      const i = handlers.indexOf(handler);
      if (i >= 0) handlers.splice(i, 1);
      scheduleSync();
    };
  }, [active]);
}
