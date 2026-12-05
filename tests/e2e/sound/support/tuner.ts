import { expect, type Page } from "@playwright/test";
import { app, readNote } from "../../fixtures";

// チューナーをオンにして、音名・オクターブとセントのずれが期待どおりになるのを待つ
export async function expectTunerToRead(page: Page, name: string, octave: string, maxCents = 50) {
  const ui = app(page);
  await ui.micOff.click();
  await expect(ui.micOn).toBeVisible();
  await expect(async () => {
    const note = await readNote(page);
    expect({ name: note.name, octave: note.octave }).toEqual({ name, octave });
    expect(note.cent).toBeGreaterThanOrEqual(-maxCents);
    expect(note.cent).toBeLessThanOrEqual(maxCents);
  }).toPass({ timeout: 10_000 });
}
