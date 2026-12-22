import type {WidgetViewConfig} from "../bootstrap/config/Config.ts";

type Props = {
    config: Pick<WidgetViewConfig["data"], "title" | "intro">;
};

export function ContactHeader({
        config,
    }: Props) {

    if (!config.title && !config.intro) return null;

    return (
        <header className="intro">
            {config.title && <h2 data-contact-title>{config.title}</h2>}
            {config.intro && <p>{config.intro}</p>}
        </header>
    );
}
