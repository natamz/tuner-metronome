const NoteStrings = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

// 周波数をNoteに変換
export function freqToNote(freq: number, a4: number): Note {
  const midi = freqToMidi(freq, a4);
  const noteNum = Math.round(midi / 100); // 音番号
  const cent = Math.round((midi / 100 - noteNum) * 100); // セント
  const octave = Math.floor(noteNum / 12) - 1; // オクターブ
  const noteName = NoteStrings[noteNum % 12];

  return { octave: octave, cent: cent, name: noteName };
}

// 周波数をMIDIノート番号に変換
function freqToMidi(freq: number, a4: number): number {
  return Math.log2(freq / a4) * 1200 + 6900;
}
