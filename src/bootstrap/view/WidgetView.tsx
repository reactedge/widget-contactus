import {TranslationStateProvider} from "../../state/Translation/TranslationStateProvider.tsx";
import {useTranslationState} from "../../state/Translation/useTranslationState.ts";
import {readPreviewConfig, type WidgetViewConfig} from "../config/Config.ts";
import {ContactHeader} from "../../components/ContactHeader.tsx";
import {StaticContactForm} from "../ssr/StaticContactForm.tsx";

export function StaticContact({config}: {config: WidgetViewConfig}) {
    const {t} = useTranslationState();
    return (
        <>
            <ContactHeader config={config.data} />
            <StaticContactForm config={config.data} />
            <noscript>{t("Enable JavaScript to complete verification and send your message.")}</noscript>
        </>
    );
}

export function WidgetView({contract}: {contract: unknown}) {
    const config = readPreviewConfig(contract);
    return (
        <TranslationStateProvider translations={config.translations}>
            <StaticContact config={config} />
        </TranslationStateProvider>
    );
}
