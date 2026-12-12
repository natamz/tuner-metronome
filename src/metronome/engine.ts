// クリック音を鳴らすもの。low は毎拍、high は小節の最後の拍で low に重ねて鳴らす。
// time は鳴らす時刻（Clock の時計、秒）。戻り値を呼ぶと、まだ鳴っていない音を取り消す
export interface Click {
  low(time: number): () => void;
  high(time: number): () => void;
}

// 拍の時刻の基準にする時計（秒）。AudioContext を渡す
export interface Clock {
  readonly currentTime: number;
}

// タイマーは遅れることがあるので、TICK_MS ごとに、LOOKAHEAD 秒先までの拍を予約しておく
const TICK_MS = 25;
const LOOKAHEAD = 0.1;

// 指定された BPM と拍子でクリック音を鳴らし、拍ごとに onBeat を呼ぶ
export class MetronomeEngine {
  private intervalId: ReturnType<typeof setInterval> | undefined;
  private beatsPerMeasure = 4;
  private count = 0;
  // 次に予約する拍の時刻
  private nextTime = 0;
  // 予約して、まだ鳴っていない拍の取り消し
  private scheduled: (() => void)[] = [];

  constructor(
    private readonly click: Click,
    private readonly clock: Clock,
    private readonly onBeat: () => void,
  ) {}

  // 最初の拍は 1拍分の間隔のあとに鳴る。鳴っている途中で呼ぶと、拍を最初から数え直す
  start(bpm: number) {
    this.stop();
    const interval = 60 / bpm;
    this.count = 0;
    this.nextTime = this.clock.currentTime + interval;
    this.intervalId = setInterval(() => this.scheduleBeats(interval), TICK_MS);
  }

  stop() {
    clearInterval(this.intervalId);
    this.scheduled.forEach(cancel => cancel());
    this.scheduled = [];
  }

  // 次の拍から使う。数えている拍はリセットしない
  setBeatsPerMeasure(beats: number) {
    this.beatsPerMeasure = beats;
  }

  private scheduleBeats(interval: number) {
    const now = this.clock.currentTime;
    while (this.nextTime < now + LOOKAHEAD) {
      const isLast = ++this.count === this.beatsPerMeasure;
      if (isLast) {
        this.count = 0;
      }
      // タイマーが大きく遅れて過ぎてしまった拍は、まとめて鳴らないように飛ばす
      if (this.nextTime >= now) {
        this.scheduleBeat(this.nextTime, this.nextTime - now, isLast);
      }
      this.nextTime += interval;
    }
  }

  private scheduleBeat(time: number, delay: number, isLast: boolean) {
    const timeoutId = setTimeout(() => {
      this.scheduled.shift();
      this.onBeat();
    }, delay * 1000);
    const cancels = [this.click.low(time)];
    if (isLast) {
      cancels.push(this.click.high(time));
    }
    this.scheduled.push(() => {
      clearTimeout(timeoutId);
      cancels.forEach(cancel => cancel());
    });
  }
}
