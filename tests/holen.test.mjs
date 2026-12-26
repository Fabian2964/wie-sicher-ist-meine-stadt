import test from "node:test";
import assert from "node:assert/strict";
import { hole } from "../werkzeug/holen.mjs";

test("versucht es erneut, wenn die Übertragung mittendrin abbricht", async () => {
  const echt = globalThis.fetch;
  let aufrufe = 0;
  globalThis.fetch = async () => ({ ok: true, text: async () => { if (++aufrufe < 3) throw new Error("abgebrochen"); return "ganz"; } });
  try {
    assert.equal(await hole("https://beispiel.test", { pause: 1, lesen: "text" }), "ganz");
    assert.equal(aufrufe, 3);
  } finally { globalThis.fetch = echt; }
});
