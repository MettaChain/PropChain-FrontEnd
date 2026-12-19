# Analytics and Error-Reporting Privacy Notes

This document records the browser-side analytics and error-reporting data
flows found in the application source. Deployments should review it alongside
their privacy notice, consent requirements, service-provider terms, and data
retention settings. The data sent can change when event payloads or reporting
integrations change.

## Analytics

`src/lib/analyticsInit.ts` can load the Google `gtag.js` script from
`www.googletagmanager.com` when `NEXT_PUBLIC_GA_MEASUREMENT_ID` is set and
`initAnalytics()` is called. No call site for `initAnalytics()` is currently
present in the application, so the app does not initialize that script by
itself. UI event producers may still write events to `window.dataLayer`; an
event is not sent to Google unless a tag script is initialized by the
application or deployment.

When a Google tag is active, its standard page and browser context is subject
to Google's configuration and policies. The application event payloads found
in source are:

| Event area | Application-provided fields |
| --- | --- |
| Investment form | Public property ID, token price, annual yield percentage, payment-method count, a coarse investment amount band (`under_1k`, `1k_5k`, `5k_25k`, `25k_plus`), preset/input source, selected payment method, and validation field names. The exact amount typed is not included. |
| Property filters | Selected property types, blockchains, bedroom/bathroom counts, and statuses; whether filters were reset; and whether price/ROI ranges were narrowed. Free-text search and location values are intentionally omitted. |
| Property gallery | Property name, image count/index, navigation direction, and interaction method (click, keyboard, or swipe). Property names are public listing data in the current flow but should not contain personal data. |
| Property map | Number of properties plotted. |

`NEXT_PUBLIC_ANALYTICS_ENABLED` is documented in `.env.example`, but the
analytics initializer does not currently check that flag. Do not treat it as a
reliable consent or opt-out control. Do not enable a tag or inject one through
deployment configuration until the applicable consent and disclosure
requirements have been reviewed.

## Error reporting

In production, `src/utils/errorReporting.ts` sends reports for errors marked
`shouldReport` to the same-origin `POST /api/errors` endpoint. The payload
includes an error ID, category, severity, message, timestamp, browser
user-agent, the current page URL, a generated session ID, and available error
context, technical details, and stack text. The implementation applies
`redactSecrets` to context, technical details, and stack text; this does not
guarantee removal of personal or sensitive information. The URL and message
are not redacted by that helper.

The API route logs selected report fields and forwards the complete report to
the server-configured `ERROR_REPORTING_ENDPOINT`; it may send an
`Authorization` bearer token from `ERROR_REPORTING_API_KEY`. The example
configuration points to an analytics service, but the actual recipient,
region, access controls, and retention are determined by the deployment.
Reports are sent only in production and when `shouldReport` is true in the
current client service. `NEXT_PUBLIC_ERROR_REPORTING_ENABLED` is documented
as a feature flag but is not checked by that service or the API route, so it
must not be relied on as an opt-out control.

`NEXT_PUBLIC_SENTRY_DSN` is also present in the configuration and referenced
by `initAnalytics()`. That optional code attempts to beacon a message and
stack to `/api/error-report`, while the implemented route is `/api/errors`.
There is no Sentry SDK dependency or matching `/api/error-report` route in
this repository. Treat this as an unverified, currently non-functional
integration; do not describe it as an active Sentry reporting destination.

## Privacy and security considerations

- Review the event fields and error payloads before adding new fields. Never
  include wallet secrets, authentication tokens, exact investment amounts,
  search text, or user-entered personal data.
- Error context, URL query strings, stack traces, and messages can contain
  user data even after secret redaction. Avoid placing sensitive values there
  and configure the receiving service with least-privilege access and
  appropriate retention.
- The server-side error endpoint must use a trusted HTTPS destination. Keep
  its bearer token server-side and out of `NEXT_PUBLIC_*` variables.
- Review vendor terms, data residency, retention, access, and consent
  requirements before configuring any third-party recipient or injecting
  tags at deployment time.

## Verification

### Source and automated checks

- Review `src/lib/analyticsInit.ts` and search for `initAnalytics()` call
  sites before enabling a Google tag.
- Review the event producers in `src/components/forms/InvestmentForm.tsx`,
  `src/components/forms/SearchFilterForm.tsx`,
  `src/components/property/ImageGallery.tsx`, and
  `src/components/property/PropertyMapView.tsx` when changing telemetry.
- Exercise the error path with a controlled non-production receiver and
  confirm the posted JSON contains only the reviewed fields. Never use real
  user data for this check.

### Manual deployment review

1. With no analytics tag configured, inspect the browser Network panel and
   confirm no request is sent to Google Analytics or Google Tag Manager.
2. Before configuring a tag, inspect each emitted `dataLayer` event and
   compare its fields with the table above. Verify no free-text query or
   location value is present.
3. In a controlled deployment, submit a synthetic report to `/api/errors`.
   Confirm it reaches only the approved `ERROR_REPORTING_ENDPOINT`, inspect
   redaction and server logs, and verify the configured retention/access
   policy.
4. Confirm the application privacy notice and consent behavior match the
   actual deployment configuration.
