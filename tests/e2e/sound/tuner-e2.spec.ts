import { test } from "../fixtures";
import { fakeMicrophone } from "./support/microphone";
import { expectTunerToRead } from "./support/tuner";
import { tone } from "./support/wav";

test.use(fakeMicrophone(tone("sine-e2", 82.41)));

test("低い音（E2 = 82.41Hz）を ±3セント以内で測れる", async ({ page }) => {
  test.fail("低い音（E2）を ±3セント以内で測れない");
  await page.goto("./");
  await expectTunerToRead(page, "E", "2", 3);
});
