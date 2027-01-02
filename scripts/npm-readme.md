# @reactedge/contactus

Use with an existing ReactEdge Next.js adapter installation. Next.js supplies
React and React DOM. The adapter loads the named `Widget` export.

This example targets the Café French Club store layout. Preserve its existing
`index.js` entry, which imports `./widget.js` and passes `hydrate: false` because
the static preview differs from the interactive markup. Do not overwrite that entry.

Install the tarball with `pnpm add ./reactedge-contactus-<version>.tgz`.
Before starting Next.js or building the app, run this from the frontend
in a Node ESM preparation script with STORE_NAME set to your store name.

```js
import { copyFile, access } from "node:fs/promises";
import { createRequire } from "node:module";
const resolve = createRequire(import.meta.url).resolve;
const store = process.env.STORE_NAME;
if (!store || !/^[a-zA-Z0-9_-]+$/.test(store)) throw new Error("Set STORE_NAME");
const dir = `../reactedge/${store}/release/source/contactus`;
await access(dir + "/index.js");
await copyFile(resolve("@reactedge/contactus"), dir + "/widget.js");
await copyFile(resolve("@reactedge/contactus/styles.css"), dir + "/widget-contactus.css");
```

Use the matching store manifest, contract and SSR output. Keep the existing
adapter CSS publishing step and ContactUs component. Installation runs no scripts.

## Building from the platform checkout

Run `mise run widget-package -- contactus` from the platform root to build and check the package. Alternatively, from `widgets/contactus`, run `npm run test:package` to build in `dist/npm`
and check the exports and npm file list. Run `npm pack ./dist/npm`
to create the tarball. The source project remains private.

## Forms and runtime

Both `contactus` and `become_tutor` use the same bundle. Keep each form’s
manifest and static preview in the host store. The interactive entry is client-only.
Use the adapter ContactUs component for the Turnstile target and pass the
Cloudflare site key through the existing runtime. The host contact service
must verify tokens server-side. Never include a secret in the frontend.

## Observability and analytics

The contract defaults to `"observability": {"enabled": true}` and
`"analytics": {"enabled": false}`. Set each independently. Once the form is visible
and the visitor consents to the enabled channels, dispatch the shared
`new Event("feature-seen")` directly on the mounted container. This one signal
activates the enabled channels. On withdrawal, reload without the signal.

For a Contact API mounted at `/api/contact`, set `data.endpoint` to
`/api/contact/send/message` and `runtime.integrations.contactusApi.journeyUrl`
to `/api/contact/events/contact`. Observability adds `correlationId` and
`submissionId` to the enquiry URL and posts `feature-seen`, `feature-complete`
and `feature-failed` to the journey URL.

Analytics events `form_start` and `form_submit` carry `form_id: "contactus"`
and stay in `window.dataLayer` unless the host forwards them to GA4.

## Server rendering

Import `WidgetComponent` from `@reactedge/contactus/ssr` for initial HTML. See `ssr.d.ts` for props. This entry does not mount a React root or load external services. The preview keeps form controls disabled until the interactive form mounts.

## Typed imports

Use the named `Widget` export from `@reactedge/contactus` for mounting and `WidgetComponent` from `@reactedge/contactus/ssr` for the preview. Both entries include TypeScript declarations. Build from the platform checkout with the shared npm package preset.
