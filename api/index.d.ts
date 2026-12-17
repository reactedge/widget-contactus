export interface ContactUsOptions {
    container: HTMLElement;
    contract: unknown;
    bootstrap?: unknown;
    runtime: { integrations: { cloudflare: { siteKey: string } } };
    hydrate?: boolean;
}

export declare function Widget(options: ContactUsOptions): void;
