import { ContactHeader } from "../src/components/ContactHeader.tsx";
import { ContactForm } from "../src/components/ContactForm.tsx";
import { parseConfig } from "../src/bootstrap/config/ConfigSchema.ts";

export function WidgetComponent({ contract }: { contract: unknown }) {
    const config = { ...parseConfig(contract).data, integrations: {} };
    return (
        <div className="reactedge-contactus">
            <ContactHeader config={config} />
            <fieldset disabled>
                <ContactForm config={config} state={{ values: {}, disabled: true }} />
            </fieldset>
            <noscript>Enable JavaScript to complete verification and send your message.</noscript>
        </div>
    );
}
