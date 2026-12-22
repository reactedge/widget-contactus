import type {Translator} from "../lib/translate.ts";

export function SuccessForm({t}: {t: Translator}) {
    return (
        <div className="contact contact--success">
            <h2 className="contact__title">{t("Thank you")}</h2>
            <p className="contact__success">
                {t("Your message has been sent. We’ll get back to you shortly.")}
            </p>
        </div>
    );
}