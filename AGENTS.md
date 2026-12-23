# H2 agent instructions

- Treat this repository as the consolidated From Trees storefront on Shopify Hydrogen and Oxygen.
- Preserve the existing Shopify Storefront API, product, collection, cart, account, policy, search, analytics, sitemap, and redirect behavior unless an issue explicitly changes it.
- Port approved editorial content and the inquiry-only furniture configurator from `noahpeters/from-trees-studio`; do not introduce prices or checkout into the configurator unless an issue explicitly requests it.
- Preserve valuable URL paths from `from-trees.com`, `fromtrees.build`, and `from-trees-studio`. Add explicit permanent redirects when a path cannot remain unchanged.
- Shopify remains the live product and Google/Meta source until the staged Cloudflare migration is released. Phase-one migration tooling is read-only: archive Shopify source data outside the repository, reconcile spreadsheet variation IDs and actual channel exports, and keep live catalog producers unchanged. The target model may use simple sellable variation records with product-type detail tables rather than copying Shopify's schema. Spreadsheet pricing formulas remain in the spreadsheet for now. Etsy shop integration is a post-migration stretch goal, not product import or shared inventory work.
- Ship only approved production artwork. Do not copy experimental, duplicate, or source-study image directories into the storefront bundle.
- Keep server code compatible with the Oxygen worker runtime and web-standard APIs. Do not add a Node-only server dependency without proving Oxygen compatibility.
- Run `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build` before proposing a change.
- Never push directly to `main`, merge a pull request, or deploy from a Metis coding task. Pull-request merges are human-only, and production deployment must run through GitHub Actions after merge.
- Run `npm run verify` to completion before proposing or pushing a change. Check the final exit status; never infer success from partial logs or chain required checks with `;`.
- Do not bypass the pre-push hook. A local failure must be resolved before pushing; CI `Full validation` must pass before merge.
- GitHub's Full validation runs the built storefront in desktop and mobile Chrome for policy changes. To repeat locally after building, run `npm run test:policy-preview` with `CHROME_BIN` pointing to Chrome. When local browser launch is unavailable, submit the locally verified implementation and use this required review check for browser evidence. Record live publication checks after the approved deployment.
