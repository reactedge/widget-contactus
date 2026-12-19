import {useState} from "react";
import {useContactController} from "../controller/useContactController.ts";
import {SuccessForm} from "./SuccessForm.tsx";
import {ContactForm} from "./ContactForm.tsx";
import {Turnstile} from "../security/Turnstile.tsx";
import type {WidgetConfig} from "../domain/contact.types.ts";
import {useSystemState} from "../state/System/useSystemState.ts";
import {ContactHeader} from "./ContactHeader.tsx";

type Props = {
    config: WidgetConfig;
    bootstrap?: unknown;
};

export function WidgetContactus({ config }: Props) {
    const {values, update, submit, status} = useContactController(config.endpoint || "", config.fields);
    const [token, setToken] = useState<string | null>(null);
    const [category, setCategory] = useState("");
    const {cloudflareKey, isTurnstileEnabled} = useSystemState();
    const enabled = isTurnstileEnabled();
    const sending = status === "loading";
    const disabled = sending || !enabled || !token;

    if (status === "success") return <SuccessForm />;

    function sendEnquiry() {
        if (disabled) return;
        setToken(null);
        void submit({category, turnstileToken: token, origin: window.location.hostname});
    }

    return (
        <>
            <ContactHeader config={config} />
            <ContactForm
                config={config}
                state={{values, category, disabled, status}}
                actions={{onChange: update, onCategoryChange: setCategory, onSubmit: sendEnquiry}}
            />
            {!enabled && <p role="alert">Verification is unavailable. Please try again later.</p>}
            {enabled && !sending && (
                <Turnstile
                    siteKey={cloudflareKey}
                    containerId="contactus-turnstile"
                    onToken={setToken}
                />
            )}
        </>
    );
}
