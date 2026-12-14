# Quickstart

Send your first message in four steps: get a key, connect a channel, send, and check the
status.

The examples use `$KV_BASE_URL` for the API host and `$KV_API_KEY` for your key. See
[Environments](/api/environments) for the value of `$KV_BASE_URL`.

```bash
export KV_BASE_URL=http://localhost:8085   # local dev; your KeenVector contact gives you the hosted one
export KV_API_KEY=kv_live_...
```

## 1. Get an API key

You need to be a **business admin** in the console.

1. Open the console's **API keys** page at `/developer` (see
   [Developer pages in the console](/api/#developer-pages-in-the-console)).
2. Click **Create key**.
3. Optionally enter a **Name** that says where the key is used, for example
   "Order service (production)", and click **Create key**.
4. Copy the key from **Copy your new key** and store it in your server's secret manager,
   then click **Done**.

The full key is shown only this once. Only its hash is stored, so a lost key cannot be
recovered: create a new one. See [Authentication](/api/authentication).

::: details Running the platform locally?
You can also mint a key from the command line against your local auth-service:

```bash
# from the core-engine repo
go run ./deploy/local/issuekey -tenant <tenant-uuid> -addr localhost:9091
```
:::

## 2. Connect a channel

Pick one of these.

**WhatsApp.** You need your own WhatsApp Business Account on Meta. Connect it in the
console under **Integrations**, or with your API key:

```bash
curl -X POST "$KV_BASE_URL/whatsapp/connections" \
  -H "Authorization: Bearer $KV_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "waba_id": "<your WABA id>",
    "phone_number_id": "<your phone number id>",
    "access_token": "<Meta access token>"
  }'
```

A `201` returns the connection. Details are in [WhatsApp](/api/channels/whatsapp).

**Email.** In the console, open **Email domains**, add your domain, publish the DNS
record it shows, and wait for it to verify. Mail goes out from `no-reply@<your domain>`.
Details are in [Email](/api/channels/email).

## 3. Send a message

```bash
curl -X POST "$KV_BASE_URL/v1/messages" \
  -H "Authorization: Bearer $KV_API_KEY" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: order-4471-shipped" \
  -d '{
    "channel": "whatsapp",
    "to": "919876543210",
    "body": "Hi! Your order #4471 has shipped."
  }'
```

For email, set `"channel": "email"`, use an email address in `to`, and add a `subject`
(it is required for email):

```json
{ "channel": "email", "to": "asha@example.com", "subject": "Order #4471 shipped", "body": "Hi Asha, ..." }
```

The response is `202 Accepted` with the stored message:

```json
{
  "ID": "01928f3a-7c2e-7b4a-9d61-3f0a8c2e5b17",
  "TenantID": "…",
  "IdempotencyKey": "order-4471-shipped",
  "Channel": "whatsapp",
  "To": "919876543210",
  "Subject": "",
  "Body": "Hi! Your order #4471 has shipped.",
  "Status": "QUEUED",
  "ProviderMessageID": "",
  "Error": "",
  "CreatedAt": "2026-09-30T09:42:07.123456Z"
}
```

`202` means the message is queued. It has not been sent yet. Keep the `ID`.

::: warning WhatsApp free-form text needs an open 24-hour window
WhatsApp only delivers free-form text to someone who has messaged your number in the last
24 hours. This is Meta's rule. Outside that window Meta can accept the send, so the
message can still show `SENT`, but Meta does not deliver it. To reach someone for the
first time, send an approved template: see [WhatsApp → templates](/api/channels/whatsapp#with-the-api-templates).
:::

<TryIt />

## 4. Check the status

Either subscribe to `message.sent` / `message.failed` on your webhook endpoint
([Events](/api/events)), or poll. `GET /v1/messages`
returns your newest messages first:

```bash
curl "$KV_BASE_URL/v1/messages?limit=20" -H "Authorization: Bearer $KV_API_KEY"
```

Find your `ID` in the list and read `Status`:

| `Status` | Meaning |
|---|---|
| `QUEUED` | Accepted and waiting for the channel worker. |
| `SENT` | The provider (Meta or the receiving mail server) accepted it. This does not confirm delivery. |
| `FAILED` | It was not sent. `Error` says why, for example no WhatsApp connection, no verified email domain, or the provider refused it. |

Next: [Messages](/api/messages) for the full reference, and [Idempotency](/api/idempotency)
before you add retries.
