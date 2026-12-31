import {useCallback, useMemo, useState} from "react";
import type {WidgetViewConfig} from "../bootstrap/config/Config.ts";
import {createContactJourney} from "../state/ContactJourney/contactJourney.ts";
import {readCategory} from "../services/categoryService.ts";
import {bindContactEvents} from "../model/contactEventBinding.ts";
import {buildInitialValues} from "../lib/form.ts";
import {useActivityContext} from "../activity/Context/useActivityContext.ts";

type ControllerStatus = "idle" | "loading" | "success" | "error";

export function useContactController(
    {endpoint, fields, categories}: WidgetViewConfig["data"],
    journeyUrl: string | undefined,
) {
    const [values, setValues] = useState<Record<string, string>>(
        () => buildInitialValues(fields)
    );
    const [category, setCategory] = useState(() =>
        typeof window === "undefined" ? "" : readCategory(window.location, categories) ?? ""
    );
    const activity = useActivityContext();
    const journey = useMemo(() => createContactJourney(journeyUrl), [journeyUrl]);
    const [status, setStatus] = useState<ControllerStatus>("idle");

    const formRef = useCallback((form: HTMLFormElement | null) => {
        if (!form) return;
        return bindContactEvents(form, journey.visit);
    }, [journey]);

    const update = (name: string, value: string) => {
        journey.edit();
        setValues((v) => ({
            ...v,
            [name]: value,
        }));
    };

    const updateCategory = (value: string) => {
        journey.edit();
        setCategory(value);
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
