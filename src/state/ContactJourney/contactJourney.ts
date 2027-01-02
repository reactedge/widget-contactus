import {createAnalytics} from "../../activity/Model/Analytics.ts";
import {createObservability} from "../../activity/Model/Observability.ts";
import {WIDGET_ID} from "../../bootstrap/config/Config.ts";

export function createContactJourney(journeyUrl: string | undefined, analyticsEnabled = false) {
    const observability = createObservability(journeyUrl, "submissionId");
    const analytics = createAnalytics(analyticsEnabled, {form_id: WIDGET_ID});

    function visit() {
        observability.visit();
        analytics.visit();
    }

    function edit() {
        observability.resetOperation();
        analytics.publishOnce("form_start");
    }

    function submissionUrl(endpoint: string, base: string) {
        analytics.publish("form_submit");
        return observability.prepareRequest(endpoint, base);
    }

    return {visit, edit, submissionUrl, complete: observability.complete, failed: observability.failed};
}
