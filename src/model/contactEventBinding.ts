import {WIDGET_ID} from "../bootstrap/config/Config.ts";

export function bindContactEvents(form: HTMLFormElement, onVisit: () => void) {
    const host = form.closest(`.reactedge-${WIDGET_ID}`)?.parentElement;

    function handleFormSeen(event: Event) {
        if (event.target === host) onVisit();
    }

    host?.addEventListener("form-seen", handleFormSeen);
    return () => host?.removeEventListener("form-seen", handleFormSeen);
}
