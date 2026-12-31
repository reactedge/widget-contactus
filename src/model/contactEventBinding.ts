import {WIDGET_ID} from "../bootstrap/config/Config.ts";

export function bindContactEvents(
    form: HTMLFormElement,
    onVisit: () => void,
    onCategory: (location: Pick<Location, "search">) => void,
) {
    const host = form.closest(`.reactedge-${WIDGET_ID}`)?.parentElement;
    const refreshCategory = () => onCategory(form.ownerDocument.location);

    function handleEvent(event: Event) {
        if (event.target !== host) return;
        if (event.type === "form-seen") onVisit();
        else refreshCategory();
    }

    const signals = ["form-seen", "category-seen", "category-filled"];
    for (const signal of signals) host?.addEventListener(signal, handleEvent);
    refreshCategory();
    return () => {
        for (const signal of signals) host?.removeEventListener(signal, handleEvent);
    };
}
