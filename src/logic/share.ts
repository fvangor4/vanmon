// The Share button: hands the finished picture to the iPad's own share sheet, where
// the kid (or a grown-up) picks Messages and the chat. The game sends nothing itself.

/** The part of `navigator` that shares. */
export interface Sharer {
  canShare?(data: { files: File[] }): boolean;
  share?(data: { files: File[] }): Promise<void>;
}

/** `unavailable`: this browser can't share pictures, or it broke. The screen then says how to take a screenshot. */
export type ShareResult = 'shared' | 'cancelled' | 'unavailable';

const PNG_PREFIX = 'data:image/png;base64,';

/** A plain file name for any name a kid can type: "Sparkle Kitty" is sparkle-kitty.png. */
export function pictureFileName(name: string): string {
  const plain = name
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return `${plain || 'my-creature'}.png`;
}

/**
 * The finished picture as a file. Made straight from a data URL, not with the canvas's
 * toBlob: that answers later, and an iPad only opens the share sheet during the tap.
 * Null if the browser couldn't make the picture (Safari then gives back "data:,").
 */
export function pictureFile(png: string, name: string): File | null {
  if (!png.startsWith(PNG_PREFIX) || png.length === PNG_PREFIX.length) return null;
  let bytes: string;
  try {
    bytes = atob(png.slice(PNG_PREFIX.length));
  } catch {
    return null; // not base64, so not a picture either
  }
  return new File([Uint8Array.from(bytes, (b) => b.charCodeAt(0))], pictureFileName(name), { type: 'image/png' });
}

/**
 * What the Share button does with the finished picture. Call it straight from the tap.
 * `showHelp` says how to take a screenshot instead: only when sharing doesn't work here,
 * never because the kid closed the share sheet.
 */
export async function shareOrHelp(sharer: Sharer, png: string, name: string, showHelp: () => void): Promise<void> {
  if ((await sharePicture(sharer, pictureFile(png, name))) === 'unavailable') showHelp();
}

/** Call this straight from the tap: everything up to opening the share sheet happens before it returns. */
export async function sharePicture(sharer: Sharer, file: File | null): Promise<ShareResult> {
  if (!file || !sharer.share || !sharer.canShare?.({ files: [file] })) return 'unavailable';
  try {
    await sharer.share({ files: [file] });
    return 'shared';
  } catch (e) {
    const why = e instanceof Error ? e.name : '';
    // Closed without sharing, or the sheet from an earlier tap is still open.
    if (why === 'AbortError' || why === 'InvalidStateError') return 'cancelled';
    console.warn('VanMon: could not share the picture', e);
    return 'unavailable';
  }
}
