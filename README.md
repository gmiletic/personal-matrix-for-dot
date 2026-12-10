# Personal Matrix Kit for Dot

Give this kit to your Dot. The Dot builds a private Matrix using its own authorized context. The human receives a useful first version, not a questionnaire or a copy of someone else's dashboard.

This is a **public pilot source kit for building a private Personal Matrix**. It is not a preinstalled ChatGPT plugin. The receiving account must have access to Sites and the new Site’s MCP tools. Start with [START-HERE.md](START-HERE.md), or share the [pinned v0.1.0 pilot instructions](https://github.com/gmiletic/personal-matrix-for-dot/blob/v0.1.0/START-HERE.md).

## Included

| Layer | Contents |
| --- | --- |
| Standard cards | Priority Gate, Workbench, Standby, Archive, Telemetry, Shopping and Body |
| Workbench | Priority and Tasks buckets, OPEN before DONE, daily counters, button and drag ordering, status toggling with completion time, revision-aware writes, single-item deletion, move from Standby |
| Shopping | Reusable catalog, categories, accent-insensitive search, one-tap add to active list, no duplicate open catalog item, repurchase after DONE |
| Optional cards | Space, Vehicle, Project, System and Architecture map slots; manual Finance and Family lists. Optional cards are hidden in a fresh installation. Body starts visible with an empty points layer. Included diagrams are synthetic fallbacks. |
| Map points | Hover/focus preview, tap/click editor, add, save, close, move and delete. Worker MCP returns the same saved notes and can render a numbered PNG. |
| Finance | Manual income and expenses, one-off versus recurring, separate dated balance snapshots, monthly totals; no bank calls or transfers |
| Backend | ChatGPT Sites Worker, logical `DB` D1 binding (SQLite), schema migrations, owner-only data routes and revision-aware MCP tools |
| Verification | Tests use two empty independent SQLite stores and synthetic inputs. They do not prove availability on another ChatGPT account. |

## Build and test

Prerequisites: Node.js 24+, Inkscape CLI, ImageMagick `convert`. No package install is needed. From the directory containing this file:

```sh
npm test
```

The test build uses a placeholder project ID and **must not be deployed**. The build renders SVG map surfaces into aligned MCP PNG backgrounds; verify the alignment if replacing artwork. Use original or licensed visuals only.

## Deploy privately through the supported Sites workflow

1. For the consenting owner, register a **new private** Sites project using the supported Sites tools. Do not remix the kit author's live Site. Copy `.openai/hosting.example.json` to `.openai/hosting.json` in the private checkout and set the new project ID. The build uses D1 binding `DB` and the schema-only `drizzle/` migrations. Never import another person's data or reuse a binding.
2. Set `PM_OWNER_EMAIL` through the new Site's runtime secret settings, matching the owner's verified Sites sign-in. Configure owner-only Site access. The Worker trusts identity headers only from the managed Sites identity gateway; **do not deploy it directly to a public Worker or another host with caller-controlled headers**. The Site must work for the owner and deny an anonymous or different account.
3. Keep Body visible by default. In the private checkout enable optional routes in `web/app.js` only when useful. For Body and each chosen spatial card, generate an original neon outline with the receiving Dot’s image tool, or render an accurate owner-approved diagram where precision matters. Persist the background as a real asset, and enable the interactive points editor; an empty page or text-only list does not pass as a map. The kit does not include a runtime no-code tab builder. Do not commit any private checkout changes to the pilot repo.
4. Build using `npm run build` (defaults to UTC; set `PM_TIME_ZONE` to the confirmed IANA zone before building). Package and deploy using the supported Sites workflow. The service applies the schema migrations; confirm the new store starts empty. No midnight job is required for archive membership: completed entries appear under their original completion day once that date is past. The current archive groups on read; load-test or implement DB-side pagination before claiming very large history support.
5. Where supported, have the owner connect the new private Site MCP through native controls. Verify tool discovery, owner isolation, one test task write and exact read-back, then remove the synthetic test record with the owner's approval if needed. If setup requires Work/Codex or an owner action, describe the exact step and do not call it a Dot-only pass. Do not bypass missing entitlements.

## Optional daily Priority Gate

See [the 05:00 local automation](PRIORITY-GATE-AUTOMATION.md). Enable only after verifying the owner account and a successful test run. No schedule is included as an active installation.

## Pilot and publication gates

Run the same kit with two different authorized contexts. A pass requires different useful optional cards, two independent authenticated Sites, no cross-access, and observed owner UI plus MCP persistence. Verify mobile layout, point alignment and hover/tap on the new instances. Locally tested behavior and a successful account pilot are separate facts.

Build publication from a new root and a reviewed file allowlist. Check source, SQL, JS, visual assets, build output and Git history for names, links, IDs, live connections, credentials, data dumps, notes and screenshots. Do not publish a private checkout, actual data or an existing Git history. The kit is available under the [MIT License](LICENSE). The license does not apply to anyone’s private deployment, data, or imagery created separately for them.
