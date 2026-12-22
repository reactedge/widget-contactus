import assert from "node:assert/strict";
import {test} from "node:test";
import {createElement} from "react";
import {renderToString} from "react-dom/server";
import {readPreviewConfig, readWidgetConfig} from "../src/bootstrap/config/Config.ts";
import {VerificationConfigError} from "../src/bootstrap/config/ConfigSchemaRuntime.ts";
import {renderHtml} from "../src/bootstrap/ssr/render.tsx";
import {WidgetComponent} from "../src/bootstrap/ssr/WidgetComponent.tsx";

const contract = {
    data: {endpoint: "/send", fields: [{name: "email", label: "Your email", type: "email"}]},
    integration: {requires: ["cloudflare"]},
};
const runtime = {integrations: {cloudflare: {siteKey: " test-key "}, unrelated: {}}};

test("preview and browser share defaults and only the browser resolves Turnstile", () => {
    const preview = readPreviewConfig(contract);
    const browser = readWidgetConfig(contract, runtime, null);
    assert.ok(Object.isFrozen(preview) && Object.isFrozen(browser));
    assert.equal("integrations" in preview, false);
    assert.deepEqual(preview.data.fields[0], {...contract.data.fields[0], required: false});
    assert.deepEqual(preview.translations, {});
    assert.deepEqual(browser, {...preview, integrations: {cloudflare: {siteKey: "test-key"}}});
});

test("both readers reject invalid contracts and missing declarations", () => {
    for (const invalid of [{}, {...contract, integration: {requires: []}}]) {
        assert.throws(() => readPreviewConfig(invalid));
        assert.throws(() => readWidgetConfig(invalid, runtime, null));
    }
});

test("browser rejects missing, blank or invalid site keys", () => {
    for (const invalid of [undefined, {}, {integrations: {}}, ...[" ", 42].map(siteKey => ({
        integrations: {cloudflare: {siteKey}},
    }))]) {
        assert.throws(() => readWidgetConfig(contract, invalid, null), VerificationConfigError);
    }
});

test("SSR and npm preview render the same disabled form without runtime", () => {
    const html = renderHtml(contract);
    assert.equal(html, renderToString(createElement(WidgetComponent, {contract})));
    assert.equal(html, renderHtml(contract, runtime, {}));
    assert.match(html, /Your email/);
    assert.match(html, /<fieldset disabled/);
    assert.doesNotMatch(html, /test-key|Verification is unavailable|<script/);
});

test("SSR and npm preview translate form text and preserve untranslated labels and option values", () => {
    const french = {
        ...contract,
        data: {...contract.data, title: "Contact us", categories: [{label: "Quote", value: "quote"}]},
        translations: {"Contact us": "Contactez-nous", Quote: "Devis", Reason: "Motif", Send: "Envoyer"},
    };
    const html = renderHtml(french);
    assert.equal(html, renderToString(createElement(WidgetComponent, {contract: french})));
    assert.match(html, /Contactez-nous/);
    assert.match(html, /Motif/);
    assert.match(html, /<option value="quote">Devis<\/option>/);
    assert.match(html, /Your email/);
    assert.match(html, /Envoyer/);
});
