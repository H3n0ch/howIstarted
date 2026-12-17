// What the browser remembers about the newsletter, so the signup modal doesn't nag: whether this reader already
// signed up (then never again) and when they last closed the modal (then not for a week). Stored in localStorage
// only, never sent anywhere. Client-side only.

const SUBSCRIBED = "newsletter-subscribed";
const CLOSED_AT = "signup-modal-closed-at";

/** After closing the modal, it stays away this long. */
const PAUSE_MS = 7 * 24 * 60 * 60 * 1000;

export function markSubscribed() {
  try {
    localStorage.setItem(SUBSCRIBED, "1");
  } catch {}
}

export function markModalClosed() {
  try {
    localStorage.setItem(CLOSED_AT, String(Date.now()));
  } catch {}
}

/** False when the reader signed up already or closed the modal in the last week. */
export function mayShowModal() {
  try {
    if (localStorage.getItem(SUBSCRIBED)) return false;
    const closed = Number(localStorage.getItem(CLOSED_AT) ?? 0);
    return Date.now() - closed > PAUSE_MS;
  } catch {
    return false;
  }
}
