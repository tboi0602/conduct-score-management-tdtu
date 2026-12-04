#!/usr/bin/env node
/**
 * Phát hiện chữ hiển thị cho người dùng bị viết cứng (hardcode) trong file giao diện
 * thay vì lấy từ lớp i18n.
 *
 * Các trường hợp được kiểm tra (dùng TypeScript AST nên không bắt nhầm comment hay class):
 *   1. Text node trong JSX có chứa chữ cái.
 *   2. Chuỗi trong các thuộc tính JSX hiển thị chữ (placeholder, title, aria-label, ...).
 *   3. Chuỗi có dấu tiếng Việt ở bất kỳ đâu trong code giao diện.
 *   4. Chữ truyền thẳng vào alert/confirm/prompt/showToast.
 *
 * Loại trừ: file i18n/messages, seed, test, thư mục sinh tự động.
 * Bỏ qua một dòng bằng `// i18n-ignore` ở cùng dòng hoặc dòng ngay phía trên.
 *
 * Cách dùng (chạy trong client/):
 *   node scripts/check-hardcoded-text.mjs             # quét src/
 *   node scripts/check-hardcoded-text.mjs <đường dẫn> # quét file hoặc thư mục cụ thể
 *   node scripts/check-hardcoded-text.mjs --warn      # chỉ báo cáo, luôn thoát với mã 0
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const ts = require("typescript");

const clientRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const warnOnly = args.includes("--warn");
const targets = args.filter((arg) => !arg.startsWith("--"));
const roots = (targets.length ? targets : ["src"]).map((target) =>
  path.resolve(clientRoot, target),
);

const SOURCE_EXTENSIONS = new Set([".ts", ".tsx"]);
const IGNORED_DIRECTORIES = new Set(["node_modules", ".next", "dist", "coverage", "__tests__"]);
const EXCLUDED_PATH_PATTERNS = [
  /(^|\/)i18n(\/|$)/i,
  /(^|\/)locales?(\/|$)/i,
  /(^|\/)seeds?(\/|$)/i,
  /[-.]messages\.tsx?$/i,
  /(^|\/)messages\.tsx?$/i,
  /\.seed\.tsx?$/i,
  /(^|\/)seed[-.][^/]*\.tsx?$/i,
  /\.(test|spec|stories)\.tsx?$/i,
  /\.d\.ts$/i,
];
const TEXT_ATTRIBUTES = new Set([
  "placeholder",
  "title",
  "alt",
  "label",
  "aria-label",
  "aria-description",
  "description",
  "subject",
  "helperText",
  "emptyTitle",
  "emptyDescription",
  "tooltip",
  "caption",
  "heading",
  "subtitle",
]);
const DIALOG_CALLS = new Set(["alert", "confirm", "prompt", "showToast"]);
const VIETNAMESE = /[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]/i;
const LETTER_WORD = /\p{L}{2,}/u;

function toPosix(file) {
  return file.split(path.sep).join("/");
}

function isExcluded(file) {
  const relative = toPosix(path.relative(clientRoot, file));
  return EXCLUDED_PATH_PATTERNS.some((pattern) => pattern.test(relative));
}

function collectFiles(target) {
  if (!fs.existsSync(target)) return [];
  const stat = fs.statSync(target);
  if (stat.isFile()) {
    return SOURCE_EXTENSIONS.has(path.extname(target)) ? [target] : [];
  }
  return fs.readdirSync(target, { withFileTypes: true }).flatMap((entry) => {
    if (entry.isDirectory() && IGNORED_DIRECTORIES.has(entry.name)) return [];
    return collectFiles(path.join(target, entry.name));
  });
}

function looksLikeText(value) {
  const text = value.replace(/&#?\w+;/g, "").trim();
  if (!text || !LETTER_WORD.test(text)) return false;
  // Định danh, đường dẫn, URL, danh sách class và hằng số không phải chữ hiển thị.
  if (/^[\w./:#?&=%@+-]+$/.test(text) && !text.includes(" ") && !VIETNAMESE.test(text)) {
    return false;
  }
  if (/^[A-Z0-9_]+$/.test(text)) return false;
  return true;
}

function analyze(file) {
  const source = fs.readFileSync(file, "utf8");
  const kind = file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const sourceFile = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, kind);
  const lines = source.split(/\r?\n/);
  const findings = [];

  const suppressed = (line) =>
    /i18n-ignore/.test(lines[line] ?? "") || /i18n-ignore/.test(lines[line - 1] ?? "");

  const report = (node, reason, text) => {
    const { line } = sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile));
    if (suppressed(line)) return;
    findings.push({ line: line + 1, reason, text: text.trim().replace(/\s+/g, " ").slice(0, 80) });
  };

  const isStringLike = (node) =>
    ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node);

  const seen = new Set();
  const visit = (node) => {
    if (ts.isJsxText(node)) {
      if (looksLikeText(node.text)) report(node, "jsx-text", node.text);
    } else if (ts.isJsxAttribute(node) && node.initializer) {
      const name = node.name.getText(sourceFile);
      const initializer = node.initializer;
      const expression = ts.isJsxExpression(initializer) ? initializer.expression : initializer;
      if (expression && isStringLike(expression) && TEXT_ATTRIBUTES.has(name)) {
        if (looksLikeText(expression.text)) {
          report(expression, `attribute ${name}`, expression.text);
          seen.add(expression);
        }
      }
    } else if (ts.isCallExpression(node)) {
      const callee = ts.isPropertyAccessExpression(node.expression)
        ? node.expression.name.text
        : ts.isIdentifier(node.expression)
          ? node.expression.text
          : "";
      const first = node.arguments[0];
      if (DIALOG_CALLS.has(callee) && first && isStringLike(first) && looksLikeText(first.text)) {
        report(first, `${callee}()`, first.text);
        seen.add(first);
      }
    } else if (isStringLike(node) && !seen.has(node)) {
      if (VIETNAMESE.test(node.text) && !ts.isImportDeclaration(node.parent)) {
        report(node, "vietnamese-literal", node.text);
      }
    } else if (ts.isTemplateExpression(node)) {
      const parts = [node.head.text, ...node.templateSpans.map((span) => span.literal.text)];
      const joined = parts.join(" ");
      if (VIETNAMESE.test(joined)) report(node, "vietnamese-template", joined);
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  return findings;
}

const files = [...new Set(roots.flatMap(collectFiles))].filter((file) => !isExcluded(file)).sort();
let total = 0;
const perFile = [];

for (const file of files) {
  const findings = analyze(file);
  if (!findings.length) continue;
  total += findings.length;
  perFile.push({ file: toPosix(path.relative(clientRoot, file)), findings });
}

for (const { file, findings } of perFile) {
  console.log(`\n${file}`);
  for (const finding of findings) {
    console.log(`  ${finding.line}  [${finding.reason}]  ${finding.text}`);
  }
}

console.log(
  `\nĐã quét ${files.length} file. Phát hiện ${total} chỗ hardcode chữ trong ${perFile.length} file.`,
);
if (total > 0) {
  console.log(
    "Hãy chuyển chữ vào lớp i18n, hoặc thêm `// i18n-ignore` cho trường hợp ngoại lệ có lý do.",
  );
  process.exit(warnOnly ? 0 : 1);
}
