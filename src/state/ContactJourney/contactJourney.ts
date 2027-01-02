import {createObservability} from "../../activity/Model/Observability.ts";
import {WIDGET_ID} from "../../bootstrap/config/Config.ts";

type FormEvent = {event: "form_start" | "form_submit"; form_id: string};

function publish(event: FormEvent["event"]) {
    try {
        const host = window as Window & {dataLayer?: FormEvent[]};
        (host.dataLayer ??= []).push({event, form_id: WIDGET_ID});
    } catch {
        // A broken host tag must never interrupt editing or submission.
    }
}

export function createContactJourney(journeyUrl: string | undefined, analyticsEnabled = false) {
    const observability = createObservability(journeyUrl);
    let analyticsActive = false;
    let started = false;

    function visit() {
        observability.visit();
        analyticsActive = analyticsEnabled;
    }

    function edit() {
        observability.resetSubmission();
        if (!analyticsActive || started) return;
        started = true;
        publish("form_start");
    }

    function submissionUrl(endpoint: string, base: string) {
        if (analyticsActive) publish("form_submit");
        return observability.submissionUrl(endpoint, base);
    }

    return {visit, edit, submissionUrl, complete: observability.complete, failed: observability.failed};
}
