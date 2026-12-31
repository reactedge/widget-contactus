import type {WidgetViewConfig} from "../bootstrap/config/Config.ts";

export function readCategory(
    location: Pick<Location, "search">,
    categories: WidgetViewConfig["data"]["categories"],
): string | undefined {
    const value = new URLSearchParams(location.search).get("category");
    if (!value) return;
    return categories.find(category => category.value === value)?.value;
}
