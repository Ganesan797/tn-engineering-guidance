import { existsSync, readFileSync } from "node:fs";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

export const LIVING_DOCS = Object.freeze([
  "README.md",
  "PROJECT_STATUS.md",
  "docs/README.md",
  "docs/operations/technical_handbook.md",
  "docs/operations/annual_update_runbook.md",
]);

const CREDENTIAL_PATTERNS = [
  ["Google API key", /AIza[0-9A-Za-z_-]{30,}/g],
  ["OpenAI key", /sk-[0-9A-Za-z_-]{20,}/g],
  ["GitHub token", /gh[pousr]_[0-9A-Za-z]{20,}/g],
  ["AWS access key", /AKIA[0-9A-Z]{16}/g],
  ["Bearer token", /Bearer\s+[0-9A-Za-z._~-]{20,}/gi],
  ["assigned secret", /(?:GEMINI_API_KEY|AZURE_SPEECH_KEY|UPSTASH_REDIS_REST_TOKEN|MENTOR_OWNER_QA_SECRET)\s*[:=]\s*["']?[0-9A-Za-z_./+~-]{20,}/g],
];

const markdownLink = /!?\[[^\]]*\]\((?:<([^>]+)>|([^\s)]+))(?:\s+["'][^"']*["'])?\)/g;

function lineAt(text, offset) {
  return text.slice(0, offset).split("\n").length;
}

export function checkDocs({ root, files = LIVING_DOCS } = {}) {
  if (!root) throw new TypeError("root is required");
  const repoRoot = resolve(root);
  const findings = [];
  let localLinks = 0;

  for (const file of files) {
    const absoluteFile = resolve(repoRoot, file);
    const fileRelative = relative(repoRoot, absoluteFile);
    if (fileRelative.startsWith(`..${sep}`) || fileRelative === ".." || isAbsolute(fileRelative)) {
      findings.push({ file, line: 0, rule: "document outside repository" });
      continue;
    }
    if (!existsSync(absoluteFile)) {
      findings.push({ file, line: 0, rule: "missing living document" });
      continue;
    }
    const content = readFileSync(absoluteFile, "utf8");
    for (const [rule, pattern] of CREDENTIAL_PATTERNS) {
      pattern.lastIndex = 0;
      for (const match of content.matchAll(pattern)) {
        findings.push({ file, line: lineAt(content, match.index), rule: `possible ${rule}` });
      }
    }
    markdownLink.lastIndex = 0;
    for (const match of content.matchAll(markdownLink)) {
      const href = match[1] ?? match[2];
      if (/^(?:https?:|mailto:|#)/i.test(href)) continue;
      const pathname = href.split(/[?#]/, 1)[0];
      if (!pathname) continue;
      localLinks++;
      let decoded;
      try {
        decoded = decodeURIComponent(pathname);
      } catch {
        findings.push({ file, line: lineAt(content, match.index), rule: "invalid link encoding" });
        continue;
      }
      const target = resolve(dirname(absoluteFile), decoded);
      const targetRelative = relative(repoRoot, target);
      if (targetRelative.startsWith(`..${sep}`) || targetRelative === ".." || isAbsolute(targetRelative)) {
        findings.push({ file, line: lineAt(content, match.index), rule: "local link leaves repository" });
      } else if (!existsSync(target)) {
        findings.push({ file, line: lineAt(content, match.index), rule: `missing local link: ${pathname}` });
      }
    }
  }
  return { filesChecked: files.length, localLinks, findings };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL("../", import.meta.url));
  const result = checkDocs({ root });
  for (const finding of result.findings) {
    // Never print the matched credential value.
    console.error(`${finding.file}:${finding.line}: ${finding.rule}`);
  }
  if (result.findings.length) {
    console.error(`Documentation check failed: ${result.findings.length} finding(s).`);
    process.exitCode = 1;
  } else {
    console.log(`Documentation check passed: ${result.filesChecked} living files, ${result.localLinks} local links, 0 credential patterns.`);
  }
}
