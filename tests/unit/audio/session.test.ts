import { describe, expect, test, vi } from "vitest";
import { AudioSessionController } from "@/audio/session";

// Node には navigator.audioSession がないので、type を持つだけの偽物に置き換える
function stubAudioSession() {
  const audioSession = { type: "auto" };
  vi.stubGlobal("navigator", { audioSession });
  return audioSession;
}

describe("audioSession の type", () => {
  test("最初は何も変えない", () => {
    const audioSession = stubAudioSession();
    const controller = new AudioSessionController();
    expect(controller.supported).toBe(true);
    expect(audioSession.type).toBe("auto");
  });

  test.each([
    { playInSilentMode: false, recording: false, type: "auto" },
    { playInSilentMode: false, recording: true, type: "auto" },
    { playInSilentMode: true, recording: false, type: "playback" },
    // playback のままでは、Safari が getUserMedia を拒否する
    { playInSilentMode: true, recording: true, type: "play-and-record" },
  ])("消音モードでも鳴らすのが $playInSilentMode、マイクを使っているのが $recording のときは $type にする", ({ playInSilentMode, recording, type }) => {
    const audioSession = stubAudioSession();
    const controller = new AudioSessionController();
    controller.setPlayInSilentMode(playInSilentMode);
    controller.setRecording(recording);
    expect(audioSession.type).toBe(type);

    // 逆の順に変えても同じになる
    const other = stubAudioSession();
    const reversed = new AudioSessionController();
    reversed.setRecording(recording);
    reversed.setPlayInSilentMode(playInSilentMode);
    expect(other.type).toBe(type);
  });

  test("消音モードでも鳴らす設定にしただけなら playback、マイクを使っただけなら auto にする", () => {
    const audioSession = stubAudioSession();
    new AudioSessionController().setPlayInSilentMode(true);
    expect(audioSession.type).toBe("playback");

    const other = stubAudioSession();
    new AudioSessionController().setRecording(true);
    expect(other.type).toBe("auto");
  });

  test("マイクを止めたら、消音モードの設定の値に戻す", () => {
    const audioSession = stubAudioSession();
    const controller = new AudioSessionController();
    controller.setPlayInSilentMode(true);
    controller.setRecording(true);
    controller.setRecording(false);
    expect(audioSession.type).toBe("playback");

    controller.setPlayInSilentMode(false);
    expect(audioSession.type).toBe("auto");
  });

  test("Audio Session API がないブラウザでは何もしない", () => {
    vi.stubGlobal("navigator", {});
    const controller = new AudioSessionController();
    expect(controller.supported).toBe(false);
    expect(() => {
      controller.setPlayInSilentMode(true);
      controller.setRecording(true);
    }).not.toThrow();
  });
});
