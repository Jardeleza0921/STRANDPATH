/**
 * Reference-counted body scroll lock.
 *
 * A drawer and a dialog can be open at the same time (for example while
 * confirming sign-out from the mobile menu). Counting the locks means closing
 * one surface never unlocks the page while another is still open.
 */
let locks = 0;
let previousOverflow = '';

export function lockBodyScroll() {
  if (typeof document === 'undefined') return;
  if (locks === 0) {
    previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }
  locks += 1;
}

export function unlockBodyScroll() {
  if (typeof document === 'undefined') return;
  locks = Math.max(0, locks - 1);
  if (locks === 0) {
    document.body.style.overflow = previousOverflow;
  }
}
