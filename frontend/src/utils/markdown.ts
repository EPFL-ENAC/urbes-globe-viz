import DOMPurify from "dompurify";
import MarkdownIt from "markdown-it";

// Shared markdown-it instance used to render project/subViz descriptions.
// `html: true` keeps inline HTML working, so descriptions can mix plain prose,
// markdown syntax, and raw HTML in the same field.
// `typographer: false` avoids auto-converting `--` into em dashes.
const md = new MarkdownIt({
  html: true,
  linkify: true,
  breaks: false,
  typographer: false,
});

// Force every generated link (markdown syntax + autolinked URLs) to open in a
// new tab. This rule does not see raw inline-HTML <a> tags, so those carry their
// own target attribute.
const defaultLinkOpen =
  md.renderer.rules.link_open ||
  ((tokens, idx, options, _env, self) =>
    self.renderToken(tokens, idx, options));
md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
  const token = tokens[idx];
  if (token) {
    token.attrSet("target", "_blank");
    token.attrSet("rel", "noopener noreferrer");
  }
  return defaultLinkOpen(tokens, idx, options, env, self);
};

// Own DOMPurify instance, so the hook below stays local to descriptions.
const purify = DOMPurify(window);

// A raw HTML link can set target without rel. Force rel on every link that opens
// a new tab, so the opened page gets no access to window.opener.
purify.addHook("afterSanitizeAttributes", (node) => {
  if (node.nodeName === "A" && node.hasAttribute("target")) {
    node.setAttribute("rel", "noopener noreferrer");
  }
});

// The output goes into v-html, so it is sanitized here: scripts, event handlers
// and javascript: links are removed, normal inline HTML is kept.
// DOMPurify removes `target` by default, so we allow it for the links.
export function renderDescription(src: string | undefined): string {
  if (!src) return "";
  return purify.sanitize(md.render(src), { ADD_ATTR: ["target"] });
}
