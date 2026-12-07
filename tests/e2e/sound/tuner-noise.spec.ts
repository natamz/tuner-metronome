import { app, expect, readNote, test } from "../fixtures";
import { fakeMicrophone } from "./support/microphone";
import { noise } from "./support/wav";

// 実効値 0.003（約 -50dBFS）の白色ノイズ。完全な無音では、今のコードでも何も表示しないので確かめにならない
test.use(fakeMicrophone(noise("noise-0.003", 0.003)));

test("小さなノイズを流したときは、音名を表示しない", async ({ page }) => {
  test.fail("小さなノイズでも音名を表示する");
  await page.goto("./");
  const ui = app(page);
  await ui.micOff.click();
  await expect(ui.micOn).toBeVisible();

  // 3秒間、0.1秒ごとに表示を見る
  const shown: string[] = [];
  for (let i = 0; i < 30; i++) {
    const note = await readNote(page);
    if (note.name !== null) shown.push(`${note.name}${note.octave}`);
    await page.waitForTimeout(100);
  }
  expect(shown).toEqual([]);
});
