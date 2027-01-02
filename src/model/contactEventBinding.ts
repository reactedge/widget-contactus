import {bindVisit} from "../activity/Model/Observability.ts";
import {WIDGET_ID} from "../bootstrap/config/Config.ts";

export function bindContactEvents(
    form: HTMLFormElement,
    onVisit: () => void,
    onCategory: (location: Pick<Location, "search">) => void,
) {
    const host = form.closest(`.reactedge-${WIDGET_ID}`)?.parentElement;
    const refreshCategory = () => onCategory(form.ownerDocument.location);

    function handleCategory(event: Event) {
        if (event.target === host) refreshCategory();
    }

    const unbindVisit = bindVisit(host, "form-seen", onVisit);
    host?.addEventListener("category-seen", handleCategory);
    host?.addEventListener("category-filled", handleCategory);
    refreshCategory();

    return () => {
        unbindVisit();
        host?.removeEventListener("category-seen", handleCategory);
        host?.removeEventListener("category-filled", handleCategory);
    };
}
