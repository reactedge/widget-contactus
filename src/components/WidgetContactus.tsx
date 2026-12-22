import {createTranslator, verificationUnavailable} from "../lib/translate.ts";
import {useState} from "react";
import {useContactController} from "../controller/useContactController.ts";
import {SuccessForm} from "./SuccessForm.tsx";
import {ContactForm} from "./ContactForm.tsx";
import {Turnstile} from "../security/Turnstile.tsx";
import type {ResolvedWidgetConfig} from "../bootstrap/config/Config.ts";
import {ContactHeader} from "./ContactHeader.tsx";

type Props = {
    config: ResolvedWidgetConfig;
};

export function WidgetContactus({ config }: Props) {
    const t = createTranslator(config.translations);
    const {values, update, submit, status} = useContactController(config.data.endpoint, config.data.fields);
    const [token, setToken] = useState<string | null>(null);
    const [category, setCategory] = useState("");
    const sending = status === "loading";
    const disabled = sending || !token;

    if (status === "success") return <SuccessForm t={t} />;

    function sendEnquiry() {
        if (disabled) return;
        setToken(null);
        void submit({category, turnstileToken: token, origin: window.location.hostname});
    }

    return (
        <>
            <ContactHeader config={config.data} t={t} />
            <ContactForm
                t={t}
                config={config.data}
                state={{values, category, disabled, status}}
                actions={{onChange: update, onCategoryChange: setCategory, onSubmit: sendEnquiry}}
            />
            {!sending && (
                <Turnstile
                    unavailableMessage={t(verificationUnavailable)}
                    siteKey={config.integrations.cloudflare.siteKey}
                    containerId="contactus-turnstile"
                    onToken={setToken}
                />
            )}
        </>
    );
}
