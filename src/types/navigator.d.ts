// navigator.mediaDevices.getUserMedia より前の、コールバックで結果を受け取る API
type LegacyGetUserMedia = (
  constraints: MediaStreamConstraints | undefined,
  onSuccess: (stream: MediaStream) => void,
  onError: (error: unknown) => void,
) => void;

// Audio Session API。Safari（16.4 以降）にだけあり、TypeScript の lib.dom には型がない。
// Safari で使えるのは type だけ（state と statechange はない）
type AudioSessionType = "auto" | "playback" | "transient" | "transient-solo" | "ambient" | "play-and-record";

interface AudioSession extends EventTarget {
  type: AudioSessionType;
}

interface Navigator {
  readonly audioSession?: AudioSession;
  mozGetUserMedia: LegacyGetUserMedia;
  webkitGetUserMedia: LegacyGetUserMedia;
  msGetUserMedia: LegacyGetUserMedia;
}
