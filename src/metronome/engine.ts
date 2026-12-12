// クリック音を鳴らすもの。high は小節の最初の拍（強拍）、low はそれ以外の拍で鳴らす。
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
// 再生を始めてから最初の拍までの秒数。0 にすると予約が間に合わず、最初の間隔だけ短くなることがある
const FIRST_BEAT_DELAY = 0.05;

interface Beat {
  time: number;
  cancel: () => void;
}

// 指定された BPM と拍子でクリック音を鳴らし、拍ごとに onBeat を呼ぶ
export class MetronomeEngine {
  private intervalId: ReturnType<typeof setInterval> | undefined;
  private beatsPerMeasure = 4;
  // 今の小節で数え終わった拍
  private count = 0;
  // 拍の間隔（秒）
  private interval = 1;
  // 次に予約する拍の時刻
  private nextTime = 0;
  // 予約して、まだ鳴っていない拍
  private scheduled: Beat[] = [];

  constructor(
    private readonly click: Click,
    private readonly clock: Clock,
    private readonly onBeat: () => void,
  ) {}

  // すぐに最初の拍を鳴らす。鳴っている途中で呼ぶと、拍を最初から数え直す
  start(bpm: number) {
    this.stop();
    this.setBpm(bpm);
    this.count = 0;
    this.nextTime = this.clock.currentTime + FIRST_BEAT_DELAY;
    this.scheduleBeats();
    this.intervalId = setInterval(() => this.scheduleBeats(), TICK_MS);
  }

  stop() {
    clearInterval(this.intervalId);
    this.scheduled.forEach(beat => beat.cancel());
    this.scheduled = [];
  }

  // 次の拍から使う。次の拍の時刻と、数えている拍は変えない
  setBpm(bpm: number) {
    this.interval = 60 / bpm;
    // 次の拍を予約してあれば、その次の拍の時刻を新しい間隔で決め直す
    const next = this.scheduled.at(-1);
    if (next) {
      this.nextTime = next.time + this.interval;
    }
  }

  // 次の拍から使う。数えている拍はリセットしない
  setBeatsPerMeasure(beats: number) {
    this.beatsPerMeasure = beats;
  }

  private scheduleBeats() {
    const now = this.clock.currentTime;
    while (this.nextTime < now + LOOKAHEAD) {
      // 拍子を減らしたときは、数え終わった拍が新しい拍子を超えていることがある
      if (this.count >= this.beatsPerMeasure) {
        this.count = 0;
      }
      const isFirst = this.count++ === 0;
      // タイマーが大きく遅れて過ぎてしまった拍は、まとめて鳴らないように飛ばす
      if (this.nextTime >= now) {
        this.scheduleBeat(this.nextTime, this.nextTime - now, isFirst);
      }
      this.nextTime += this.interval;
    }
  }

  private scheduleBeat(time: number, delay: number, isFirst: boolean) {
    const timeoutId = setTimeout(() => {
      this.scheduled.shift();
      this.onBeat();
    }, delay * 1000);
    const cancelClick = isFirst ? this.click.high(time) : this.click.low(time);
    this.scheduled.push({
      time,
      cancel: () => {
        clearTimeout(timeoutId);
        cancelClick();
      },
    });
  }
}
