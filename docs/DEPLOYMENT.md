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
