# NARO Bridge (local companion)

NARO Bridge is a local companion process for the Nalarine/Pytago website. It keeps ChatGPT OAuth credentials on the user's device and sends explicit, user-initiated NARO tutoring requests to the public OpenAI Responses API.

## Important compatibility boundary

The ChatGPT-plan usage flow described here is for eligible open-source applications that run locally. It is not a way to make a remotely hosted website eligible by moving tokens to a server. NARO Bridge therefore runs on the user's own computer, binds only to `127.0.0.1`, and does not send ChatGPT tokens to Cloudflare, Supabase, or the Pytago website.

Before distributing this integration, the project owner must review the current OpenAI SIWC terms and ensure the app's source-availability and licensing requirements are met. Do not use this bridge to pool accounts, share one person's plan with other users, or run requests on behalf of another user.

## Requirements

- Windows 10/11, macOS, or Linux.
- Node.js 20.11 or newer.
- A supported OS credential store: Windows Credential Manager, macOS Keychain, or Linux Secret Service/keyring.
- An eligible ChatGPT account and explicit authorization for ChatGPT plan usage.

## Start on Windows

1. Download or clone the Nalarine repository.
2. Open the `naro-bridge` folder.
3. Double-click `Start-NARO-Bridge.bat`.
4. The first run installs dependencies and starts the local service.
5. OpenAI sign-in is started only after the user clicks **Hubungkan ChatGPT**.

The local status page is `http://127.0.0.1:1456/`. Pytago integration will call the local service at `http://127.0.0.1:1456`.

## API for the Pytago client

- `GET /health`: connection status; never returns tokens.
- `POST /connect`: starts the browser-based OpenAI authorization flow.
- `POST /disconnect`: removes the local ChatGPT profile from the OS credential store.
- `GET /models`: lists models available to the connected account.
- `POST /chat`: streams NARO tutor output as server-sent events (SSE).

The Pytago origin is restricted to `https://id.nalarine.workers.dev`. For a local development origin, set `NARO_DEV_ORIGIN` before starting the bridge. The service binds to loopback only and supports the browser's local-network preflight.

### Example request

```json
{
  "mode": "explain",
  "mataPelajaran": "Pengetahuan Kuantitatif",
  "topik": "Kesebangunan",
  "pertanyaan": "Sebuah segitiga ...",
  "opsi": ["...", "...", "...", "...", "..."],
  "message": "Tolong bahas secara bertahap.",
  "model": "gpt-6.2-sol"
}
```

SSE messages use JSON in `data:` frames:
- `{"type":"delta","text":"..."}`
- `{"type":"completed","responseId":"...","segments":1}`
- `{"type":"error","message":"..."}`

The OpenAI request sets `store:false` and `stream:true`. If a response ends specifically because it reached the segment output-token ceiling, the bridge continues it in another request, up to four segments. ChatGPT plan usage remains subject to the user's own account limits.

## Credential handling

- OAuth authorization uses PKCE, state, nonce, and the registered loopback callback `http://127.0.0.1:1455/auth/callback`.
- Access, refresh, and ID tokens are stored only in the OS credential store through `@napi-rs/keyring`.
- The stable host ID is a non-secret value stored in the user's application config directory.
- Tokens are never returned by the bridge API, written to logs, placed in URLs, or sent to Supabase/Cloudflare.
- OpenAI Responses requests use `store:false`.
- The bridge does not read browser cookies or ChatGPT session data.

## Development

```sh
npm install
npm run check
npm start
```

## Current implementation status

The Bridge is integrated into the active Pytago practice screen, but the panel is intentionally visible only to the administrator during testing. The existing Bank Soal → Panel Admin → NARO AI & Bridge console can check the local service, start/clear ChatGPT authorization on this computer, and run an explicit connection test without sending credentials to the hosted Pytago backend. It is available only in regular Practice mode, not in timed Try Out mode. The web UI talks to the loopback bridge; ChatGPT credentials never pass through the Pytago server.

This is an experimental first release, not yet production-ready. No real eligible ChatGPT account has been used to complete the OAuth and inference smoke tests. The repository is public but does not yet contain a project-level open-source license; the project owner must choose and add a license before representing the project as a licensed open-source app.

**Important OpenAI eligibility boundary:** OpenAI documents self-serve ChatGPT-plan usage for open-source applications that run locally. Pytago's interface is still hosted remotely on Cloudflare, even though model requests are executed by this local companion. Do not assume this hybrid arrangement is automatically eligible. Before making it available to ordinary Pytago users, confirm the hybrid app's eligibility with OpenAI or use the official interest form for remotely hosted apps.

Disconnecting in this first version deletes the local credential profile. It does not guarantee remote revocation; users can review and revoke the app's plan access in [ChatGPT Settings → Usage](https://chatgpt.com/settings/usage).
