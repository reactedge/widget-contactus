import {WIDGET_ID} from "../../bootstrap/config/Config.ts";

type Milestone = "form-visited" | "form-started" | "form-submitted";
type JourneyEvent = {event: Milestone; correlationId: string; sequence: number};

async function sendEvent(url: string, event: JourneyEvent) {
    await fetch(url, {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify(event),
        credentials: "omit",
        referrerPolicy: "no-referrer",
        keepalive: true,
    });
}

export function createContactJourney(journeyUrl: string | undefined) {
    let correlationId: string | undefined;
    let submissionId: string | undefined;
    let sequence = 0;
    let started = false;

    function report(event: Milestone) {
        if (!journeyUrl || !correlationId) return;
        void sendEvent(journeyUrl, {event, correlationId, sequence: ++sequence}).catch(() => {
            // Analytics outages must never block or retry the enquiry.
        });
    }

    function visit() {
        if (!journeyUrl || correlationId) return;
        correlationId = globalThis.crypto?.randomUUID?.();
        report("form-visited");
    }

    function bind(form: HTMLFormElement | null) {
        if (!form || !journeyUrl) return;
        const host = form.closest(`.reactedge-${WIDGET_ID}`)?.parentElement;
        if (!host) return;
        const onSeen = (event: Event) => {
            if (event.target === host) visit();
        };
        host.addEventListener("form-seen", onSeen);
        return () => host.removeEventListener("form-seen", onSeen);
    }

    function edit() {
        submissionId = undefined;
        if (!correlationId || started) return;
        started = true;
        report("form-started");
    }

    function submissionUrl(endpoint: string, base: string) {
        if (!correlationId) return endpoint;
        const url = new URL(endpoint, base);
        submissionId ??= crypto.randomUUID();
        url.searchParams.set("correlationId", correlationId);
        url.searchParams.set("submissionId", submissionId);
        report("form-submitted");
        return url.href;
    }

    return {bind, visit, edit, submissionUrl};
}
