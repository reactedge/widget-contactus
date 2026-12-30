import {useMemo, useState} from "react";
import {createContactJourney} from "../state/ContactJourney/contactJourney.ts";
import {buildInitialValues} from "../lib/form.ts";
import {useActivityContext} from "../activity/Context/useActivityContext.ts";

type ControllerStatus = "idle" | "loading" | "success" | "error";

export function useContactController(
    endpoint: string,
    fields: { name: string }[],
    journeyUrl: string | undefined,
) {
    const [values, setValues] = useState<Record<string, string>>(
        () => buildInitialValues(fields)
    );
    const [category, setCategory] = useState("");
    const activity = useActivityContext();
    const journey = useMemo(() => createContactJourney(journeyUrl), [journeyUrl]);
    const [status, setStatus] = useState<ControllerStatus>("idle");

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
        formRef: journey.bind,
        category: {value: category, update: updateCategory},
    };
}
