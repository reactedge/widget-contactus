import { resolveConfig, WIDGET_ID } from "../config/Config.ts";
import { ContactHeader } from "../../components/ContactHeader.tsx";
import { ContactForm } from "../../components/ContactForm.tsx";
import { parseConfig } from "../config/ConfigSchema.ts";

export function WidgetComponent({ contract }: { contract: unknown }) {
    const config = resolveConfig(parseConfig(contract));
    return (
        <div className={`reactedge-${WIDGET_ID}`}>
            <ContactHeader config={config} />
            <fieldset disabled>
                <ContactForm config={config} state={{ values: {}, disabled: true }} />
            </fieldset>
            <noscript>Enable JavaScript to complete verification and send your message.</noscript>
        </div>
    );
}
