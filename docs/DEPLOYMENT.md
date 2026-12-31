# Embarko release plan

**Supplied deadline:** 31 December 2026, 23:59 IST. The P4.1 production build runs locally. The public URL, deployment, registration and submission remain unverified.

Confirm current [challenge details](https://embarko.ai/challenge), [rules](https://embarko.ai/challenge/rules) and [deployment guide](https://embarko.ai/guides/how-to-deploy-ai-app) before release. Confirm account eligibility, registration, hosting requirements and dates. Treat demo length, hashtag and retention dates below as supplied guidance pending confirmation.

1. Verify host support for Vite’s static `dist/`, base paths, navigation fallback where needed, asset MIME types, cache invalidation and browser access to GitHub REST and pagination headers. A static host cannot keep a privileged token secret. Keep authenticated access deferred without secure server support.
2. Run [release checks](TESTING.md) and a fresh production build of the approved garden revision. Confirm current branding and remove obsolete prototype copy from the release. Audit client assets, source maps, logs and exports for credentials, private data and licensing. Ship Archivo Black and Inter with required notices. Exclude GATUR pending authorization. Review historical font exposure in `0a9af28` before any repository publication.
3. Deploy via Embarko’s verified workflow after authorization. Retain access to the deployment. Check the public URL from a separate device or browser, including lookup, camera focus, cached refresh, partial data, network failure and WebGL fallback. Test public image export only if delivered.
4. Prepare a 40-second to 3-minute demo if rules confirm that range. Show a real public profile, the connected landscape, different species and star fruit, then select one repository and explain its commit count. Show a verified change on refresh only if available. Label any demonstration dataset visibly. End on the hosted experience.
5. With authorization, publish on an eligible platform using the required hashtag (supplied `#DeployWithEmbarko`) and app URL. Submit required links using registered details. Record the URL, revision, verification date, demo and confirmation. Keep the app and demo accessible through results (supplied 9 January 2027).

## P6 production candidate

At the repository root use Node 22.14+ and `npm ci`, then `npm run build`. Serve `dist/` as static HTTPS at the origin root. No environment variables or secrets are required. Keep query strings on / and return index.html for navigation, leave /assets/* as real files with correct MIME types. Cache hashed assets immutably and revalidate HTML. Permit browser connections to https://api.github.com. Test with `npm run preview -- --host 127.0.0.1`. Verify /rooted.svg, /garden.jpg, both OFL notices and scripts before publishing. Once a stable domain exists, make og:image absolute and verify a crawler preview.

Embarko challenge, rules and guide requests returned proxy 403 on 30 December. Hosting support, backend secret storage, OAuth callbacks, webhook verification, dates and submission constraints require account-side confirmation. Do not deploy a GitHub App key to static hosting. Use the public lookup. If the host supports private repository import, select work and the verified revision. Otherwise use a static dist upload only if supported. Keep the repository private.

Shared routes use /?garden=LOGIN or /?demo=1. No route rewrite is needed at the domain root. A public link performs a validated lookup and can fall back to that login’s cache. PNG export draws only the current scene and a branded caption. Test native share and clipboard in a secure context. The link field supports manual copy.

## Embarko deployment findings · 2026-12-31

Public web search results referencing Embarko documentation confirm the following workflow (still verify directly in the logged-in Embarko portal because automated proxy fetches of the three Embarko URLs previously returned HTTP 403):

1. **Upload source project, NOT `dist/`.** For Vite + React SPAs, Embarko expects the repository root containing `package.json`, `index.html`, `src/`, `public/`, `vite.config.ts`, `tsconfig*.json` and `package-lock.json`. Embarko installs dependencies, runs `npm run build`, and serves the built website.
2. **Exclude local & proprietary folders.** Never include `font/` (proprietary `GATUR Black` font files), `node_modules/`, `dist/`, `.git/`, or `.env*` in the deployment bundle. Production builds cleanly bundle SIL OFL `Archivo Black` and `Inter` with zero `Gatur-Black` references.
3. **No secrets or environment variables required.** Public lookup runs purely in the browser against `https://api.github.com`. Do not add tokens or GitHub App keys.
4. **Claim / confirm retention.** Unclaimed Embarko preview deployments can auto-delete after 24 hours. Sign in and claim/confirm retention immediately after receiving the `*.embarko.app` URL so it remains live through judging (`9 January 2027`).
5. **Challenge checklist (verify exact wording in portal):** live public `*.embarko.app` URL, `40s–3m` demo video, public social post with `#DeployWithEmbarko`, and final form submission matching registration details before **31 December 2026, 23:59 IST**.
6. **After deployment:** update `og:image` in `index.html` to the full HTTPS `https://<app>.embarko.app/garden.jpg` URL if desired for social crawlers, verify `/?demo=1` and `/?garden=Chandansaha2005` on a phone and separate browser, and test native device sharing and Clipboard API under HTTPS.

### P7 audio gate

Only `sounds/birds_env.mp3` is present at 9dd3eee (180.14 s stereo MP3, 44.1 kHz, 128 kbps). Vite imports this recording to a hashed /assets/birds_env-*.mp3 URL. Obtain the owner's distribution confirmation before publication. No license statement was found for this recording. The night cricket and three tree clips are missing. Match the supplied roles in audio.ts and verify their licenses and playback when delivered. No substitute recordings are shipped.

## P8 optional authenticated deployment

The static default needs no variables. On a compatible Vercel project select the work branch and repository root, Vite, Node 24, npm ci, npm run build and dist. Keep api/github.ts at the root outside dist. In Settings → Environment Variables add GITHUB_TOKEN as a sensitive server variable scoped to Production. Use a dedicated fine-grained GitHub token with Public repositories (read-only) only, no account permissions, private repository grants or write scopes. Set the non-secret build switch VITE_GITHUB_BACKEND=same-origin. Redeploy. Never prefix the credential with VITE_, put it in a URL, log it or save it in project files. Rotate through host settings. Do not grant secrets to untrusted previews.

Test GET /api/github?login=octocat and /api/github?login=octocat&page=1 for filtered public JSON. Missing or rejected (401) credentials signal direct fallback. A 403 is not permission to retry with a different identity. For static-only builds leave the switch absent or set direct. Do not enable same-origin without the handler. Configure an edge rate limit before high traffic. CDN eligibility, IP forwarding and cache hits need testing on the deployed account. No external API origin is permitted by this build.
