# Blueprint: paid templates with Razorpay

Last updated: 2026-12-27. Written for an AI coding agent. Follow it in order. If the code or a provider's docs disagree with this file, stop and tell the owner.

Read the "Project rules" in [ISSUES.md](ISSUES.md) first. Nothing here is built yet.

## 1. Decisions

| Topic | Decision |
|---|---|
| Gateway | **Razorpay Standard Checkout** |
| Backend | One **Cloudflare Worker**. No database, no accounts, no webhooks in v1 |
| Product | All paid templates for 30 days |
| Price | ₹49 = `4900` paise (owner may change) |
| Free | Template index `0` (Minimal Zen) |
| Paid | Template indexes `1`–`9` |

Why Razorpay: 2% + GST on the fee (about ₹1.16 on ₹49), no setup or annual fee, simple docs. Cashfree (1.95%) is the backup. Instamojo costs several times more per small sale. Rates and offers change: the owner should confirm them at signup.

**Accepted limitation:** template code runs in the browser, so a technical user can bypass the lock. The server checks stop fake or reused *payments*, not edited JavaScript. Do not claim otherwise.

Fix template fields (ISSUES.md #2) before selling.

## 2. Owner tasks (an agent cannot do these)

1. Create the Razorpay account, complete KYC, turn on **automatic capture**.
2. Generate **Test** keys first. Later, Live keys.
3. Create a Cloudflare account and run `npx wrangler login`.
4. Set secrets with `npx wrangler secret put NAME` (inside `worker/`).
5. Approve price, refund policy and contact details.

**Never paste secrets into chat, code, `wrangler.toml` or git.**

## 3. Files

```
worker/wrangler.toml      new
worker/index.js           new: the API
worker/.dev.vars          local test secrets, NEVER committed
js/config.js              new: WORKER_URL, PRICE_LABEL (public values only)
js/payment.js             new: checkout, unlock state, restore
js/export.js              edit: gate in handleDownload()
script.js                 edit: locks, preview watermark, paywall dialog
index.html                edit: dialog, copy changes
styles/clarity.css        edit: lock badge, watermark, dialog
js/ui-copy.js             edit: strings in en, hi, gu, mr
tests/payment.test.mjs    new
tests/worker.test.mjs     new
.gitignore                add: .dev.vars*  .env*  .wrangler
```

**Do the `.gitignore` edit first.** GitHub Pages publishes repo files.

## 4. Flow

```
Download on a paid template, not unlocked
  → paywall dialog → Pay
  → Worker POST /create-order      (server sets the price)
  → save orderId in localStorage
  → Razorpay Checkout
  → Worker POST /verify            (signature + fetch payment)
  → Worker returns a signed token → save → show "Download" button
```

## 5. Worker

### Config

`worker/wrangler.toml`
```toml
name = "biodata-pay"
main = "index.js"
compatibility_date = "2026-12-01"

[vars]
ALLOWED_ORIGINS = "https://biodata-pro.in"
PRICE_PAISE = "4900"
ACCESS_DAYS = "30"

[[ratelimits]]
name = "LIMITER"
namespace_id = "1001"
  [ratelimits.simple]
  limit = 10
  period = 60
```

Secrets: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `TOKEN_SECRET` (32+ random bytes, different from the Razorpay secret).

Rate limiting needs Wrangler 4.36.0+. It is approximate and per location. Free-plan availability was not confirmed in the docs: if deploy rejects it, tell the owner and use a Cloudflare WAF rule instead.

For local testing put the three secrets in `worker/.dev.vars`, plus `ALLOWED_ORIGINS=http://127.0.0.1:4173`.

### Endpoints (all `POST`, JSON)

| Path | Body | Does |
|---|---|---|
| `/create-order` | `{}` | Creates a Razorpay order. Returns `{orderId, amount, keyId}` |
| `/verify` | `{orderId, paymentId, signature}` | Checks signature, then `checkPayment` |
| `/order-status` | `{orderId}` | Recovers a payment if the page reloaded |
| `/status` | `{token}` | Checks token, then `checkPayment` again (catches refunds) |
| `/restore` | `{paymentId, contact}` | `checkPayment` + last 10 digits of contact must match |

Success response from the last four: `{token, exp}`. `exp` is in Unix seconds.

### Security rules (all required)

- [ ] Amount and product come from the server. Ignore any amount from the browser.
- [ ] Validate IDs before putting them in a URL: `^pay_[A-Za-z0-9]{10,30}$`, `^order_[A-Za-z0-9]{10,30}$`.
- [ ] Reject bodies over 2 KB, non-JSON, and other methods.
- [ ] CORS: echo only origins in `ALLOWED_ORIGINS`, and reject other origins with 403. CORS is not authentication; keep all other checks.
- [ ] Apply `env.LIMITER.limit({ key: ip + path })` to every endpoint (`ip` = `CF-Connecting-IP`).
- [ ] Compare signatures in constant time.
- [ ] Unlock only when status is `captured`, amount and currency match, `amount_refunded` is `0`, and the order has `notes.product = "biodata-templates-30d"`.
- [ ] Expiry = payment `created_at` + 30 days, so restoring never extends access.
- [ ] Return generic errors. Never return Razorpay responses or log contact, email or secrets.
- [ ] Send no biodata to the Worker or Razorpay. Do not prefill checkout from the form.

### Core code

Use this as written; add routing, CORS and validation around it.

```js
const PRODUCT = 'biodata-templates-30d';
const enc = new TextEncoder();

async function hmacHex(secret, message) {
    const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const bytes = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(message)));
    return [...bytes].map(b => b.toString(16).padStart(2, '0')).join('');
}

function safeEqual(a, b) {
    if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return diff === 0;
}

async function razorpay(env, path, body) {
    const response = await fetch(`https://api.razorpay.com/v1${path}`, {
        method: body ? 'POST' : 'GET',
        headers: {
            Authorization: 'Basic ' + btoa(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`),
            'Content-Type': 'application/json'
        },
        body: body && JSON.stringify(body)
    });
    if (!response.ok) throw new Error('RAZORPAY_' + response.status);
    return response.json();
}

const createOrder = env => razorpay(env, '/orders', {
    amount: Number(env.PRICE_PAISE), currency: 'INR',
    receipt: crypto.randomUUID(),           // max 40 chars, unique
    notes: { product: PRODUCT }
});

// Single source of truth for "is this person entitled?"
async function checkPayment(env, paymentId) {
    const payment = await razorpay(env, `/payments/${paymentId}`);
    if (payment.status === 'authorized') return { pending: true };   // auto-capture not finished
    if (payment.status !== 'captured' || payment.amount !== Number(env.PRICE_PAISE) ||
        payment.currency !== 'INR' || payment.amount_refunded !== 0 || !payment.order_id) return null;
    const order = await razorpay(env, `/orders/${payment.order_id}`);
    if (order.notes?.product !== PRODUCT) return null;
    const exp = payment.created_at + Number(env.ACCESS_DAYS) * 86400;
    if (exp <= Date.now() / 1000) return null;
    const data = `${paymentId}.${exp}`;
    return { token: `${data}.${await hmacHex(env.TOKEN_SECRET, data)}`, exp, payment };
}

// /verify
const expected = await hmacHex(env.RAZORPAY_KEY_SECRET, `${orderId}|${paymentId}`);
// reject unless safeEqual(expected, signature); then checkPayment and require payment.order_id === orderId

// /status
const [pid, exp, mac] = String(token).split('.');
// reject unless safeEqual(await hmacHex(env.TOKEN_SECRET, `${pid}.${exp}`), mac), then checkPayment(env, pid)
```

`/order-status`: `GET /orders/{id}/payments`, take the item with `status === 'captured'`, then `checkPayment`.

**Never send the `payment` object to the browser.** It contains contact details.

Responses: `200 {token, exp}`, `202 {pending:true}`, `403` not entitled, `400` bad input, `429` rate limited, `502` Razorpay failure.

Price changes: old payments fail the amount check. Before changing the price, change the code to accept both amounts for 30 days.

## 6. Frontend

### `js/payment.js`
- `isUnlocked(templateIndex)`: **synchronous**. True if index is `0`, or `localStorage.biodataUnlock.exp` is in the future. It must be synchronous because `window.open` for printing needs the original tap.
- `buy()`: `/create-order` → save `biodataPendingOrder` → load `https://checkout.razorpay.com/v1/checkout.js` on demand → open:
  ```js
  const checkout = new Razorpay({
      key: keyId, order_id: orderId, amount, currency: 'INR', name: 'biodata-pro',
      description: 'All templates for 30 days',
      handler: response => verify(response),   // razorpay_payment_id, razorpay_signature
      modal: { ondismiss: () => resetPayButton() }
  });
  checkout.on('payment.failed', () => showRetryMessage());
  checkout.open();
  ```
  Send `/verify` the `orderId` from `/create-order`, not the one in the response. Do not set `callback_url`.
- On `202`, retry a few times with a delay.
- On page load: if `biodataPendingOrder` exists, call `/order-status` (mobile UPI apps can reload the tab). Remove it after success or after 1 day.
- On page load: if unlocked, call `/status` in the background. Remove the unlock only on `403`. Keep it on network errors.
- `restore(paymentId, contact)`: calls `/restore`.
- Disable the Pay button while a request is running.
- Must not import `export.js` (avoids a circular import).

### Gate (`js/export.js`, `handleDownload`)
After the contact validation and before `activeJob = createJob()`:
```js
if (!isUnlocked(store.state.templateIndex)) {
    document.dispatchEvent(new CustomEvent('biodata:paywall'));
    return 'locked';
}
```
`script.js` listens and opens the dialog. **Do not start the download automatically after payment** (popup blockers). Show "Payment successful" with a Download button.

### UI
- Lock badge on templates 1–9 in all three pickers; "Free" on template 0.
- On a locked template, add class `locked-preview` to `#inlinePaper` and `#biodataPaper` (in `renderPreview`) with a large repeating "PREVIEW" overlay. Do not add it inside `renderTemplateInto`, or it will appear in paid PDFs.
- Hide `.locked-preview` in `@media print`.
- Paywall dialog: price, "30 days, all templates, one-time, no auto-renewal", Pay, Restore purchase (payment ID + phone used to pay), use-free-template, links to terms and refund policy.
- Close the preview dialog before opening Razorpay Checkout, so the two do not stack.
- "Clear my data" must keep `biodataUnlock`.

## 7. Copy and legal (ship in the same release)

- `index.html`: update every "free" / "no payment" / "no hidden charges or premium locks" claim, including JSON-LD `offers.price` and FAQ answers. Visible FAQ and JSON-LD must match. Search: `free`, `premium locks`, `"price"`.
- Also check `js/ui-copy.js` and `js/localization.js` for "free" in all four languages.
- Add `terms.html`, `refund.html`, `contact.html`, `pricing.html`; link them in the footer; add to the sitemap and `serve-static.mjs` allowlist. Razorpay usually requires these for activation: confirm in the dashboard. The owner must approve the wording.
- `privacy.html`: state that Razorpay processes payments and collects contact details, and that the Worker receives only payment IDs and the restore phone number.

## 8. Testing

**Automated**
- `tests/worker.test.mjs`: import the Worker, stub `globalThis.fetch`, call `worker.fetch(request, env)` with a fake `LIMITER`. Cover: valid payment; bad signature; wrong amount; refunded; not captured; wrong product note; expired; malformed ID; bad origin; rate limited; tampered token; restore with wrong phone.
- `tests/payment.test.mjs`: free template downloads; paid template shows paywall; unlocked template downloads; preview watermark present when locked and absent from the export.
- Existing export tests use paid templates. Seed a future `biodataUnlock` in them.
- No real keys or real network payments in tests.

**Manual, Test mode**
- Success and failure payments (cards: Visa `4100 2800 0000 1007`, any future date, any CVV; UPI IDs `success@razorpay` / `failure@razorpay`, verify these in Razorpay docs).
- Close checkout without paying.
- Android and iPhone UPI flow, including a tab reload.
- Refund a payment → unlock disappears on next load.
- Restore in a different browser.

## 9. Release

1. `cd worker && npx wrangler deploy` with **test** secrets. Put its URL in `js/config.js`.
2. Run all tests and the manual list.
3. Owner swaps in Live keys, then makes one real ₹49 payment and refunds it.
4. Publish frontend and legal pages together.
5. Add `gtag` events `begin_checkout` and `purchase` (amount only).

**Rollback:** make `isUnlocked` return `true`. All templates become free again; refund anyone affected.

**Later, only if needed:** webhooks (verify `X-Razorpay-Signature` on the raw body, deduplicate by `x-razorpay-event-id`), a database, or serving paid templates from the Worker.

## References
- https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps/
- https://razorpay.com/docs/api/orders/create.md
- https://razorpay.com/docs/api/payments/fetch-with-id.md
- https://razorpay.com/docs/payments/payments/test-card-details.md
- https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/
- https://developers.cloudflare.com/workers/configuration/secrets/
