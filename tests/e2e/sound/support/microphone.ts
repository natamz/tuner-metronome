// WAV ファイルをマイク入力として流す設定。テストファイルの先頭で test.use() に渡す。
// 起動オプションはワーカー（ブラウザ）単位なので、describe の中では指定できない。WAV ごとにテストファイルを分ける。
// WAV は既定でループする。
export function fakeMicrophone(wavPath: string) {
  return {
    launchOptions: {
      args: ["--use-fake-device-for-media-stream", `--use-file-for-fake-audio-capture=${wavPath}`],
    },
    permissions: ["microphone"],
  };
}
