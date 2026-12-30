# Udhayam frontend integration

This is a proposed HTTP contract. Astro builds the app shell. The browser loads live data on navigation, refresh and return to the tab when a search or dialog is not in progress.

Local development and production both use the configured backend for accounts, events, registrations and passes. The development server on localhost also offers a guest view with in-memory event registration through **Try demo**. Demo times are illustrative. Registrations clear on reload or exit and never reach the backend.

## Connect the frontend

Run `npm install` and `npm run dev` to serve http://localhost:4321/. By default the frontend calls the same origin under `/api`. Route that prefix to the backend, or set the following in a local `.env` and restart Astro. Rebuild for production after changing these settings.

```dotenv
PUBLIC_API_BASE_URL=http://localhost:8080/api
PUBLIC_CHECKOUT_ORIGINS=https://checkout.example.org
```

Replace the example origin with the payment provider's exact HTTPS origin. Multiple origins are comma-separated. Same-origin checkout and certificate links are also supported. Public environment variables are included in the client build. Keep provider credentials on the server.

Use JSON over HTTP with cookie-based sessions. The frontend includes credentials. For a separate API origin, allow the exact frontend origin, credentials, GET, POST, PUT and JSON preflight requests. Handle session expiry with 401. Validate request origins and protect state changes against CSRF on the server. Do not cache personalized responses across users.

## Events and schedule

| Request | Expected result |
| --- | --- |
| GET /events | Array of all published events. Guests can browse. Return eligibility for the current user when signed in. |
| GET /me/registrations | Array of current registration states for the authenticated student only, one per event. |
| POST /registrations | JSON with eventId and optional teamId for a free event. Return JSON or 204. The frontend reloads registrations before showing success. |
| POST /teams | JSON with eventId plus name to create or code to join. Return JSON or 204. Update the teams in GET /me. |
| GET /passes | Array of pass offers for the current student. |
| POST /checkout | JSON with passId or with eventId and optional teamId. Return a JSON object containing checkoutUrl. |

Example event object for GET /events

```json
{
  "id": "event-42",
  "name": "Design Jam",
  "category": "Technical",
  "venue": "Hall A",
  "startsAt": "2027-02-20T09:35:00+05:30",
  "endsAt": "2027-02-20T10:50:00+05:30",
  "description": "Individual design challenge",
  "team": false,
  "registrationOpen": true,
  "requiresPass": false,
  "remaining": 24,
  "feePaise": 15000
}
```

- Required fields are id, name, category, venue and startsAt. Use stable string IDs. Integer IDs are normalized to strings. Use ISO timestamps with Z or an explicit UTC offset. The frontend renders in Asia/Kolkata, groups by local start date, and displays the end date for overnight events. Omit endsAt if unknown. There is no assumed duration.
- Set registrationOpen explicitly to true to accept registrations. A remaining count of zero or a start time in the past also closes the action. Omit remaining for unknown capacity. Set requiresPass to true only when this student still needs an eligible pass. The backend must enforce eligibility, opening times, capacity, team membership and price.
- All amounts use integer INR paise. Omitted feePaise means free. Return the actual fee for this student after pass benefits.
- GET /me/registrations returns objects such as `{"eventId":"event-42","status":"confirmed"}`. Only confirmed entries appear in the schedule, dashboard counts, registration list and PDF. Pending and cancelled entries are excluded. Return the current state, not a history of transitions. For a confirmed event absent from the public catalogue, include its full data in the registration's event field with the matching ID. An unresolved confirmed ID surfaces a retry state instead of an incomplete schedule.
- The frontend paginates locally. Return complete arrays. Change the mapping in src/data.js or src/api.js for different field names, status values, pagination or response envelopes.

## Accounts and payment

- GET /me returns 401 for guests. Continue with Google then navigates to GET /auth/google. Complete OAuth on the backend and redirect to the frontend root with a session cookie. POST /auth/logout ends the session and returns 204.
- GET /me returns id, profileComplete (boolean), name and the profile fields. When profileComplete is false the portal requests a profile. PUT /me accepts name, mobile (10 digit string), college, department, year (e.g. First year), registerNumber and termsAccepted on initial registration. Return the full updated GET /me object.
- Optional fields on GET /me are pass (an active object with tier, name and qrPayload or null), teams (id, eventId, name, code), payments (name, amountPaise, status), notifications (title, message) and certificates (name, url). Only return authorized data. Supply certificate links on the frontend origin or a trusted configured HTTPS origin.
- Pass offers have id, tier (black, red or white), name, description, pricePaise and available (boolean). White uses General Pass artwork, red uses Premium Pass and black uses VIP Pass. Only available offers can be purchased. QR codes are rendered exclusively from the server-issued qrPayload.
- Checkout must calculate charges server-side and protect against duplicate submissions. Verify the gateway result on the backend, update the pass or registration, and redirect to the frontend root. A redirect alone never activates a pass or confirms an event. Return pending while awaiting confirmation. Use 409 for a conflict and 422 for invalid input.
- Check the registration terms and privacy text against your institution's policies before going live.

Run `node --test` for data checks and `npm run build` for the deployment build.

Reject overlapping bookings with HTTP 409 when registering or starting checkout, and recheck atomically before confirmation. Return endsAt for accurate overlap checks. A booking may begin at the exact end of another.
