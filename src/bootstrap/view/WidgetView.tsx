import {readPreviewConfig, type WidgetViewConfig} from "../config/Config.ts";
import {ContactHeader} from "../../components/ContactHeader.tsx";
import {StaticContactForm} from "../ssr/StaticContactForm.tsx";

export function StaticContact({config}: {config: WidgetViewConfig}) {
    return (
        <>
            <ContactHeader config={config.data} />
            <StaticContactForm config={config.data} />
            <noscript>Enable JavaScript to complete verification and send your message.</noscript>
        </>
    );
}

export function WidgetView({contract}: {contract: unknown}) {
    return <StaticContact config={readPreviewConfig(contract)} />;
}
