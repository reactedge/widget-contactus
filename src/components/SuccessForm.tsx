import {useTranslationState} from "../state/Translation/useTranslationState.ts";

export function SuccessForm() {
    const {t} = useTranslationState();
    return (
        <div className="contact contact--success">
            <h2 className="contact__title">{t("Thank you")}</h2>
            <p className="contact__success">
                {t("Your message has been sent. We’ll get back to you shortly.")}
            </p>
        </div>
    );
}