import {useTranslationState} from "../state/Translation/useTranslationState.ts";
import type {WidgetViewConfig} from "../bootstrap/config/Config.ts";

type Props = {
    config: Pick<WidgetViewConfig["data"], "title" | "intro">;
};

export function ContactHeader({config}: Props) {
    const {t} = useTranslationState();
    if (!config.title && !config.intro) return null;

    return (
        <header className="intro">
            {config.title && <h2 data-contact-title>{t(config.title)}</h2>}
            {config.intro && <p>{t(config.intro)}</p>}
        </header>
    );
}
