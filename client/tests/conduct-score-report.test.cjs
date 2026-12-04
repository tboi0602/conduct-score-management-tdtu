const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");
const ts = require("typescript");

const source = readFileSync(path.join(__dirname, "../src/lib/conduct-score-report.ts"), "utf8");
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
});
const moduleExports = {};
new Function("exports", outputText)(moduleExports);
const { currentConductScoreEntries } = moduleExports;
const entry = (id, points, eventId, createdAt = "2026-12-01T00:00:00Z") => ({
  id,
  points,
  result: "RECORDED",
  createdAt,
  source: eventId ? "EVENT" : "MANUAL_ADJUSTMENT",
  event: eventId ? { id: eventId, name: eventId } : null,
});

test("student report hides attendance awards fully cancelled by reversals", () => {
  const rows = [
    entry("award", 5, "event-a"),
    { ...entry("reversal", -5, "event-a"), source: "REVERSAL" },
  ];
  assert.deepEqual(currentConductScoreEntries(rows), []);
});

test("student report combines remaining event points and localizes the result through ATTENDED", () => {
  const rows = [entry("award", 10, "event-a"), entry("deduction", -3, "event-a")];
  const result = currentConductScoreEntries(rows);
  assert.equal(result.length, 1);
  assert.equal(result[0].points, 7);
  assert.equal(result[0].result, "ATTENDED");
});

test("different events and manual adjustments remain separate", () => {
  const manual = entry("manual", -2, null);
  const rows = [entry("a", 5, "event-a"), entry("b", 4, "event-b"), manual];
  const result = currentConductScoreEntries(rows);
  assert.equal(result.length, 3);
  assert.deepEqual(
    result.find((row) => row.id === "manual"),
    manual,
  );
});

test("sorting uses newest entries first without mutating the original audit ledger", () => {
  const rows = [
    entry("old", 5, "event-a"),
    entry("new", 4, "event-b", "2026-12-02T00:00:00Z"),
    entry("change", -1, "event-a"),
  ];
  const before = structuredClone(rows);
  const result = currentConductScoreEntries(rows);
  assert.equal(result[0].id, "new");
  assert.deepEqual(rows, before);
});

test("an empty ledger produces an empty report", () => {
  assert.deepEqual(currentConductScoreEntries([]), []);
});
