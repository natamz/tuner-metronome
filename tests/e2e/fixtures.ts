import { expect, test, type Page } from "@playwright/test";

export { expect, test };

// 画面の要素。ボタンにはアクセシブルな名前がないので、アイコンのクラスや id で探す。
// 画面の作りが変わったら、ここだけを直す。
export function app(page: Page) {
  const iconButton = (icon: string) => page.locator(`button:has(.${icon})`);
  const beatButton = (beat: number) => page.getByRole("button", { name: `${beat}/4`, exact: true });
  return {
    // 「BPM」の表記の左にある数字
    bpm: page.getByText("BPM", { exact: true }).locator("xpath=preceding-sibling::*[1]"),
    play: iconButton("mdi-play"),
    pause: iconButton("mdi-pause"),
    bpmUp: iconButton("mdi-plus"),
    bpmDown: iconButton("mdi-minus"),
    bpmSlider: page.getByRole("slider"),
    settings: {
      open: iconButton("mdi-cog-outline"),
      title: page.getByText("設定", { exact: true }),
      beat: beatButton,
      playInSilentMode: page.getByRole("checkbox", { name: "消音モードでも鳴らす", exact: true }),
      save: page.getByRole("button", { name: "保存", exact: true }),
    },
    micOn: iconButton("mdi-microphone"),
    micOff: iconButton("mdi-microphone-off"),
    a4: page.locator("#a4"),
    a4Up: iconButton("mdi-triangle-small-up"),
    a4Down: iconButton("mdi-triangle-small-down"),
    noteName: page.locator("#note-name"),
    noteOctave: page.locator("#note-octave"),
  };
}

// チューナーの表示を読む。音名を表示していないときは name と octave が null。
// セントは数字では表示されないので、メーターの針の角度（1度 = 1セント）から読む。±50 を超えると針は 0 に戻る。
export async function readNote(page: Page) {
  return page.evaluate(() => {
    const text = (selector: string) => document.querySelector(selector)?.textContent?.trim() || null;
    const pointer = document.querySelector<HTMLElement>("#meter-pointer");
    const angle = /rotate\((-?[\d.]+)deg\)/.exec(pointer?.style.transform ?? "")?.[1];
    return { name: text("#note-name"), octave: text("#note-octave"), cent: angle === undefined ? null : Number(angle) };
  });
}

// 拍子の設定で、選ばれているボタンは primary の色になる
export const SELECTED = /\bbg-primary\b/;

// ページを開く前に localStorage に値を入れておく。リロードのたびに入れ直すので、
// リロード後に値が残ることを確かめるテストでは使わない。
// 値はアプリが保存する形のまま渡す（A4 のキーは baseFreq）。
export async function presetStorage(page: Page, items: Record<string, string>) {
  await page.addInitScript((items) => {
    for (const [key, value] of Object.entries(items)) localStorage.setItem(key, value);
  }, items);
}
