import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@/app/App';
import '@/styles/theme.css';
import { retireSplash } from '@/app/retireSplash';

const container = document.getElementById('root');
if (!container) {
  throw new Error('Root container #root is missing from index.html');
}

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Called here rather than from an effect inside the tree, so that retiring the
// overlay is not coupled to any one component surviving a refactor.
//
// createRoot().render() schedules rather than commits, so the app is not yet on
// screen at this line. That is fine and is why every path in retireSplash ends
// in either requestAnimationFrame or a timeout: React's initial render is
// flushed in a microtask, which runs before the next frame, so by the time the
// overlay is actually removed the app has painted underneath it.
retireSplash();

// Deferred to idle, and behind a dynamic import, so neither the registration nor
// the module itself competes with the first render. Nothing in the app depends
// on the worker existing — it is an enhancement, so failure here is silent.
const registerWhenIdle = () => {
  void import('@/pwa/registerPwa').then((module) => module.registerPwa());
};
// Checked by typeof rather than `in window`: the DOM lib declares
// requestIdleCallback unconditionally, so an `in` check narrows the else branch
// to `never` and the fallback stops type-checking.
if (typeof requestIdleCallback === 'function') {
  requestIdleCallback(registerWhenIdle, { timeout: 4000 });
} else {
  // Safari <17 has no requestIdleCallback, and it is the platform that most
  // needs the worker (iOS installability).
  window.setTimeout(registerWhenIdle, 2000);
}
