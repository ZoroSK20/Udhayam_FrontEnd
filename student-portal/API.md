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

Use JSON over HTTP with cookie-based sessions. The frontend includes credentials. For a separate API origin, allow the exact frontend origin, credentials, GET, POST, PUT, DELETE and JSON preflight requests. Handle session expiry with 401. Validate request origins and protect state changes against CSRF on the server. Do not cache personalized responses across users.

## Events and schedule

| Request | Expected result |
| --- | --- |
| GET /events | Array of all published events. Guests can browse. Return eligibility for the current user when signed in. |
| GET /me/registrations | Array of current registration states for the authenticated student only, one per event. |
| POST /registrations | JSON with eventId for a free solo event. Return JSON or 204. The frontend reloads registrations before showing success. |
| Team registration | Use the team room routes [below](#team-rooms). Only solo events use the standard registration route. |
| GET /passes | Array of pass offers for the current student. |
| POST /checkout | JSON with passId or with eventId for a solo event. Return a JSON object containing checkoutUrl. |
| POST /checkout/upgrade | Upgrade an existing pass using the target passId and the current fromTier. Return checkoutUrl. |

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
- Set registrationOpen explicitly to true to accept registrations. A remaining count of zero or a start time in the past also closes the action. Omit remaining for unknown capacity. For legacy events without eventPasses, set requiresPass to true only when this student still needs an eligible pass. The backend must enforce eligibility, opening times, capacity, team membership and price.
- All amounts use integer INR paise. Omitted feePaise means free. Return the actual fee for this student after pass benefits.
- GET /me/registrations returns objects such as `{"eventId":"event-42","status":"confirmed"}`. Only confirmed entries appear in the schedule, dashboard counts, registration list and PDF. Pending and cancelled entries are excluded. Return the current state, not a history of transitions. For a confirmed event absent from the public catalogue, include its full data in the registration's event field with the matching ID. An unresolved confirmed ID surfaces a retry state instead of an incomplete schedule.
- The frontend paginates locally. Return complete arrays. Change the mapping in src/data.js or src/api.js for different field names, status values, pagination or response envelopes.

## Accounts and payment

- GET /me returns 401 for guests. Continue with Google then navigates to GET /auth/google. Complete OAuth on the backend and redirect to the frontend root with a session cookie. POST /auth/logout ends the session and returns 204.
- GET /me returns id, profileComplete (boolean), name and the profile fields. When profileComplete is false the portal requests a profile. PUT /me accepts name, mobile (10 digit string), college, department, year (e.g. First year), registerNumber and termsAccepted on initial registration. Return the full updated GET /me object.
- Optional fields on GET /me are pass (see below), teams (see Team rooms below), payments (name, amountPaise, status), notifications (title, message) and certificates (name, url). Only return authorized data. Supply certificate links on the frontend origin or a trusted configured HTTPS origin.
- GET /passes supplies catalogue offers with id, tier, name, description, pricePaise and available (boolean). Only available offers can be purchased. Keep personal QR data out of the catalogue.
- Checkout must calculate charges server-side and protect against duplicate submissions. Verify the gateway result on the backend, update the pass or registration, and redirect to the frontend root. A redirect alone never activates a pass or confirms an event. Return pending while awaiting confirmation. Use 409 for a conflict and 422 for invalid input.
- Check the registration terms and privacy text against your institution's policies before going live.

## Upgrading a pass

The portal orders tiers **Silver → Gold → Heroic**. Silver holders can upgrade directly to either higher tier. Gold holders can upgrade to Heroic. A pending pass or a pass without an issued QR cannot start an upgrade.

1. On `GET /passes`, return the offers available to this student. For upgrades, include `upgradePricePaise` as the additional amount due after applying the current pass credit. An integer zero is a free upgrade. A null quote or `available: false` hides the offer. If the field is absent, the portal displays “Price at checkout” and the payment page must present the final price for approval. The portal never substitutes the full catalogue price for an upgrade quote.
2. After review, the portal reloads `GET /me` and `GET /passes` and checks the account, current tier, target, availability and prices. An upgrade sends e.g. `{"passId":"gold-2027","fromTier":"white"}` to `POST /checkout/upgrade`. The target ID comes from the offer. The source uses the existing colour key. The request contains no payment amount or QR token.
3. On the server, derive ownership from the signed-in session. Recheck the source tier, active pass, pending payments, target rank, eligibility and amount. Reject stale or duplicate requests with 409. Never allow a second pass purchase through the ordinary checkout while a pass is held. Return `{"checkoutUrl":"..."}` for the verified upgrade and require confirmation of the final charge there.
4. While processing, keep the existing active pass and QR on `GET /me`, adding `pass.upgradePending: true`. This blocks repeat upgrades and gives the student a status refresh. A failure or cancellation clears the pending flag and keeps the old pass. After payment verification, atomically replace the tier, invalidate the old token and issue a fresh QR token. Return the updated account on the next fetch. Preserve registrations and team membership.

Local **Try demo** starts with Silver. Its example upgrade differences are ₹200 per step and ₹400 for Silver to Heroic. It never opens a checkout or issues a credential. Reset demo pass changes only the local tier. Reloading or exiting clears the demo session.

## Personal admission QR

The dashboard and My pass use the same optional `pass` field on the authenticated `GET /me` response. Return one current pass per student. Use `null` when no pass is held. The same tier names apply to offers and issued passes.

| Printed design | Tier | Existing colour key |
| --- | --- | --- |
| Heroic Pass | `heroic` | `red` |
| Gold Pass | `gold` | `black` |
| Silver Pass | `silver` | `white` |

Example of the pass field while issuance is pending

```json
{
  "pass": {
    "tier": "heroic",
    "status": "pending",
    "qrPayload": null
  }
}
```

- After verifying payment, issue a **unique opaque token for that student and pass** on the server. Store its association with the student, tier and validity. Enforce uniqueness across all issued passes. Return the token string as `pass.qrPayload` and set `pass.status` to `active`. Keep the token short for easier scanning. Reuse it on subsequent reads until the pass is replaced or revoked.
- The browser encodes that exact string locally in the right stub and the enlarged QR. It never creates a credential from a name, ID or tier. For compatibility an omitted status with a nonempty payload is treated as active. A pending or missing payload leaves the slot clear and offers a refresh. For revoked or expired passes return `pass: null` and invalidate the old token on the server.
- Return `Cache-Control: private, no-store` for account responses. The entry scanner must submit the scanned token to the backend to verify ownership, validity and event eligibility. The frontend cannot verify admission or enforce global uniqueness.

Run `npm run check` for the test suite and production build. The build checks local asset references, including the pass designs, and reports the deployable size in bytes and MB.

Reject overlapping bookings with HTTP 409 when registering or starting checkout, and recheck atomically before confirmation. Return endsAt for accurate overlap checks. A booking may begin at the exact end of another.

## Team rooms

These are frontend integration contracts. The senior developer's service must authorize every action and own persistent teams, payments, registrations, attendance and pass issuance. Route names follow the supplied flow. Field names, room deletion and entry lookup are proposed here because the diagram did not specify them. See `src/team-client.js`, `src/team-policy.js`, `src/data.js` and `src/portal.js` for the adapters.

### Event and pass data

Add the following fields to a team event in `GET /events`. All counts include the leader.

```json
{
  "team": true,
  "paymentMode": "LEADER",
  "category": "Sports",
  "minTeamMembers": 2,
  "maxTeamMembers": 12,
  "eventPasses": [{"passId": "sports-27"}]
}
```

- Only Sports with LEADER payment mode allows a member to join without a personal pass. The leader needs an eligible pass even when the event list is empty. Use INDIVIDUAL for personal payment (also the default). A team using this mode still has a leader, approvals and a final roster. A solo event uses `team: false`.
- Provide the event's accepted pass product IDs in eventPasses, as IDs or objects with passId. Leave this list empty and requiresPass false for unrestricted events. remaining is available registrations (team slots for team events). Return zero when closed for capacity. Omit deleted events or set deleted true. Send valid startsAt and endsAt timestamps with zone for accurate overlap checks.
- Alongside tier and QR payload in the personal pass, include passId (product ID), status ("active" required), validFrom and validUntil (ISO timestamps with timezone, inclusive when supplied). A personal pass may be event-scoped via eventId. Do not put a team-issued pass in the personal pass field. Omit date bounds only for unbounded validity. The server checks the current time and all applicable restrictions on every mutation, regardless of client clock.
- Code invitations use `/?event=EVENT_ID&join=ROOM_CODE`. Generate unique uppercase codes with 3 to 64 letters, digits, underscores or hyphens. The app removes the parameters from the address bar and asks for explicit submission. Only when leaving for OAuth is the invitation stored in this tab for up to 15 minutes. Return to the same tab after Google sign-in. Invitations are not proof of membership or payment.

### Account room snapshot

Return the authenticated student's pending, accepted and completed rooms in `GET /me` under teams. Example for a leader before approval:

```json
{
  "teams": [{
    "id": "room-27",
    "eventId": "ball-27",
    "name": "KIT Eagles",
    "college": "KIT",
    "code": "UDY-42B7",
    "role": "leader",
    "status": "open",
    "teamMemberCount": 6,
    "members": [
      {"id": "u1", "name": "Leader", "department": "EEE", "year": "Third year", "passVerified": true}
    ],
    "requests": [
      {"requestId": "req-1", "id": "u2", "name": "Player", "department": "CSE", "year": "First year"}
    ]
  }]
}
```

Use stable participant IDs, leader first. Keep member order consistent across reads. Role is leader, member or pending. Status is open or completed. Include teamMemberCount for sports as the declared roster limit. Compute passVerified from current eligibility for the leader and all personally funded members and requests. Omit personal details the viewer should not see. Only leaders need codes and pending request lists. On rejection remove the pending room from the applicant's account and notify them. The team screen checks for changed account data every 20 seconds while visible and idle. It also provides manual refresh.

### Mutation routes

Successful writes return JSON or 204 and must be reflected on the next reads. The app rechecks account, event, and schedule before writing, then reads the updated status. A required payment at direct registration or finalization may return `{"checkoutUrl":"..."}` instead. Apply existing checkout origin and payment verification rules. No client request sets a price, paid flag, identity of the acting student, or QR credential.

| Method and path under /api | Body |
| --- | --- |
| POST /team-rooms | eventId, name, college, leader, rulesAccepted. For leader-paid sports include teamMemberCount, petTeacher and optional division. |
| POST /team-rooms/join | eventId, code, college, participant, rulesAccepted. This is a pending request. |
| POST /team-rooms/requests | eventId, roomId, requestId, action (accept or reject), expectedMemberId for accept. |
| POST /team-rooms/finalize | eventId, roomId, expectedMemberIds in roster order. Reject stale snapshots. |
| POST /sports/register | eventId, name, college, petTeacher, teamMemberCount, people (leader first), optional division, rulesAccepted. |
| DELETE /team-rooms/{roomId} | No body. Leader only, with explicit confirmation in the UI. |
| POST /team-rooms/entry | eventId and roomId. Read-only lookup for the authenticated student, never an attendance write. |

A leader, participant or item in people has name, department, registerNumber and year. Verify identities and college records against server data. Link direct sports participants by validated roster identity. Enforce sports invitation, division and college rules on the server. Each final participant must receive a confirmed record in `GET /me/registrations` before the schedule changes. Publish notifications via `GET /me`.

### Server invariants

- On create, join, accept and finalize recheck the event state, available capacity, role, unique team membership per event, overlapping registrations across categories and every applicable pass. Use transactions and uniqueness constraints so concurrent approvals cannot create duplicates or oversubscribe slots. Reject repeated mutation attempts safely.
- Personal payment mode links each student's own pass to the room and event. Never issue a team_leader pass in this mode. For a leader-paid sports room, recheck the leader and reserve one event-scoped team_leader slot per accepted participant including the leader. Direct registration creates all N slots atomically. Cap active slots at min(teamMemberCount, maxTeamMembers).
- Finalization locks the roster, clears pending requests, and atomically registers all members or none. Enforce the minimum team size, valid payment, event and participant capacity again. Team deletion cancels associated registrations, revokes delegated passes and unlinks personal passes without cancelling purchases.
- Use 401 for expired sessions, 403 for permission/pass failures, 409 for conflicts, 422 for invalid fields. The UI recognizes a JSON code field such as ROOM_FULL, PASS_REQUIRED, PASS_EXPIRED, INVALID_CODE, ALREADY_IN_TEAM, TIME_CONFLICT, EVENT_FULL or ENTRY_DENIED. See reasons in team-policy.js for the full list.

### Sports entry and gate verification

Example response to the entry lookup:

```json
{"entries":[{"roomId":"room-27","eventId":"ball-27","type":"team_leader","status":"active","eligible":true,"slot":2,"name":"Player","code":"SERVER-PASS-CODE","bandQr":"SERVER-BAND-TOKEN"}]}
```

Supply only authorized pass codes and optional band QR tokens. Never use legacy EntryQR JSON here. Include validity dates when bounded. Slot is the 1-based position among active room passes ordered by ascending ID, computed before filtering for the current student. Restrict members to their own entry. Direct roster leaders may receive delegated entries for participants they manage only if authorized.

At scan time independently verify the pass token, current registration, active and non-deleted Sports event, matching room and event IDs, completed room, payment mode, validity and rank within the cap. Reject wrong-event, over-limit, deleted, inactive or legacy credentials. For personal-pass entry use the student's own code and reject delegated passes. Only the gate service can authorize entry or mark attendance.

### Local practice

Use Try demo, Explore events, Technical, Project Expo (EEE), Register and Create team room. Switch to Student 2 in Registrations > My teams, select the room invitation and send the request. Switch to Student 1 to approve and finalize. Check both schedules. Student 3 starts without a pass. Try this student in a Sports room to test the exemption. Bio Hunt requires demo Gold or Heroic. Sports also offers Register full roster. In the demo, DEMO2 through DEMO16 identify other local students. The 16 test identities cover the largest example roster. Everything stays in memory in one tab. Reload or exit to reset. No WhatsApp invitations, working gate credentials or payments are produced in demo mode.

## Cloudflare payment-free preview

Build the portal with `PUBLIC_FREE_PREVIEW=true npm run build` for the isolated preview. Use the student-portal subdirectory as the working directory. This opt-in frontend always uses same-origin /api. It hides anonymous browsing, local test identities, phone collection, payment history and checkout. Leave the flag unset for the normal backend.

The preview needs its own server and storage. GET /api/auth/google returns a Google web client ID and a short-lived, cookie-bound nonce. The browser renders Google's official button and POSTs the returned credential to /api/auth/google. The server must verify signature, issuer, audience, nonce, expiry and identity before setting the session cookie. GET /api/me must return 401 for signed-out visitors. All other student requests, including event reads, require an authenticated session. POST /api/passes/activate accepts passId and fromTier and issues a free preview pass or upgrade. No preview token authorizes festival entry. Never connect this version to the festival's payment or gate service.
