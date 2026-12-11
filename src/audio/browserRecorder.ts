type RecordedStatus = { isRecording: boolean; durationMillis: number; mediaServicesDidReset: boolean };
type RecorderEvent = { isFinished: boolean; hasError: boolean; mediaServicesDidReset?: boolean };
export type ShadowRecorder = {
  readonly uri: string | null; readonly currentTime: number; readonly isRecording: boolean;
  prepareToRecordAsync(): Promise<void>; record(options?: { forDuration?: number }): void; stop(): Promise<void>; release(): void;
  getStatus(): RecordedStatus;
  addListener(name: "recordingStatusUpdate", callback: (event: RecorderEvent) => void): { remove(): void };
};

export function createBrowserRecorder(): ShadowRecorder {
  let stream: MediaStream | undefined;
  let media: MediaRecorder | undefined;
  let released = false;
  let uri: string | null = null;
  let started: number | undefined;
  let durationMillis = 0;
  let stopping: Promise<void> | undefined;
  const events = new Set<(value: RecorderEvent) => void>();
  const frames: Blob[] = [];
  const stopTracks = () => { stream?.getTracks().forEach(track => track.stop()); stream = undefined; };
  const elapsed = () => started === undefined ? durationMillis : performance.now() - started;
  const emitError = () => { for (const callback of events) callback({ isFinished: false, hasError: true }); };
  return {
    get uri() { return uri; },
    get currentTime() { return elapsed() / 1000; },
    get isRecording() { return media?.state === "recording"; },
    async prepareToRecordAsync() {
      const acquired = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (released) { acquired.getTracks().forEach(track => track.stop()); return; }
      stream = acquired;
      media = new MediaRecorder(acquired);
      media.addEventListener("start", () => { if (!released) started = performance.now(); });
      media.addEventListener("dataavailable", event => { if (!released && event.data.size) frames.push(event.data); });
      media.addEventListener("error", emitError);
      acquired.getAudioTracks().forEach(track => track.addEventListener("ended", emitError, { once: true }));
    },
    record() {
      if (!released && media?.state === "inactive") media.start();
    },
    async stop() {
      if (!media || media.state === "inactive") { stopTracks(); return; }
      const recorder = media;
      if (stopping) return stopping;
      durationMillis = elapsed();
      started = undefined;
      stopping = new Promise<void>((resolve, reject) => {
        recorder.addEventListener("stop", () => {
          stopTracks();
          if (!released && frames.length) uri = URL.createObjectURL(new Blob(frames, { type: recorder.mimeType }));
          resolve();
        }, { once: true });
        recorder.addEventListener("error", () => { stopTracks(); reject(new Error("Recording interrupted.")); }, { once: true });
        try { recorder.stop(); } catch (error) { stopTracks(); reject(error); }
      });
      return stopping;
    },
    release() {
      released = true;
      events.clear();
      if (media && media.state !== "inactive") {
        try { media.stop(); } catch {}
      }
      stopTracks();
      frames.length = 0;
    },
    getStatus() { return { isRecording: media?.state === "recording", durationMillis: elapsed(), mediaServicesDidReset: false }; },
    addListener(_, callback) { events.add(callback); return { remove: () => { events.delete(callback); } }; },
  };
}
