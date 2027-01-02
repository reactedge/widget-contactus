import assert from "node:assert/strict";
import {test, type TestContext} from "node:test";
import {createElement} from "react";
import {renderToString} from "react-dom/server";
import {readPreviewConfig, readWidgetConfig} from "../src/bootstrap/config/Config.ts";
import {VerificationConfigError} from "../src/bootstrap/config/ConfigSchemaRuntime.ts";
import {renderHtml} from "../src/bootstrap/ssr/render.tsx";
import {createContactJourney} from "../src/state/ContactJourney/contactJourney.ts";
import {bindContactEvents} from "../src/model/contactEventBinding.ts";
import {readCategory} from "../src/services/categoryService.ts";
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

test("category matching uses the first decoded URL value and the configured option values", () => {
    const categories = [{label: "Sales", value: "sales & quotes"}, {label: "Help", value: "support"}];
    const match = (search: string) => readCategory({search}, categories);
    assert.equal(match("?ref=home&category=sales+%26+quotes&category=support"), "sales & quotes");
    assert.equal(match("?category=unknown&category=support"), undefined);
    assert.equal(match("?category=Help"), undefined);
    assert.equal(match("?category=SUPPORT"), undefined);
    assert.equal(match("?category="), undefined);
    assert.equal(readCategory({search: "?category=support"}, readPreviewConfig(contract).data.categories), undefined);
});

test("contact host listeners route each event once and stop after cleanup", () => {
    const host = new EventTarget();
    const location = new URL("https://example.test/?category=quote");
    const form = {
        closest: () => ({parentElement: host}),
        ownerDocument: {location},
    } as unknown as HTMLFormElement;
    const calls: string[] = [];
    const cleanup = bindContactEvents(form, () => calls.push("visit"), url => calls.push(url.search));

    host.dispatchEvent(new Event("form-seen"));
    assert.deepEqual(calls, ["?category=quote"]);
    host.dispatchEvent(new Event("feature-seen"));
    location.search = "?category=sales";
    host.dispatchEvent(new Event("category-seen"));
    location.search = "?category=support";
    host.dispatchEvent(new Event("category-filled"));
    const expected = ["?category=quote", "visit", "?category=sales", "?category=support"];
    assert.deepEqual(calls, expected);

    cleanup();
    for (const signal of ["feature-seen", "category-seen", "category-filled"]) {
        host.dispatchEvent(new Event(signal));
    }
    assert.deepEqual(calls, expected);
});

function withJourney(journeyUrl: unknown) {
    return {integrations: {...runtime.integrations, contactusApi: {journeyUrl, ignored: true}}};
}

test("only browser configuration exposes the optional contact journey URL", () => {
    for (const journeyUrl of ["/events/contact", "https://events.example.test/contact", "http://localhost:9000/events"]) {
        const input = withJourney(` ${journeyUrl} `);
        const config = readWidgetConfig(contract, input, null);
        assert.deepEqual(config.integrations.contactusApi, {journeyUrl});
        assert.equal(renderHtml(contract, input), renderHtml(contract));
    }
});

test("unsafe or malformed observability URLs disable tracking without preventing verification", () => {
    const invalid = [42, "", "events", "//other.test", "/\\other.test", "file:///test", "https://user:pass@host", "/events?key=1"];
    for (const url of invalid) {
        const {integrations} = readWidgetConfig(contract, withJourney(url), null);
        assert.equal(integrations.contactusApi, undefined);
        assert.equal(integrations.cloudflare.siteKey, "test-key");
    }
});

test("edits after a failed attempt renew only the submission ID even when telemetry is offline", async context => {
    const post = context.mock.method(globalThis, "fetch", async () => { throw new Error("offline"); });
    const journey = createContactJourney("/events");
    const submit = () => journey.submissionUrl("/send?source=test", "https://form.example.test");
    journey.edit();
    assert.equal(submit(), "/send?source=test");
    assert.equal(post.mock.callCount(), 0);

    journey.visit();
    journey.visit();
    journey.edit();
    const first = submit();
    journey.failed();
    assert.equal(submit(), first);
    journey.failed();
    journey.edit();
    const next = new URL(submit()).searchParams;
    const original = new URL(first).searchParams;
    assert.ok(original.get("correlationId"));
    assert.equal(next.get("correlationId"), original.get("correlationId"));
    assert.notEqual(next.get("submissionId"), original.get("submissionId"));
    assert.equal(next.get("source"), "test");
    journey.complete();
    assert.equal(post.mock.callCount(), 4);
});

test("both config readers validate independent telemetry switches", () => {
    for (const key of ["observability", "analytics"]) {
        for (const invalid of [true, {enabled: "false"}, {enabled: true, extra: 1}]) {
            const input = {...contract, [key]: invalid};
            assert.throws(() => readPreviewConfig(input));
            assert.throws(() => readWidgetConfig(input, runtime, null));
        }
    }
});

test("consent granted during an untracked submission cannot report its result", context => {
    const post = context.mock.method(globalThis, "fetch", async () => new Response());
    const journey = createContactJourney("/events");
    assert.equal(journey.submissionUrl("/send", "https://example.test"), "/send");
    journey.visit();
    journey.complete();
    assert.equal(post.mock.callCount(), 1);
});

function installDataLayer(context: TestContext, dataLayer: unknown[]) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, "window");
    Object.defineProperty(globalThis, "window", {configurable: true, value: {dataLayer}});
    context.after(() => {
        if (previous) Object.defineProperty(globalThis, "window", previous);
        else Reflect.deleteProperty(globalThis, "window");
    });
}

test("edits before consent leave the first consented form_start available", context => {
    const events: unknown[] = [];
    installDataLayer(context, events);
    const journey = createContactJourney(undefined, true);
    journey.edit();
    assert.deepEqual(events, []);

    journey.visit();
    journey.edit();
    journey.visit();
    journey.edit();
    assert.deepEqual(events, [{event: "form_start", form_id: "contactus"}]);
});

test("a throwing analytics tag cannot interrupt an observed enquiry", context => {
    const dataLayer: unknown[] = [];
    const push = context.mock.fn(() => { throw new Error("tag unavailable"); });
    dataLayer.push = push;
    installDataLayer(context, dataLayer);
    const events: string[] = [];
    context.mock.method(globalThis, "fetch", async (_input: unknown, init: RequestInit) => {
        events.push(JSON.parse(String(init.body)).event);
        return new Response();
    });

    const journey = createContactJourney("/events", true);
    journey.visit();
    journey.edit();
    const url = new URL(journey.submissionUrl("/send", "https://form.example.test"));
    assert.ok(url.searchParams.get("correlationId"));
    assert.ok(url.searchParams.get("submissionId"));
    journey.complete();
    assert.equal(push.mock.callCount(), 2);
    assert.deepEqual(events, ["feature-seen", "feature-complete"]);
});
