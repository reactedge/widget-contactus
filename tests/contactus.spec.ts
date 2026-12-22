import {expect, test, type Locator, type Page} from "@playwright/test";

const contract = {integration: {requires: ["cloudflare"]}};
const endpoint = "/test/enquiries";
const data = {
    title: "Ask our team",
    intro: "Tell us how we can help.",
    endpoint,
    categories: [
        {label: "Book a visit", value: "visit-01"},
        {label: "Change a booking", value: "change-02"},
    ],
    fields: [
        {name: "visitor", label: "Full name", type: "text", required: true},
        {name: "reply", label: "Reply address", type: "email", required: false},
        {name: "details", label: "Your question", type: "textarea", required: true},
    ],
};
const values = {visitor: "Sam Lee", reply: "sam@example.org", details: "First line\nSecond line"};
const formTranslations = {
    "Ask our team": "Contactez notre équipe",
    "Tell us how we can help.": "Comment pouvons-nous vous aider ?",
    "Full name": "Nom complet",
    "Book a visit": "Réserver une visite",
    Reason: "Motif",
    Select: "Sélectionnez",
    Send: "Envoyer",
    "Verification is unavailable. Please try again later.": "La vérification est indisponible.",
};
const challenge = "#contactus-turnstile";
const script = "https://challenges.cloudflare.com/turnstile/**";

function isLocal() {
    const {name, use} = test.info().project;
    return name === "local" || (name === "" && use.baseURL === "http://localhost:5173");
}

async function installFixtures(page: Page) {
    await page.route("**/default.json", route => route.fulfill({json: {...contract, data}}));
    await page.route("**/reactedge-runtime.json", route => route.fulfill({
        json: {integrations: {cloudflare: {siteKey: "test-site-key"}}},
    }));
    await page.route(script, route => route.fulfill({
        contentType: "application/javascript",
        body: `window.turnstile = {
            render(container, options) {
                container.textContent = options.sitekey;
                container.onverification = event => options[event.name](event.token);
                return container.id;
            },
            remove(id) {
                const container = document.getElementById(id);
                container.textContent = "";
                container.onverification = null;
            }
        };`,
    }));
    await page.route("**/test/enquiries", route => route.fulfill({json: {success: true}}));
}

async function verify(page: Page, name = "callback", token = "verified") {
    const host = page.locator(challenge);
    await expect(host).toHaveText("test-site-key");
    await host.evaluate((container, event) => {
        const mock = container as HTMLElement & {onverification: (value: typeof event) => void};
        mock.onverification(event);
    }, {name, token});
}

async function fillForm(widget: Locator) {
    await widget.getByLabel("Reason").selectOption("change-02");
    await fillFields(widget);
}

async function fillFields(widget: Locator) {
    await widget.getByLabel("Full name").fill(values.visitor);
    await widget.getByLabel("Reply address").fill(values.reply);
    await widget.getByLabel("Your question").fill(values.details);
}

async function submitWhilePending(page: Page, submit: Locator, label: string) {
    let release!: () => void;
    const pending = new Promise<void>(resolve => { release = resolve; });
    await page.route("**/test/enquiries", async route => {
        await pending;
        await route.fulfill({json: {success: true}});
    });
    await submit.click();
    try {
        await expect(submit).toHaveText(label);
        await expect(submit).toBeDisabled();
    } finally {
        release();
    }
}

async function omit(page: Page, key: "title" | "intro" | "categories") {
    await page.route("**/default.json", route => route.fulfill({
        json: {...contract, data: {...data, [key]: undefined}},
    }), {times: 1});
    await page.reload();
}

test.describe("ContactUs", () => {
    let widget: Locator;
    let submit: Locator;
    let requests: unknown[];

    test.beforeEach(async ({page}) => {
        requests = [];
        if (isLocal()) {
            await installFixtures(page);
            page.on("request", request => {
                if (request.method() === "POST" && new URL(request.url()).pathname === endpoint) {
                    requests.push(request.postDataJSON());
                }
            });
        }
        await page.goto("/?reactedge_debug=eager");
        widget = page.locator("contactus-widget").first();
        await expect(widget.locator("[data-contact-form]")).toBeVisible();
        submit = widget.locator("[data-contact-submit]");
        await expect(submit).toBeVisible();
    });

    test("Display the contact form title when provided in the contract.", async ({page}) => {
        const title = widget.locator("[data-contact-title]");
        if (!isLocal()) {
            test.skip(!await title.count(), "No title configured");
            await expect(title).toHaveText(/\S/);
            return;
        }
        await expect(title).toHaveText(data.title);
        await omit(page, "title");
        await expect(widget.getByText(data.intro)).toBeVisible();
        await expect(title).toHaveCount(0);
    });

    test("Display the contact form introduction when provided in the contract.", async ({page}) => {
        const intro = widget.locator("header.intro p");
        if (!isLocal()) {
            test.skip(!await intro.count(), "No introduction configured");
            await expect(intro).toHaveText(/\S/);
            return;
        }
        await expect(intro).toHaveText(data.intro);
        await omit(page, "intro");
        await expect(widget.getByRole("heading", {name: data.title})).toBeVisible();
        await expect(intro).toHaveCount(0);
    });

    test("Allow integrators to customise each form field independently through the contract, including its label, input type (text, email or multiline text) and required or optional status.", async () => {
        const fields = widget.locator("[data-contact-field]");
        await expect(fields.first()).toBeVisible();
        if (!isLocal()) return;
        await expect(fields).toHaveCount(data.fields.length);
        for (const field of data.fields) {
            const input = widget.getByLabel(field.label, {exact: true});
            await expect(input).toHaveAttribute("data-field-name", field.name);
            await expect(input).toHaveJSProperty("type", field.type);
            await expect(input).toHaveJSProperty("required", field.required);
        }
    });

    test.describe("Local verification and enquiry fixtures", () => {
        test.beforeEach(async () => {
            test.skip(!isLocal(), "Local fixtures only. Never submit to a deployed site.");
        });

        test("Display the contact form heading, introduction, labels, options and submit button in the translations supplied by the contract.", async ({page}) => {
            await page.route("**/default.json", route => route.fulfill({json: {...contract, data, translations: formTranslations}}));
            await page.reload();
            await expect(page.locator(challenge)).toHaveText("test-site-key");
            await expect(widget.locator("[data-contact-title]")).toHaveText("Contactez notre équipe");
            await expect(widget.locator("header.intro p")).toHaveText("Comment pouvons-nous vous aider ?");
            await expect(widget.getByLabel("Nom complet")).toHaveAttribute("data-field-name", "visitor");
            const reason = widget.getByRole("combobox", {name: "Motif"});
            await expect(reason.locator("option")).toHaveText(["Sélectionnez", "Réserver une visite", "Change a booking"]);
            await expect(submit).toHaveText("Envoyer");
            await verify(page, "error-callback");
            await expect(widget.getByRole("alert")).toHaveText("La vérification est indisponible.");
            await expect(submit).toBeDisabled();

            await page.route("**/reactedge-runtime.json", route => route.fulfill({json: {integrations: {}}}));
            await page.reload();
            await expect(widget.getByRole("alert")).toHaveText("La vérification est indisponible.");
            await expect(widget.getByRole("button", {name: "Envoyer"})).toBeDisabled();
        });

        test("Display translated submission progress, error and confirmation messages without changing the enquiry data.", async ({page}) => {
            const translations = {
                "Book a visit": "Réserver une visite",
                "Sending…": "Envoi en cours…",
                "We couldn’t send your enquiry. Please complete verification and try again.": "Échec de l’envoi.",
                "Thank you": "Merci",
                "Your message has been sent. We’ll get back to you shortly.": "Votre message a été envoyé.",
            };
            await page.route("**/default.json", route => route.fulfill({json: {...contract, data, translations}}));
            await page.route("**/test/enquiries", route => route.fulfill({status: 503}), {times: 1});
            await page.reload();
            await verify(page);
            await widget.getByLabel("Reason").selectOption({label: "Réserver une visite"});
            await fillFields(widget);
            await submit.click();
            await expect(widget.getByRole("alert")).toHaveText("Échec de l’envoi.");
            await verify(page, "callback", "fresh-token");
            await submitWhilePending(page, submit, "Envoi en cours…");
            await expect(widget.getByRole("heading", {name: "Merci"})).toBeVisible();
            await expect(widget.getByText("Votre message a été envoyé.")).toBeVisible();
            expect(requests).toEqual(["verified", "fresh-token"].map(turnstileToken => ({
                fields: values, category: "visit-01", turnstileToken, origin: new URL(page.url()).hostname,
            })));
        });

        test("Allow integrators to define custom enquiry categories with individual labels and values through the contract.", async () => {
            const reason = widget.getByRole("combobox", {name: "Reason"});
            for (const category of data.categories) {
                await expect(reason.getByRole("option", {name: category.label})).toHaveAttribute("value", category.value);
            }
        });

        test("Allow visitors to select an enquiry reason from the configured categories when available.", async () => {
            const reason = widget.getByLabel("Reason");
            for (const category of data.categories) {
                await reason.selectOption({label: category.label});
                await expect(reason).toHaveValue(category.value);
            }
        });

        test("Hide the enquiry reason selector and allow visitors to submit the contact form when categories are omitted from the contract.", async ({page}) => {
            await omit(page, "categories");
            await expect(widget.getByLabel("Full name")).toBeVisible();
            await expect(widget.getByRole("combobox", {name: "Reason"})).toHaveCount(0);
            await expect(widget.getByText("Reason", {exact: true})).toHaveCount(0);
            await fillFields(widget);
            await verify(page);
            await submit.click();
            await expect(widget.getByRole("heading", {name: "Thank you"})).toBeVisible();
            expect(requests).toEqual([expect.objectContaining({fields: values, turnstileToken: "verified"})]);
            expect((requests[0] as {category?: string}).category ?? "").toBe("");
        });

        test("Prevent form submission when a field marked as required in the contract is empty.", async ({page}) => {
            await verify(page);
            await fillForm(widget);
            for (const label of ["Full name", "Your question"]) {
                const field = widget.getByLabel(label);
                await field.clear();
                await submit.click();
                await expect(field).toBeFocused();
                expect(await field.evaluate(node => (node as HTMLInputElement).validity.valueMissing)).toBe(true);
                await field.fill("Completed");
            }
            expect(requests).toHaveLength(0);
        });

        test("Prevent form submission when a field configured as an email address contains an invalid email format.", async ({page}) => {
            await verify(page);
            await fillForm(widget);
            const email = widget.getByLabel("Reply address");
            await email.fill("not-an-email");
            await submit.click();
            await expect(email).toBeFocused();
            expect(await email.evaluate(node => (node as HTMLInputElement).validity.typeMismatch)).toBe(true);
            expect(requests).toHaveLength(0);
        });

        test("Activate Cloudflare Turnstile verification when the contact form is displayed.", async ({page}) => {
            await expect(page.locator(challenge)).toHaveText("test-site-key");
            await expect(submit).toBeDisabled();
        });

        test("Allow visitors to complete the form while keeping submission disabled until Turnstile provides a verification token.", async ({page}) => {
            await fillForm(widget);
            await expect(submit).toBeDisabled();
            await widget.locator("form").evaluate(form => (form as HTMLFormElement).requestSubmit());
            await verify(page);
            await expect(submit).toBeEnabled();
            expect(requests).toHaveLength(0);
        });

        test("Disable submission when the Turnstile token expires or verification is unavailable.", async ({page}) => {
            for (const callback of ["expired-callback", "error-callback"]) {
                await verify(page);
                await expect(submit).toBeEnabled();
                await verify(page, callback);
                await expect(submit).toBeDisabled();
            }
            await page.route(script, route => route.abort());
            await page.reload();
            await expect(widget.getByRole("alert")).toContainText("Verification is unavailable");
            await expect(submit).toBeDisabled();
            await page.route("**/reactedge-runtime.json", route => route.fulfill({json: {integrations: {}}}));
            await page.reload();
            await expect(widget.getByRole("alert")).toContainText("Verification is unavailable");
            await expect(submit).toBeDisabled();
            expect(requests).toHaveLength(0);
        });

        test("Send the entered field values, selected enquiry category and Turnstile token to the endpoint defined in the contract.", async ({page}) => {
            await fillForm(widget);
            await verify(page);
            const posted = page.waitForRequest(request => request.method() === "POST");
            await submit.click();
            const request = await posted;
            expect(request.url()).toBe(new URL(endpoint, page.url()).href);
            expect(request.postDataJSON()).toEqual({
                fields: values, category: "change-02", turnstileToken: "verified", origin: new URL(page.url()).hostname,
            });
        });

        test("Indicate that the enquiry is being submitted and disable the submit button until the request completes.", async ({page}) => {
            await fillForm(widget);
            await verify(page);
            await submitWhilePending(page, submit, "Sending…");
            await expect(widget.getByText("Thank you")).toBeVisible();
            expect(requests).toHaveLength(1);
        });

        test("Display a confirmation message when the submission endpoint returns a successful response.", async ({page}) => {
            await fillForm(widget);
            await widget.getByLabel("Reply address").clear();
            await verify(page);
            await submit.click();
            await expect(widget.getByRole("heading", {name: "Thank you"})).toBeVisible();
            await expect(widget.getByText(/Your message has been sent/)).toBeVisible();
            await expect(submit).toHaveCount(0);
        });

        test("Display an error message when the submission fails and allow visitors to retry without losing their entered information.", async ({page}) => {
            await page.route("**/test/enquiries", route => route.fulfill({status: 503}), {times: 1});
            await fillForm(widget);
            await verify(page);
            await submit.click();
            await expect(widget.getByRole("alert")).toContainText("try again");
            await expect(widget.getByLabel("Reason")).toHaveValue("change-02");
            await expect(widget.getByLabel("Full name")).toHaveValue(values.visitor);
            await expect(widget.getByLabel("Reply address")).toHaveValue(values.reply);
            await expect(widget.getByLabel("Your question")).toHaveValue(values.details);
            await expect(submit).toBeDisabled();
            await verify(page, "callback", "fresh-token");
            await submit.click();
            await expect(widget.getByText("Thank you")).toBeVisible();
            expect(requests).toHaveLength(2);
            expect(requests[1]).toMatchObject({fields: values, category: "change-02", turnstileToken: "fresh-token"});
        });
    });
});
