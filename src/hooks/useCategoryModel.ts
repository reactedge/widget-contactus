import {useCallback, useState} from "react";
import type {WidgetViewConfig} from "../bootstrap/config/Config.ts";
import {readCategory} from "../services/categoryService.ts";

export function useCategoryModel(categories: WidgetViewConfig["data"]["categories"]) {
    const [suggested, setSuggested] = useState("");
    const [manual, select] = useState<string>();

    const suggest = useCallback((location: Pick<Location, "search">) => {
        const value = readCategory(location, categories);
        if (value !== undefined) setSuggested(value);
    }, [categories]);

    // Clearing the selector is an explicit choice, represented by an empty string.
    return {value: manual ?? suggested, select, suggest};
}
