const fs = require("node:fs");
const path = require("node:path");
const postcss = require("postcss");
const selectorParser = require("postcss-selector-parser");

const root = process.cwd();
const sourcePath = path.join(root, "src/features/web-console/app.css");
const outputPath = path.join(root, "src/features/web-console/web-console.css");
const source = fs.readFileSync(sourcePath, "utf8");
const css = postcss.parse(source);

function insideKeyframes(node) {
  for (let parent = node.parent; parent; parent = parent.parent) {
    if (parent.type === "atrule" && /keyframes$/i.test(parent.name)) return true;
  }
  return false;
}

css.walkRules((rule) => {
  if (insideKeyframes(rule)) return;
  rule.selector = selectorParser((selectors) => selectors.each((selector) => {
    const first = selector.first;
    if (
      (first?.type === "pseudo" && first.value === ":root") ||
      (first?.type === "tag" && ["html", "body"].includes(first.value))
    ) {
      first.replaceWith(selectorParser.className({ value: "web-console-root" }));
      return;
    }
    selector.prepend(selectorParser.combinator({ value: " " }));
    selector.prepend(selectorParser.className({ value: "web-console-root" }));
  })).processSync(rule.selector);
});

const scoped = css.toString().replace(
  '@import "tailwindcss";',
  '@import "tailwindcss/theme" layer(theme);\n@import "tailwindcss/utilities" layer(utilities);',
);
const exitControl = `
.web-console-root .web-console-exit{position:fixed;right:18px;bottom:16px;z-index:10000;display:inline-flex;align-items:center;gap:7px;min-height:32px;border:1px solid rgb(255 255 255 / 18%);border-radius:999px;padding:0 12px;background:#17271e;color:#f4f5ef;font-size:10px;font-weight:700;box-shadow:0 8px 24px rgb(0 0 0 / 18%)}
.web-console-root .web-console-exit:hover{background:#263c2d}
`;
fs.writeFileSync(outputPath, scoped + "\n" + exitControl);
console.log("web-console.css regenerado com seletores isolados em .web-console-root.");
