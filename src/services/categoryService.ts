import type {WidgetViewConfig} from "../bootstrap/config/Config.ts";

export function readCategory(
    categories: WidgetViewConfig["data"]["categories"],
    search = globalThis.location?.search,
): string | undefined {
    const value = new URLSearchParams(search).get("category");
    if (!value) return;
    return categories.find(category => category.value === value)?.value;
}
