import {useEffect, useState} from "react";
import {TranslationStateProvider} from "../state/Translation/TranslationStateProvider.tsx";
import {VerificationUnavailable} from "../security/VerificationUnavailable.tsx";
import {readPreviewConfig, readWidgetConfig} from "./config/Config.ts";
import {VerificationConfigError} from "./config/ConfigSchemaRuntime.ts";
import {StaticContact} from "./view/WidgetView.tsx";
import {WidgetContactus} from "../components/WidgetContactus.tsx";
import {useActivityContext} from "../activity/Context/useActivityContext.ts";

type Props = {
    contract: unknown;
    bootstrap: unknown;
    runtime: unknown;
};

export default function WidgetWrapper({contract, bootstrap, runtime}: Props) {
    const activity = useActivityContext();
    const [bootReady, setBootReady] = useState(false);

    useEffect(() => {
        const frame = requestAnimationFrame(() => setBootReady(true));
        return () => cancelAnimationFrame(frame);
    }, []);

    let config;
    try {
        config = readWidgetConfig(contract, runtime, bootstrap, activity);
    } catch (error) {
        if (!(error instanceof VerificationConfigError)) throw error;
        config = readPreviewConfig(contract);
    }

    return (
        <TranslationStateProvider translations={config.translations}>
            {bootReady && config.integrations ? <WidgetContactus config={config} /> : <StaticContact config={config} />}
            {!config.integrations && <VerificationUnavailable />}
        </TranslationStateProvider>
    );
}
