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
    const {values, update, submit, status, formRef, onEdit} = useContactController(
        config.data, config.integrations.contactusApi?.journeyUrl,
    );
    const [token, setToken] = useState<string | null>(null);
    const sending = status === "loading";
    const disabled = sending || !token;

    if (status === "success") return <SuccessForm />;

    function sendEnquiry(category: string) {
        if (disabled) return;
        setToken(null);
        void submit({category, turnstileToken: token, origin: window.location.hostname});
    }

    return (
        <>
            <ContactHeader config={config.data} />
            <ContactForm
                config={config.data}
                formRef={formRef}
                state={{values, disabled, status}}
                actions={{onChange: update, onEdit, onSubmit: sendEnquiry}}
            />
            {!sending && (
                <Turnstile
                    siteKey={config.integrations.cloudflare.siteKey}
                    containerId="contactus-turnstile"
                    onToken={setToken}
                />
            )}
        </>
    );
}
