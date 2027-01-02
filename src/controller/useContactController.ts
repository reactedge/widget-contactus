import {useCallback, useMemo, useState} from "react";
import type {ResolvedWidgetConfig} from "../bootstrap/config/Config.ts";
import {createContactJourney} from "../state/ContactJourney/contactJourney.ts";
import {useCategoryModel} from "../hooks/useCategoryModel.ts";
import {bindContactEvents} from "../model/contactEventBinding.ts";
import {buildInitialValues} from "../lib/form.ts";
import {useActivityContext} from "../activity/Context/useActivityContext.ts";

type ControllerStatus = "idle" | "loading" | "success" | "error";

export function useContactController({data, integrations, analytics}: ResolvedWidgetConfig) {
    const {endpoint, fields, categories} = data;
    const journeyUrl = integrations.contactusApi?.journeyUrl;
    const [values, setValues] = useState<Record<string, string>>(
        () => buildInitialValues(fields)
    );
    const {value: category, select, suggest} = useCategoryModel(categories);
    const activity = useActivityContext();
    const journey = useMemo(() => createContactJourney(journeyUrl, analytics.enabled), [journeyUrl, analytics.enabled]);
    const [status, setStatus] = useState<ControllerStatus>("idle");

    const formRef = useCallback((form: HTMLFormElement | null) => {
        if (!form) return;
        return bindContactEvents(form, journey.visit, suggest);
    }, [journey, suggest]);

    const update = (name: string, value: string) => {
        journey.edit();
        setValues((v) => ({
            ...v,
            [name]: value,
        }));
    };

    const updateCategory = (value: string) => {
        journey.edit();
        select(value);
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

            journey.complete();
            setStatus("success");
        } catch {
            journey.failed();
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
