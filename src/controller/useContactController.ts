import {useCallback, useMemo, useState} from "react";
import type {WidgetViewConfig} from "../bootstrap/config/Config.ts";
import {createContactJourney} from "../state/ContactJourney/contactJourney.ts";
import {bindCategory, buildInitialValues} from "../lib/form.ts";
import {useActivityContext} from "../activity/Context/useActivityContext.ts";

type ControllerStatus = "idle" | "loading" | "success" | "error";

export function useContactController(
    {endpoint, fields, categories}: WidgetViewConfig["data"],
    journeyUrl: string | undefined,
) {
    const [values, setValues] = useState<Record<string, string>>(
        () => buildInitialValues(fields)
    );
    const [suggestedCategory, setSuggestedCategory] = useState("");
    const [manualCategory, setManualCategory] = useState<string>();
    const category = manualCategory ?? suggestedCategory;
    const activity = useActivityContext();
    const journey = useMemo(() => createContactJourney(journeyUrl), [journeyUrl]);
    const [status, setStatus] = useState<ControllerStatus>("idle");

    const formRef = useCallback((form: HTMLFormElement | null) => {
        if (!form) return;
        const unbindJourney = journey.bind(form);
        const unbindCategory = bindCategory(form, categories, setSuggestedCategory);
        return () => {
            unbindJourney?.();
            unbindCategory?.();
        };
    }, [journey, categories]);

    const update = (name: string, value: string) => {
        journey.edit();
        setValues((v) => ({
            ...v,
            [name]: value,
        }));
    };

    const updateCategory = (value: string) => {
        journey.edit();
        setManualCategory(value);
    };

    const submit = async (extra: Record<string, unknown> = {}) => {
        setStatus("loading");

        activity.log('submit', 'Submit Form');

        try {
            const res = await fetch(journey.submissionUrl(endpoint, document.baseURI), {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    fields: values,
                    category,
                    ...extra,
                }),
            });

            if (!res.ok) throw new Error("Enquiry submission failed");

            setStatus("success");
        } catch {
            activity.log('submit', 'API error', null , 'error');
            setStatus("error");
        }
    };

    return {
        values,
        update,
        submit,
        status,
        formRef,
        category: {value: category, update: updateCategory},
    };
}
