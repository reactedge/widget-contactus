import { z } from 'zod';

const absoluteUrl = z.url({protocol: /^https?$/});
const journeyUrl = z.string().trim().refine(value => {
    if (/[\\?#\s]/.test(value)) return false;
    if (/^\/(?!\/)/.test(value)) return true;
    if (!/^https?:\/\/[^/]/i.test(value) || !absoluteUrl.safeParse(value).success) return false;
    const url = new URL(value);
    return !url.username && !url.password;
});

export const SchemaRuntimeConfig = z.object({
    integrations: z.object({
        // Invalid optional observability configuration must not disable verification.
        contactusApi: z.object({journeyUrl}).optional().catch(undefined),
        cloudflare: z.object({
            siteKey: z.string().trim().min(1),
        }),
    }),
});

export type SchemaRuntimeConfig =
    z.infer<typeof SchemaRuntimeConfig>;

export function parseRuntimeConfig(
    input: unknown
): SchemaRuntimeConfig {
    const result = SchemaRuntimeConfig.safeParse(input);
    if (!result.success) {
        throw new VerificationConfigError("Invalid Turnstile configuration", {cause: result.error});
    }
    return result.data;
}

export class VerificationConfigError extends Error {}
