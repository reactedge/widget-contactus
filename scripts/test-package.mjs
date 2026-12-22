import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { checkNpmPackage } from "../../../packages/widget-build/shared-resources/widget-preset/testNpmPackage.mjs";
import { Widget } from "../dist/npm/index.js";
import { WidgetComponent as Preview } from "../dist/npm/ssr.js";

const id = checkNpmPackage({ css: true });
assert.equal(typeof Widget, "function");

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
assert.ok(html.includes(`reactedge-${id}`));
assert.match(html, /<form[^>]*data-contact-form[^>]*><fieldset disabled/);
assert.match(html, /<option value="lessons">Lessons<\/option>/);
assert.match(html, /<input[^>]*type="text"[^>]*data-field-name="name"/);
assert.match(html, /<input[^>]*required[^>]*data-field-name="email"/);
assert.match(html, /<textarea[^>]*data-field-name="message"/);
assert.match(html, /<button[^>]*disabled[^>]*data-contact-submit/);
assert.match(html, /<noscript>/);

const translated = renderToStaticMarkup(createElement(Preview, {
  contract: {...contract, translations: {Contact: "Contactez-nous", Lessons: "Cours", Send: "Envoyer"}},
}));
assert.match(translated, /Contactez-nous/);
assert.match(translated, /<option value="lessons">Cours<\/option>/);
assert.match(translated, /Envoyer/);
assert.match(translated, /Hello/);
