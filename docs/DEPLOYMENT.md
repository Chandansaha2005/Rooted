# ROOTED release guide

**Deployment paused by the owner.** No verified public URL or competition submission. See [submission draft](SUBMISSION.md).

Confirm current [challenge details](https://embarko.ai/challenge), [rules](https://embarko.ai/challenge/rules) and [deployment guide](https://embarko.ai/guides/how-to-deploy-ai-app) before release. Confirm account eligibility, registration, hosting requirements and dates. Treat demo length, hashtag and retention dates below as supplied guidance pending confirmation.

1. Verify host support for Vite’s static `dist/`, base paths, navigation fallback where needed, asset MIME types, cache invalidation and browser access to GitHub REST and pagination headers. A static host cannot keep a privileged token secret. Use direct mode without secure server support.
2. Run [release checks](TESTING.md) and a fresh production build of the approved garden revision. Confirm current branding and remove obsolete prototype copy from the release. Audit client assets, source maps, logs and exports for credentials, private data and licensing. Ship Archivo Black and Inter with required notices. Exclude GATUR pending authorization. Review historical font exposure in `0a9af28` before any repository publication.
3. Deploy via Embarko’s verified workflow after authorization. Retain access to the deployment. Check the public URL from a separate device or browser, including lookup, camera focus, cached refresh, partial data, network failure and WebGL fallback. Test public image export only if delivered.
4. Prepare a 40-second to 3-minute demo if rules confirm that range. Show a real public profile, the connected landscape, different species and star fruit, then select one repository and explain its commit count. Show a verified change on refresh only if available. Label any demonstration dataset visibly. End on the hosted experience.
5. With authorization, publish on an eligible platform using the required hashtag (supplied `#DeployWithEmbarko`) and app URL. Submit required links using registered details. Record the URL, revision, verification date, demo and confirmation. Keep the app and demo accessible through results (supplied 9 January 2027).

## Portable release candidate

Use the latest verified work revision. Keep the repository private. At the project root use Node 24, npm ci, npm run typecheck, npm test and npm run build. Serve dist at an HTTPS origin root. Revalidate index.html, sw.js and manifest.webmanifest. Serve hashed /assets/ immutably and preserve MP3 MIME types and byte ranges. Preserve /?demo=1 and /?garden=LOGIN. Keep GitHub REST reachable. The default direct build has no required environment variables. Only enable the optional function below if the selected hosting workflow supports it.

Embarko documentation and account access could not be verified here. The proxy returned 403 for the platform, rules and guides. Browser navigation also failed. Private GitHub import, branch selection, archive format, server functions, environment variables, external APIs and challenge eligibility remain unconfirmed. Do not assume permission to use Vercel for competition traffic. No external backend or CORS exception is configured.

When deployment resumes, confirm the rules and supported method in the account first. For private Git import choose Chandansaha2005/Rooted and work if supported. For a source upload use the source ZIP with package.json at its root. For a static upload use the dist ZIP only if explicitly supported. Never upload local environment files, node_modules, Git history, proprietary fonts or account snapshots. Keep the production build command npm run build and output directory dist. If only main is available, stop for owner approval. Verify public availability, ownership and retention before sharing a link.

Run the [release checks](TESTING.md) on the hosted origin and compare one public default branch with GitHub. Check links on another phone, offline reload after a completed visit, background updates and HTTPS sharing. Confirm the Garden image, both font notices and all five recordings. Check worker updates across a redeploy. Record the public URL and commit only after these checks.

### Audio clearance

The owner confirmed public distribution rights for all five supplied recordings. The source folder sounds contains birds_env.mp3 (180.14 s), night cricket.mp3 (82.08 s), tree 1.mp3 (2.12 s), tree 2.mp3 (3.50 s) and tree 3.mp3 (4.21 s). Vite emits hashed asset URLs. Preserve filenames and verify audible playback on device.

## P8 optional authenticated deployment

The static default needs no variables. On a compatible Vercel project select the work branch and repository root, Vite, Node 24, npm ci, npm run build and dist. Keep api/github.ts at the root outside dist. In Settings → Environment Variables add GITHUB_TOKEN as a sensitive server variable scoped to Production. Use a dedicated fine-grained GitHub token with Public repositories (read-only) only, no account permissions, private repository grants or write scopes. Set the non-secret build switch VITE_GITHUB_BACKEND=same-origin. Redeploy. Never prefix the credential with VITE_, put it in a URL, log it or save it in project files. Rotate through host settings. Do not grant secrets to untrusted previews.

Test GET /api/github?login=octocat and /api/github?login=octocat&page=1 for filtered public JSON. Missing or rejected (401) credentials signal direct fallback. A 403 is not permission to retry with a different identity. For static-only builds leave the switch absent or set direct. Do not enable same-origin without the handler. Configure an edge rate limit before high traffic. CDN eligibility, IP forwarding and cache hits need testing on the deployed account. No external API origin is permitted by this build.
