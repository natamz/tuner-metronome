// navigator.mediaDevices.getUserMedia より前の、コールバックで結果を受け取る API
type LegacyGetUserMedia = (
  constraints: MediaStreamConstraints | undefined,
  onSuccess: (stream: MediaStream) => void,
  onError: (error: unknown) => void,
) => void;

interface Navigator {
  mozGetUserMedia: LegacyGetUserMedia;
  webkitGetUserMedia: LegacyGetUserMedia;
  msGetUserMedia: LegacyGetUserMedia;
}
