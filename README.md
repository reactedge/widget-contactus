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

## Observability and analytics

Set either, both or neither option in the public contract. These are the defaults
for existing contracts.

```json
{
  "observability": {"enabled": true},
  "analytics": {"enabled": false}
}
```

Both channels wait for the host to confirm visibility and consent. Dispatch
`form-seen` on the mounted instance once the interactive form is visible and
the visitor has consented to the enabled channels.

```js
document.querySelector("contactus-widget").dispatchEvent(new Event("form-seen"));
```

On withdrawal, reload or remount without sending the signal. Enquiries still
work when tracking is off or unavailable.

### Observability

Provide a dedicated `integrations.contactusApi.journeyUrl` in the host runtime,
such as `/events/contact`. Without it the widget omits observation requests
and tracking IDs. The receiver must accept these events before rollout.
Older Contact API versions that only accept `form-visited`, `form-started`
and `form-submitted` will reject them.

| Event | When the widget posts it |
| --- | --- |
| `feature-seen` | Once on the first `form-seen`. |
| `feature-complete` | The enquiry endpoint returns a 2xx response. |
| `feature-failed` | The request fails or returns a non-2xx response. |

Each POST contains only `{event, correlationId, sequence}`, starting at sequence 1.
The enquiry URL carries `correlationId` and `submissionId`. Unchanged retries
reuse both IDs. Editing an enquiry renews only its submission ID. The Contact API
owns `api-received` and `email-accepted`. HTTP success cannot confirm inbox delivery.

### Analytics

Enable analytics independently of the journey URL. Configure the host tag
manager to forward `window.dataLayer` events to GA4. The widget pushes
`{event: "form_start", form_id: "contactus"}` once on the first manual edit or
category change and `{event: "form_submit", form_id: "contactus"}` on each
valid, verified send attempt. Automatic category selection does not count.
The widget omits enquiry values, verification tokens and tracking IDs from these
events. Avoid counting the same interactions through automatic form tracking.
