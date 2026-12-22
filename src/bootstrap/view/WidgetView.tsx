import {createTranslator} from "../../lib/translate.ts";
import {readPreviewConfig, type WidgetViewConfig} from "../config/Config.ts";
import {ContactHeader} from "../../components/ContactHeader.tsx";
import {StaticContactForm} from "../ssr/StaticContactForm.tsx";

export function StaticContact({config}: {config: WidgetViewConfig}) {
    const t = createTranslator(config.translations);
    return (
        <>
            <ContactHeader config={config.data} t={t} />
            <StaticContactForm config={config.data} t={t} />
            <noscript>{t("Enable JavaScript to complete verification and send your message.")}</noscript>
        </>
    );
}

export function WidgetView({contract}: {contract: unknown}) {
    return <StaticContact config={readPreviewConfig(contract)} />;
}
