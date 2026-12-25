import { describe, expect, it, vi } from 'vitest';
import { pictureFile, pictureFileName, shareOrHelp, sharePicture, type Sharer } from './share';

/** The bytes every PNG starts with, then a few more. */
const BYTES = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0xff, 0x80];
const DATA_URL = `data:image/png;base64,${btoa(String.fromCharCode(...BYTES))}`;
const FILE = new File([new Uint8Array(BYTES)], 'bubblebug.png', { type: 'image/png' });

const failing = (name: string) => () => Promise.reject(new DOMException('no', name));

describe('pictureFile (the finished picture, ready to share)', () => {
  it('is a PNG with exactly the canvas\'s bytes, named after the creature', async () => {
    const file = pictureFile(DATA_URL, 'Sparkle Kitty')!;
    expect([file.name, file.type]).toEqual(['sparkle-kitty.png', 'image/png']);
    expect([...new Uint8Array(await file.arrayBuffer())]).toEqual(BYTES);
  });

  it('is nothing when the browser could not make the picture', () => {
    for (const bad of ['data:,', '', 'data:image/jpeg;base64,AAAA', 'data:image/png;base64,', 'data:image/png;base64,!!']) {
      expect(pictureFile(bad, 'Bub'), bad).toBeNull();
    }
  });

  it('has a plain file name whatever the kid typed', () => {
    expect(pictureFileName('  Zippy   fin ')).toBe('zippy-fin.png');
    expect(pictureFileName('../../etc/x')).toBe('etc-x.png');
    expect(pictureFileName('Zoë 2')).toBe('zoe-2.png');
    for (const nameless of ['', '   ', '🐝🐝', '...']) expect(pictureFileName(nameless), nameless).toBe('my-creature.png');
  });
});

describe('sharePicture', () => {
  it('opens the share sheet with the one picture and nothing else', async () => {
    const share = vi.fn<NonNullable<Sharer['share']>>(() => Promise.resolve());
    const canShare = vi.fn<NonNullable<Sharer['canShare']>>(() => true);
    expect(await sharePicture({ canShare, share }, FILE)).toBe('shared');
    // A browser answers no when asked about anything but the real files.
    expect(canShare.mock.calls).toEqual([[{ files: [FILE] }]]);
    expect(share.mock.calls).toEqual([[{ files: [FILE] }]]);
  });

  it('asks before it returns: an iPad only allows sharing during the tap itself', () => {
    const share = vi.fn(() => new Promise<void>(() => {}));
    void sharePicture({ canShare: () => true, share }, FILE);
    expect(share).toHaveBeenCalledTimes(1);
  });

  it('calls share on the navigator itself, which refuses to be called any other way', async () => {
    const nav = {
      canShare() { if (this !== nav) throw new TypeError('Illegal invocation'); return true; },
      share() { if (this !== nav) throw new TypeError('Illegal invocation'); return Promise.resolve(); },
    };
    expect(await sharePicture(nav, FILE)).toBe('shared');
  });

  it('is not a problem when the kid closes the share sheet, or taps Share twice', async () => {
    expect(await sharePicture({ canShare: () => true, share: failing('AbortError') }, FILE)).toBe('cancelled');
    expect(await sharePicture({ canShare: () => true, share: failing('InvalidStateError') }, FILE)).toBe('cancelled');
  });

  it('says so when this browser can\'t share pictures, without trying', async () => {
    const share = vi.fn(() => Promise.resolve());
    expect(await sharePicture({}, FILE)).toBe('unavailable');
    expect(await sharePicture({ share }, FILE)).toBe('unavailable');
    expect(await sharePicture({ canShare: () => false, share }, FILE)).toBe('unavailable');
    expect(await sharePicture({ canShare: () => true, share }, null)).toBe('unavailable');
    expect(share).not.toHaveBeenCalled();
  });

  it('says so when sharing is refused or breaks', async () => {
    expect(await sharePicture({ canShare: () => true, share: failing('NotAllowedError') }, FILE)).toBe('unavailable');
    expect(await sharePicture({ canShare: () => true, share: () => { throw new TypeError('broken'); } }, FILE)).toBe('unavailable');
  });
});

describe('shareOrHelp (the Share button)', () => {
  it('shares the picture under the creature\'s name before it returns, so still inside the tap', () => {
    const share = vi.fn<NonNullable<Sharer['share']>>(() => new Promise(() => {}));
    void shareOrHelp({ canShare: () => true, share }, DATA_URL, 'Bub', () => {});
    expect(share).toHaveBeenCalledTimes(1);
    expect(share.mock.calls[0][0].files.map((f) => f.name)).toEqual(['bub.png']);
  });

  it.each([
    ['shared', { canShare: () => true, share: () => Promise.resolve() }, DATA_URL, 0],
    ['closed without sharing', { canShare: () => true, share: failing('AbortError') }, DATA_URL, 0],
    ['this browser can\'t share', {}, DATA_URL, 1],
    ['the picture could not be made', { canShare: () => true, share: () => Promise.resolve() }, 'data:,', 1],
  ])('explains how to take a screenshot only when it has to: %s', async (_when, sharer, png, times) => {
    const showHelp = vi.fn();
    await shareOrHelp(sharer, png, 'Bub', showHelp);
    expect(showHelp).toHaveBeenCalledTimes(times);
  });
});
