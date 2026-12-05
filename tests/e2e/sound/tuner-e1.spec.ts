import { test } from "../fixtures";
import { fakeMicrophone } from "./support/microphone";
import { expectTunerToRead } from "./support/tuner";
import { tone } from "./support/wav";

test.use(fakeMicrophone(tone("sine-e1", 41.2)));

test("低い音（E1 = 41.2Hz）を ±3セント以内で測れる", async ({ page }) => {
  test.fail("低い音（E1）を ±3セント以内で測れない");
  await page.goto("./");
  await expectTunerToRead(page, "E", "1", 3);
});
