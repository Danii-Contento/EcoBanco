#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const SCAN_TARGETS = [
  "app",
  "scripts",
  "supabase",
  "README.md",
  "package.json",
  ".env.example",
];
const TEXT_EXTENSIONS = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".mjs",
  ".css",
  ".sql",
  ".md",
  ".json",
  ".example",
]);

const CHECKS = [
  {
    name: "Web3Terms",
    tokens: [
      "poll" + "ar",
      "st" + "ellar",
      "soro" + "ban",
      "trust" + "less",
      "us" + "dc",
      "xl" + "m",
      "test" + "net",
      "main" + "net",
    ],
    wordBoundary: true,
  },
  {
    name: "ExternalPartnerMentions",
    tokens: [
      "banco" + "sol",
      "alto" + "ke",
      "avanza" + " mujer",
      "capacit" + "arse",
      "sol" + "amigo",
      "fun" + "des",
      "banco" + " fie",
      "marca" + " magenta",
      "ya" + "pe",
    ],
    wordBoundary: false,
  },
  {
    name: "LegacyPiiAndObsolete",
    tokens: [
      "7354" + "0555",
      "fab" + "iola",
      "hack" + "athon",
      "jura" + "dos",
      "eco" + "dohmi",
    ],
    wordBoundary: false,
  },
];

const REQUIRED_FILES = [
  "app/page.tsx",
  "app/marketplace/page.tsx",
  "app/panel-caserita/page.tsx",
  "app/panel-rider/page.tsx",
  "app/perfil-usuario/page.tsx",
  "app/valoracion/page.tsx",
  "app/impacto/page.tsx",
  "app/demo/page.tsx",
  "app/api/valuation/route.ts",
  "app/api/impact/route.ts",
  "app/api/demo/route.ts",
  "app/lib/demoFallbackState.ts",
  "app/lib/valuationEngine.ts",
  "supabase/schema.sql",
];

function collectFiles(targetPath) {
  const full = path.join(ROOT, targetPath);
  if (!fs.existsSync(full)) return [];
  const stat = fs.statSync(full);
  if (stat.isFile()) return [full];

  const out = [];
  for (const entry of fs.readdirSync(full, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === ".next") continue;
    const child = path.join(targetPath, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectFiles(child));
    } else {
      const ext = path.extname(entry.name);
      if (TEXT_EXTENSIONS.has(ext) || entry.name.startsWith(".env")) {
        out.push(path.join(ROOT, child));
      }
    }
  }
  return out;
}

const filesToScan = [...new Set(SCAN_TARGETS.flatMap(collectFiles))].filter(
  (file) => path.resolve(file) !== path.resolve(ROOT, "scripts/check-web2-ready.mjs")
);

let failures = 0;

for (const reqFile of REQUIRED_FILES) {
  if (!fs.existsSync(path.join(ROOT, reqFile))) {
    console.error(`[FAIL] Missing required Web2 file: ${reqFile}`);
    failures += 1;
  }
}

const gitignorePath = path.join(ROOT, ".gitignore");
if (!fs.existsSync(gitignorePath)) {
  console.error("[FAIL] Missing .gitignore");
  failures += 1;
} else {
  const gitignore = fs.readFileSync(gitignorePath, "utf8");
  if (!gitignore.includes("propuesta-" + "bancosol/")) {
    console.error("[FAIL] .gitignore does not exclude propuesta directory");
    failures += 1;
  }
}

for (const check of CHECKS) {
  const pattern = check.wordBoundary
    ? `\\b(${check.tokens.join("|")})\\b`
    : `(${check.tokens.join("|")})`;
  const regex = new RegExp(pattern, "gi");

  for (const file of filesToScan) {
    const content = fs.readFileSync(file, "utf8");
    const matches = content.match(regex);
    if (matches && matches.length > 0) {
      const rel = path.relative(ROOT, file);
      console.error(
        `[FAIL] ${check.name} found in ${rel}: ${[...new Set(matches)].join(", ")}`
      );
      failures += 1;
    }
  }
}

const legacyDeliveryRegex = new RegExp(
  "(?:tarifa|env[ií]o)\\s*(?:de|fija|fijo)?\\s*5\\s*bs",
  "gi"
);
for (const file of filesToScan) {
  const content = fs.readFileSync(file, "utf8");
  const matches = content.match(legacyDeliveryRegex);
  if (matches && matches.length > 0) {
    const rel = path.relative(ROOT, file);
    console.error(
      `[FAIL] Legacy 5 Bs delivery fee found in ${rel}: ${matches.join(", ")}`
    );
    failures += 1;
  }
}

if (failures > 0) {
  console.error(`\ncheck-web2-ready FAILED with ${failures} issue(s).`);
  process.exit(1);
}

console.log(
  `[PASS] Scanned ${filesToScan.length} files across Web2 codebase: 0 Web3 tokens, 0 external partner names, 0 legacy PII, all ${REQUIRED_FILES.length} Web2 files present.`
);
process.exit(0);
