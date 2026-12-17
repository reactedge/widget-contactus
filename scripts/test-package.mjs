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

const props = {contract:{data:{title:"Contact",intro:"Hello",endpoint:"/send",fields:[{name:"email",type:"email",label:"Email"}],categories:[]},integration:{requires:["cloudflare"]}}};
const html = renderToStaticMarkup(createElement(Preview, props));
assert.match(html, /button[^>]*disabled/);
assert.match(html, /class="reactedge-contactus"/);
assert.match(html, /<fieldset disabled/);
assert.match(html, /data-field-name="email"/);
