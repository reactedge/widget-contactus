import {WIDGET_ID} from "../bootstrap/config/Config.ts";

export function bindContactEvents(
    form: HTMLFormElement,
    onVisit: () => void,
    onCategory: (location: Pick<Location, "search">) => void,
) {
    const host = form.closest(`.reactedge-${WIDGET_ID}`)?.parentElement;
    const refreshCategory = () => onCategory(form.ownerDocument.location);

    function handleFormSeen(event: Event) {
        if (event.target === host) onVisit();
    }

    function handleCategory(event: Event) {
        if (event.target === host) refreshCategory();
    }

    host?.addEventListener("form-seen", handleFormSeen);
    host?.addEventListener("category-seen", handleCategory);
    host?.addEventListener("category-filled", handleCategory);
    refreshCategory();

    return () => {
        host?.removeEventListener("form-seen", handleFormSeen);
        host?.removeEventListener("category-seen", handleCategory);
        host?.removeEventListener("category-filled", handleCategory);
    };
}
