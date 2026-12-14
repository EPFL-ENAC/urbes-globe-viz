/**
 * Checks that the CSP in nginx.conf allows every inline <script> of the built
 * dist/index.html. The browser blocks an inline script when its sha256 is not
 * in script-src, so any change in the theme script (even a Prettier reformat)
 * needs a new hash. The Docker build runs this after `npm run build`, so a
 * wrong hash stops the deploy.
 *
 *   npm run build && npm run check:csp
 */
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

const html = await readFile(join(ROOT, "dist/index.html"), "utf8");
const conf = await readFile(join(ROOT, "nginx.conf"), "utf8");

// A comment can contain the text "<script>", so drop the comments first.
const scripts = html
  .replace(/<!--[\s\S]*?-->/g, "")
  .matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi);

const inline = [...scripts]
  .filter(([, attributes]) => !/\ssrc\s*=/i.test(attributes))
  .map(([, , code]) => code);

// Only look at the script-src line, not at a hash left in a comment.
const scriptSrc = conf.match(/^\s*map "" \$csp_script .*$/m)?.[0] ?? "";

const missing = inline
  .map((code) => createHash("sha256").update(code, "utf8").digest("base64"))
  .map((hash) => `'sha256-${hash}'`)
  .filter((source) => !scriptSrc.includes(source));

if (missing.length > 0) {
  console.error(
    "The CSP in nginx.conf blocks an inline script of index.html.\n" +
      "Put this value in $csp_script, in place of the old hash:\n" +
      missing.map((source) => `  ${source}`).join("\n"),
  );
  process.exit(1);
}

console.log(`CSP hash OK (${inline.length} inline script)`);
