const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");
const ts = require("typescript");

// Run the pure TypeScript utility with the project's existing TypeScript dependency.
const source = readFileSync(path.join(__dirname, "../src/lib/semester-selection.ts"), "utf8");
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
});
const moduleExports = {};
new Function("exports", outputText)(moduleExports);
const { selectDefaultSemester } = moduleExports;

const semester = (id, startDate, endDate) => ({ id, startDate, endDate });
const now = new Date("2026-12-02T10:00:00.000Z");
const future = semester("future-2099", "2099-01-01", "2099-06-30");
const previous = semester("previous", "2026-01-01", "2026-08-31");
const current = semester("current", "2026-09-01T00:00:00.000Z", "2026-12-31T00:00:00.000Z");

test("selects the current semester rather than the first or greatest year", () => {
  const values = [future, previous, current];
  assert.equal(selectDefaultSemester(values, now).id, "current");
  assert.deepEqual(values, [future, previous, current]);
});

test("includes the start date in Vietnam even when the UTC date is still the previous day", () => {
  const startsToday = semester("starts-today", "2026-12-02", "2026-12-03");
  assert.equal(
    selectDefaultSemester([future, startsToday], new Date("2026-12-01T17:00:00Z")).id,
    "starts-today",
  );
});

test("includes the entire end date, rather than only its midnight timestamp", () => {
  const endsToday = semester("ends-today", "2026-09-01", "2026-12-02T00:00:00.000Z");
  assert.equal(
    selectDefaultSemester([future, endsToday], new Date("2026-12-02T16:59:59.999Z")).id,
    "ends-today",
  );
});

test("falls back to the most recently ended semester, independent of year and API order", () => {
  const recent = semester("recent", "2024-01-01", "2026-12-01");
  const older = semester("older", "2026-01-01", "2026-10-01");
  assert.equal(selectDefaultSemester([future, older, previous, recent], now).id, "recent");
});

test("prefers an active semester over a recently ended one", () => {
  const recent = semester("recent", "2026-11-01", "2026-12-01");
  assert.equal(selectDefaultSemester([recent, future, current], now).id, "current");
});

test("uses the latest start date when semester ranges overlap", () => {
  const latest = semester("latest", "2026-12-01", "2026-12-31");
  assert.equal(selectDefaultSemester([current, latest, future], now).id, "latest");
});

test("does not select a future semester when there is no active or previous semester", () => {
  assert.equal(selectDefaultSemester([future], now), undefined);
  assert.equal(selectDefaultSemester([], now), undefined);
});
