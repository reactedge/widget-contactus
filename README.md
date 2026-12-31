# Contactus widget

The Contactus widget sends form submissions from the browser to an endpoint operated by the host application. The host validates the submission and accepts it for delivery.

## Preview and browser configuration

Declare `"integration": {"requires": ["cloudflare"]}` in the public contract. SSR and the npm preview render a disabled form from this contract alone.

For browser submission, provide a non-empty `integrations.cloudflare.siteKey` in the host runtime and a container with `id="contactus-turnstile"` on the host page. Missing or invalid verification configuration leaves the form disabled with an alert.

## Preselect an enquiry reason

Link to the form with `?category=quote` to select the option whose configured
value is `quote`. When the interactive form mounts, it checks the first decoded
`category` parameter against `data.categories[].value` using an exact,
case-sensitive match. Missing, empty or unknown values leave the selection alone.

After updating the URL, the host can dispatch either `category-seen` or
`category-filled` directly on the widget's mount container to repeat the check.
Neither event needs a payload. A visitor's own choice, including clearing the
selection, takes precedence. Automatic selection never starts journey tracking.

For example, after changing the URL, notify the mounted Contactus instance
that should refresh its selection.

```js
const host = document.querySelector("contactus-widget");
host.dispatchEvent(new Event("category-seen"));
```

The form listens only for events sent directly to its host. It removes the
listeners when the form unmounts, including after a successful submission.

## Configure the endpoint

Set `data.endpoint` in the widget contract to the URL that accepts submissions. A root-relative URL such as `/api/contact/send` resolves against the page hosting the widget. The bundled [default contract](public/default.json) uses `/wp-json/contact/v1/send`. Both paths use the same payload. For an endpoint on a different origin, configure it to allow the host page's origin and the JSON `POST` through CORS, including the `OPTIONS` preflight.

Match the API's accepted field names and category values to `data.fields` and `data.categories` in the widget contract. The default form requires `name`, `email`, and `message`.

## Request

The widget sends `POST` with `Content-Type: application/json`. The JSON object contains all four properties below.

| Property | Type | Value |
| --- | --- | --- |
| `fields` | `Record<string, string>` | Keys are the configured `data.fields[].name` values. Each value is a string. Blank fields are sent as `""`. |
| `category` | `string` | The selected `data.categories[].value`, or `""` when no category is selected. |
| `turnstileToken` | `string` | The widget requires a Turnstile token before submission. |
| `origin` | `string` | The browser's `window.location.hostname`, such as `www.example.com`. It contains the page hostname only and is untrusted client input. |

```json
{
  "fields": {
    "name": "Jane Smith",
    "email": "jane@example.com",
    "message": "Do you offer evening lessons?"
  },
  "category": "availability",
  "turnstileToken": "<token from Cloudflare Turnstile>",
  "origin": "www.example.com"
}
```

## Host validation and delivery

- Validate the JSON shape, required fields, field values, and any selected category on the server using the form configuration the host serves.
- Verify the submitted token server-side using Cloudflare Turnstile Siteverify and reject missing or invalid tokens. Keep the Turnstile secret and mail credentials on the server.
- Send or queue the submission through the host's delivery integration before returning success. Use server-side configuration for routing and recipient selection.

## Response

Any `2xx` response displays the widget's success state. Return `204 No Content` after accepting the submission, or `202 Accepted` if it was queued. The widget ignores the response body and uses the HTTP status as confirmation that the host accepted the submission.

Return a non-`2xx` status when the host cannot accept the submission. For example, use `400 Bad Request` for invalid input, `403 Forbidden` for rejected Turnstile verification, or `503 Service Unavailable` if delivery is temporarily unavailable. The widget enters its error state on a non-`2xx` response or a failed request. It does not read error messages from the response body.

## Optional Grafana journey

For a local Python Contact API with an empty service prefix, set `data.endpoint`
to `http://127.0.0.1:8001/send/message`. If the service only handles enquiries,
omit `integrations.contactusApi`. Even when the host sends `form-seen`, the
widget then sends the original enquiry URL and body without analytics requests
or tracking IDs.

Contactus follows ListenIntent's JSON format and keeps the two services independent.
The game's `/v1/listenintent/journey` route accepts only game events. Contactus
never reads `listenintentApi`. Configure a separate receiver that accepts
`form-visited`, `form-started` and `form-submitted`. It can have a different
origin from the enquiry endpoint.

For example, when the [Contact API journey route](https://github.com/reactedge/py-api-contact/blob/877868ecb18b32d9334b76b9b65ce7850ea0e015/JOURNEY.md)
is available locally, add this entry alongside `cloudflare` in the runtime's
`integrations` object.

```json
{
  "contactusApi": {"journeyUrl": "http://127.0.0.1:8001/events/contact"}
}
```

Allow the exact browser origin in the API consumer settings. For example, a widget
at `http://localhost:5173` needs a `localhost` consumer with that origin and
matching Turnstile settings. Use HTTPS in production or a root-relative path.

The host determines visibility and checks analytics consent. Once the interactive
form has mounted and both conditions hold, dispatch `form-seen` directly on the
widget host (the mount container for npm).

```js
document.querySelector("contactus-widget").dispatchEvent(new Event("form-seen"));
```

The widget trusts the first host signal for each mount. Until then, edits and
submissions work without tracking. On consent withdrawal, reload or remount
without sending the signal. Analytics requests run independently of delivery.

| Grafana step | Source | When to count it |
| --- | --- | --- |
| `form-visited` | Widget | Once on the first `form-seen` from the host. |
| `form-started` | Widget | Once on the first field edit or category change. Focus alone does not count. |
| `form-submitted` | Widget | Each attempt to send an enquiry after form validation and Turnstile verification. |
| `api-received` | Contact API | The API receives a tracked enquiry POST, before validation. |
| `email-accepted` | Contact API | Brevo responds with HTTP 201 and the API records `contact.email.accepted`. Inbox delivery remains unknown. |

The widget posts only `{event, correlationId, sequence}` to `integrations.contactusApi.journeyUrl`. Sequence numbers start at 1. Keep field values, categories and verification tokens out of telemetry.

The enquiry URL carries `correlationId` and `submissionId` as query parameters. An unchanged retry keeps both IDs. Count distinct journey IDs per step for the funnel so retries do not inflate conversion. Without consent, omit both IDs and send no journey events.

Joining the five steps requires the enquiry service to associate the supplied
IDs with its own traces. A service that generates an independent correlation ID
can still process enquiries, but its receipt and acceptance events cannot be
joined to the browser journey by that ID.

With the Contact API journey route, filter exported OpenTelemetry span events
in Grafana by the five names above.
Group by `contact.journey.origin` and `contact.journey.id` across traces.
Use `contact.journey.sequence` on browser events for ordering and
`contact.submission.id` on submission spans to identify retries. Editing an
enquiry after an attempt gives the next attempt a fresh submission ID.
