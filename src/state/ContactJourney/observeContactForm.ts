import {WIDGET_ID} from "../../bootstrap/config/Config.ts";

function visible(form: HTMLFormElement) {
    if (document.hidden) return false;
    return form.checkVisibility?.({opacityProperty: true, visibilityProperty: true})
        ?? getComputedStyle(form).visibility === "visible";
}

export function observeContactForm(form: HTMLFormElement, visit: () => void) {
    // Both the runtime element and the npm container own the React root.
    const host = form.closest(`.reactedge-${WIDGET_ID}`)?.parentElement;
    if (!host || typeof IntersectionObserver === "undefined") return;

    const controller = new AbortController();
    const {signal} = controller;
    let consented = false;
    let intersecting = false;
    const observer = new IntersectionObserver(entries => {
        intersecting = (entries.at(-1)?.intersectionRatio ?? 0) > 0;
        checkVisibility();
    }, {threshold: [0, 0.0001]});
    const styles = new MutationObserver(checkVisibility);

    function cleanup() {
        controller.abort();
        observer.disconnect();
        styles.disconnect();
    }

    function checkVisibility() {
        if (signal.aborted || !consented || !intersecting || !visible(form)) return;
        cleanup();
        visit();
    }

    function consent(event: Event) {
        if (event.target !== host) return;
        consented = true;
        host?.removeEventListener("form-seen", consent);
        document.addEventListener("visibilitychange", checkVisibility, {signal});

        // Visibility and opacity can change without changing the intersection.
        for (let node: HTMLElement | null = form; node; node = node.parentElement) {
            styles.observe(node, {attributeFilter: ["style", "class", "hidden"]});
        }
        checkVisibility();
    }

    observer.observe(form);
    host.addEventListener("form-seen", consent, {signal});
    return cleanup;
}
