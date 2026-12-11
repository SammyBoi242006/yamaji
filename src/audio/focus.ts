export type Release = (() => void) & { ready: Promise<void>; current: () => boolean };

export function createAudioFocus() {
  let owner: { stop: () => void | Promise<void> } | undefined;
  let transition = Promise.resolve();
  return {
    claim(stop: () => void | Promise<void>): Release {
      const previous = owner;
      const next = { stop };
      owner = next;
      // Cancel synchronously and wait for native cleanup before moving the audio session.
      let cleanup: void | Promise<void>;
      try { cleanup = previous?.stop(); } catch { cleanup = undefined; }
      transition = Promise.allSettled([transition, cleanup]).then(() => {});
      const release = () => { if (owner === next) owner = undefined; };
      return Object.assign(release, { ready: transition, current: () => owner === next });
    },
  };
}
