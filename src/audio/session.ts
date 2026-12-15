// iOS の Safari で、消音スイッチがオンでも鳴らすための切り替え（Audio Session API）。
// type が "auto" のとき、Safari は Web Audio の音を、消音スイッチに従い、ほかのアプリの音と混ぜて鳴らす。
// "playback" にすると、消音スイッチがオンでも鳴る。そのかわり、ほかのアプリの音は止まる。
// "playback" のままでは getUserMedia でマイクを取れないので、マイクを使う間は "play-and-record" にする。
export class AudioSessionController {
  private playInSilentMode = false;
  private recording = false;

  get supported(): boolean {
    return navigator.audioSession !== undefined;
  }

  setPlayInSilentMode(on: boolean) {
    this.playInSilentMode = on;
    this.apply();
  }

  // マイクを使い始める前に true にし、マイクを止めたあとに false にする
  setRecording(recording: boolean) {
    this.recording = recording;
    this.apply();
  }

  private apply() {
    const audioSession = navigator.audioSession;
    if (!audioSession) return;
    // オフのときは、これまでどおり Safari に任せる
    audioSession.type = !this.playInSilentMode ? "auto" : this.recording ? "play-and-record" : "playback";
  }
}

// メトロノームとチューナーで共有する
export const audioSession = new AudioSessionController();
