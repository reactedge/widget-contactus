import { z } from 'zod';

export const IntegrationNameSchema = z.enum([
    "cloudflare"
]);

export const ContactCategorySchema = z.object({
    value: z.string(),
    label: z.string()
}).strict();

export const ContactFieldSchema = z.object({
    name: z.string(),
    label: z.string(),
    type: z.enum([
        "text",
        "email",
        "textarea"
    ]).optional(),
    required: z.boolean().default(false)
}).strict();

export const WidgetDataConfigSchema = z.object({
    title: z.string().default(""),
    intro: z.string().default(""),
    endpoint: z.string(),

    categories: z.array(ContactCategorySchema).default([]),

    fields: z.array(ContactFieldSchema)
}).strict();

export const WidgetIntegrationsSchema = z.object({
    requires: z.array(IntegrationNameSchema).min(1)
}).strict();

const TrackingOption = z.object({enabled: z.boolean()}).strict();

export const WidgetConfigSchema = z.object({
    observability: TrackingOption.default({enabled: true}),
    analytics: TrackingOption.default({enabled: false}),
    data: WidgetDataConfigSchema,

    integration: WidgetIntegrationsSchema,

    translations: z.record(
        z.string(),
        z.string()
    ).default({})
}).strict();

export type SchemaWidgetConfig =
    z.infer<typeof WidgetConfigSchema>;

export function parseConfig(
    input: unknown
): SchemaWidgetConfig {
    return WidgetConfigSchema.parse(input);
}
