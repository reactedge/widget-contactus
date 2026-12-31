import {WIDGET_ID, type WidgetViewConfig} from "../bootstrap/config/Config.ts";

type FieldConfig = {
    name: string;
};

export function buildInitialValues(fields: FieldConfig[]) {
    return fields.reduce<Record<string, string>>((acc, field) => {
        acc[field.name] = '';
        return acc;
    }, {});
}

export function bindCategory(
    form: HTMLFormElement,
    categories: WidgetViewConfig["data"]["categories"],
    select: (value: string) => void,
) {
    if (!categories.length) return;
    const host = form.closest(`.reactedge-${WIDGET_ID}`)?.parentElement;

    function checkCategory(event?: Event) {
        if (event && event.target !== host) return;
        const value = new URLSearchParams(form.ownerDocument.location.search).get("category");
        if (value && categories.some(category => category.value === value)) select(value);
    }

    host?.addEventListener("category-seen", checkCategory);
    host?.addEventListener("category-filled", checkCategory);
    checkCategory();
    return () => {
        host?.removeEventListener("category-seen", checkCategory);
        host?.removeEventListener("category-filled", checkCategory);
    };
}
