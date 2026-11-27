/** localStorage key: comma-separated owner ids that have already seen the "My Profile" intro. */
export const PROFILE_INTRO_SEEN_KEY = 'ourpg.intro.myProfile';

/**
 * True only the first time for this owner on this device, and records it.
 * Returns false when storage is unavailable, so the intro can never repeat on every visit.
 */
export function claimProfileIntro(ownerId: string): boolean {
  try {
    const seen = (localStorage.getItem(PROFILE_INTRO_SEEN_KEY) ?? '').split(',').filter(Boolean);
    if (seen.includes(ownerId)) return false;
    localStorage.setItem(PROFILE_INTRO_SEEN_KEY, [...seen, ownerId].join(','));
    return true;
  } catch {
    return false;
  }
}
