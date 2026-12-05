import { test } from "../fixtures";
import { fakeMicrophone } from "./support/microphone";
import { expectTunerToRead } from "./support/tuner";
import { tone } from "./support/wav";

// A2（110Hz）に、基音より強い2倍音（A3）と3倍音（E4）を重ねる
test.use(fakeMicrophone(tone("a2-strong-harmonics", 110, [0.15, 0.3, 0.45])));

test("倍音が基音より強い音でも、正しい音名を表示する", async ({ page }) => {
  test.fail("倍音が基音より強いと、倍音の音名を表示する");
  await page.goto("./");
  await expectTunerToRead(page, "A", "2");
});
