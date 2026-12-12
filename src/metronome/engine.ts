// クリック音を鳴らすもの。low は毎拍、high は小節の最後の拍で low に重ねて鳴らす
export interface Click {
  low(): void;
  high(): void;
}

// 指定された BPM と拍子でクリック音を鳴らし、拍ごとに onBeat を呼ぶ
export class MetronomeEngine {
  private intervalId: ReturnType<typeof setInterval> | undefined;
  private beatsPerMeasure = 4;

  constructor(
    private readonly click: Click,
    private readonly onBeat: () => void,
  ) {}

  // 最初の拍は 1拍分の間隔のあとに鳴る。鳴っている途中で呼ぶと、拍を最初から数え直す
  start(bpm: number) {
    clearInterval(this.intervalId);
    let count = 0;
    this.intervalId = setInterval(() => {
      this.onBeat();
      this.click.low();
      if (++count === this.beatsPerMeasure) {
        this.click.high();
        count = 0;
      }
    }, (60 / bpm) * 1000);
  }

  stop() {
    clearInterval(this.intervalId);
  }

  // 次の拍から使う。数えている拍はリセットしない
  setBeatsPerMeasure(beats: number) {
    this.beatsPerMeasure = beats;
  }
}
