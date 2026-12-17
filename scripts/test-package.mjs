import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { checkNpmPackage } from "../../../packages/widget-build/shared-resources/widget-preset/testNpmPackage.mjs";
import { Widget } from "../dist/npm/index.js";
import { WidgetComponent as Preview } from "../dist/npm/ssr.js";

const id = checkNpmPackage({ css: true });
assert.equal(typeof Widget, "function");

const props = {contract:{data:{title:"Contact",intro:"Hello",endpoint:"/send",fields:[{name:"email",type:"email",label:"Email"}],categories:[]},integration:{requires:["cloudflare"]}}};
const html = renderToStaticMarkup(createElement(Preview, props));
assert.match(html, /button[^>]*disabled/);

assert.match(html, /<fieldset disabled/);
assert.match(html, /data-field-name="email"/);
assert.ok(html.includes(`reactedge-${id}`));
