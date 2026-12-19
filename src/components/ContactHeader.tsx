import type {WidgetConfig} from "../domain/contact.types.ts";

type Props = {
    config: Pick<WidgetConfig, "title" | "intro">;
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
