import {expect, test, type Locator} from "@playwright/test";
import contract from "../public/default.json" with {type: "json"};

test.describe("ContactUs", () => {
    let widget: Locator;

    test.beforeEach(async ({page}) => {
        if (test.info().project.name === "local") {
            await page.route("**/reactedge-runtime.json", route => route.fulfill({
                json: {integrations: {cloudflare: {siteKey: "test-site-key"}}},
            }));
            await page.route("https://challenges.cloudflare.com/turnstile/**", route => route.fulfill({
                contentType: "application/javascript",
                body: `window.turnstile = {
                    render(container) {
                        container.textContent = "Verification pending";
                        return "test-widget";
                    },
                    remove() {}
                };`,
            }));
        }
        await page.goto("/?reactedge_debug=eager");
        widget = page.locator("contactus-widget").first();
        await expect(widget.locator("[data-contact-form]")).toBeVisible();
    });

    test("The contact form displays its configured heading", async () => {
        const heading = widget.locator("[data-contact-title]");
        await expect(heading).toBeVisible();
        await expect(heading).toHaveText(test.info().project.name === "local" ? contract.data.title : /\S/);
    });

    test("The contact form renders the configured fields and marks required inputs", async () => {
        const fields = widget.locator("[data-contact-field]");
        await expect(fields.first()).toBeVisible();
        if (test.info().project.name === "local") {
            await expect(fields).toHaveCount(contract.data.fields.length);
            for (const field of contract.data.fields) {
                await expect(widget.locator(`[data-field-name="${field.name}"]`)).toHaveJSProperty("required", field.required);
            }
        }
    });

    test("The contact form shows a submit button", async () => {
        await expect(widget.locator('button[type="submit"][data-contact-submit]')).toBeVisible();
    });

    test("Visitors can access the configured verification challenge on the contact form", async ({page}) => {
        test.skip(test.info().project.name !== "local", "Uses the local Turnstile fixture");
        await expect(page.locator("#contactus-turnstile")).toHaveText("Verification pending");
    });

    test("The contact form accepts input but prevents submission while verification is pending", async () => {
        test.skip(test.info().project.name !== "local", "Uses the local Turnstile fixture");
        const submit = widget.locator("[data-contact-submit]");
        await expect(submit).toBeDisabled();
        for (const field of await widget.locator("[data-contact-field]").all()) {
            const value = await field.getAttribute("type") === "email" ? "visitor@example.org" : "Test enquiry";
            await field.fill(value);
            await expect(field).toHaveValue(value);
        }
        await expect(submit).toBeDisabled();
    });

    test("Visitors can select an enquiry category on the contact form", async () => {
        test.skip(test.info().project.name !== "local", "Uses the default enquiry categories");
        const reason = widget.getByRole("combobox");
        await reason.selectOption({label: "Request a quote"});
        await expect(reason).toHaveValue("quote");
    });
});
