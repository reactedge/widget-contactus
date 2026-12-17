import process from "node:process";
import { WidgetComponent as Preview } from "../dist/npm/ssr.js";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { Widget } from "../dist/npm/index.js";

assert.equal(typeof Widget, "function");
const [pack] = JSON.parse(execFileSync(process.execPath, [
  process.env.npm_execpath, "pack", "./dist/npm", "--dry-run", "--json", "--ignore-scripts",
], { encoding: "utf8" }));
assert.deepEqual(pack.files.map(file => file.path).sort(), [
  "README.md", "index.d.ts", "index.js", "package.json", "ssr.d.ts", "ssr.js", "widget-contactus.css",
]);

const data = {
  title: "Contact", intro: "Hello", endpoint: "/send",
  fields: [
    { name: "name", label: "Name" },
    { name: "email", type: "email", label: "Email", required: true },
    { name: "message", type: "textarea", label: "Message" },
  ],
  categories: [{ value: "lessons", label: "Lessons" }],
};
const contract = { data, integration: { requires: ["cloudflare"] } };
const html = renderToStaticMarkup(createElement(Preview, { contract }));
assert.ok(html.includes("reactedge-contactus"));
assert.match(html, /<form[^>]*data-contact-form[^>]*><fieldset disabled/);
assert.match(html, /<option value="lessons">Lessons<\/option>/);
assert.match(html, /<input[^>]*type="text"[^>]*data-field-name="name"/);
assert.match(html, /<input[^>]*required[^>]*data-field-name="email"/);
assert.match(html, /<textarea[^>]*data-field-name="message"/);
assert.match(html, /<button[^>]*disabled[^>]*data-contact-submit/);
assert.match(html, /<noscript>/);
