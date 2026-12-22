import {useEffect, useState} from "react";
import {createTranslator, verificationUnavailable} from "../lib/translate.ts";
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
        const preview = readPreviewConfig(contract);
        const t = createTranslator(preview.translations);
        return (
            <>
                <StaticContact config={preview} />
                <p role="alert">{t(verificationUnavailable)}</p>
            </>
        );
    }

    return bootReady ? <WidgetContactus config={config} /> : <StaticContact config={config} />;
}
