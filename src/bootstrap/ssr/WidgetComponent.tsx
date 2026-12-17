import { resolveConfig, WIDGET_ID } from "../config/Config.ts";
import { ContactHeader } from "../../components/ContactHeader.tsx";
import { StaticContactForm } from "./StaticContactForm.tsx";
import { parseConfig } from "../config/ConfigSchema.ts";

export function WidgetComponent({ contract }: { contract: unknown }) {
    const config = resolveConfig(parseConfig(contract));
    return (
        <div className={`reactedge-${WIDGET_ID}`}>
            <ContactHeader config={config} />
            <StaticContactForm config={config} />
            <noscript>Enable JavaScript to complete verification and send your message.</noscript>
        </div>
    );
}
