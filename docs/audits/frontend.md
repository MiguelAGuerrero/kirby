# Kirby frontend audit

Scope: `src/main.tsx`, `src/app/*`, `src/components/*`, `src/store/*`, `src/engine/{client,worker}.ts`, `src/data/load.ts`, the PWA, test and build config. Checked against SPEC §1.3, §2 and §9.

**Commands run:** `tsc --noEmit` passes. `eslint .` passes. `vite build`: main 390 kB (120 kB gzip), worker 194 kB, wasm 3.99 MB (1.35 MB gzip), precache 5.1 MB. `vitest src/components src/store`: 5 of 5 pass. I also ran two throwaway Playwright probes (kept in the scratchpad, not the repo) to confirm the findings marked **[verified]**.

## P0

**1. The worker never drops a superseded solve, so edits queue up behind stale work.** `worker.ts:22-47` runs first → refine → compromises in one async handler. Every `await` there resolves as a microtask, so the worker never returns to its message queue. A newer `plan` message can't even be received until the stale pipeline has finished. `client.ts:28` throws the stale results away, but only after they have been computed. In Node, a tight budget's stale pipeline costs about 7 s. **[verified]** Six slider steps 400 ms apart left the app on "Fine-tuning" for **15.9 s**. SPEC §2.2 targets under 500 ms. whyNot requests wait in the same queue.
*Fix:* on receipt, store `latestPlanId` in the worker. Between stages, `await` a real macrotask (`new Promise(r => setTimeout(r))`) and return if `msg.requestId !== latestPlanId`. Or `terminate()` and respawn the worker.

**2. Focusing and leaving a field in Adjust silently pins the calorie and protein targets.** `Report.tsx:302-303` pre-fills the fields with the computed targets (`defaultValue={p.overrides?.kcal ?? t.kcalTotal}`), and `onBlur` writes whatever is there back as an override. **[verified]** Tapping into Calories and then pressing Done stored `overrides: {kcal: 2486}`. From then on, changes to weight, goal or activity never move kcal again, and nothing in the UI says so. Values dismissed with Escape are lost, and `min`/`max` aren't enforced.
*Fix:* make these controlled inputs that start empty, with the computed value as the placeholder (as `StepGoal` already does at `Stepper.tsx:230`). Commit only when the value changed, on blur or Enter, clamped to the field's range.

## P1

**3. Error paths hang instead of failing.**
- If a blueprint already exists and a replan errors, `Report.tsx:123` (`status !== "ready"`) shows "Fine-tuning your week…" forever. The error text is only shown when `!bp`.
- There is no `worker.onerror` or `onmessageerror` (`client.ts:20-31`). A worker or wasm load failure leaves the status at "planning" for good.
- `loadHighs` (`highs.ts:10`) and `loadData` (`load.ts:20`) cache a rejected promise, so "Try again" can never recover.
- whyNot errors are posted with the whyNot id and then dropped by the stale filter (`client.ts:28`), so `FoodLibrary.tsx:113` shows "Checking…" forever. The waiters never reject.

*Fix:* show an error-plus-retry banner whenever `status === "error"`. Clear cached promises on failure. Route `kind:"error"` to the matching whyNot waiter, with a timeout. Handle `onerror` by respawning the worker.

**4. Saved and imported state isn't validated or migrated, so a bad file can brick the app.** `persist.ts:76` validates the profile as `z.any()`. `init` loads `state` with no version or schema (`store.ts:92-93`). `importJson` keeps the old `blueprint` (`store.ts:150`), so Report renders the old plan against the new profile. With `{"profile":{}}`, `Report.tsx:63` (`profile.allergens.length`) throws. There is no error boundary (`main.tsx`), so the screen goes blank. The bad state is already persisted, so every reload shows "Something went wrong" with no route to Settings (only typing `#/settings` gets there). A future `Profile` change will too.
*Fix:* add a shared `ProfileZ` with defaults, and save `{version, ...}` with a `migrate()` step. On load and import, `safeParse` and fall back to defaults. Clear blueprint, tradeoffs and causes on import. Add a top-level `ErrorBoundary` with an "Export / Reset data" escape hatch.

**5. The age gate and input checks can be bypassed.** `Stepper.tsx:79` uses `ageYears > 0 && < 18`, so an empty age (0) passes. Weight and height of 0 are accepted, which divides by zero at `Stepper.tsx:226` and `Report.tsx:305`. `next()` on step 5 (`Stepper.tsx:99-101`) finishes without re-checking step 1, so opening `#/start/5` directly skips both the activity and age checks. The under-18 stop is a SPEC §2.1 requirement.
*Fix:* add `validateDraft()` (age 18–110, weight, height, `activitySet`), call it in `next()` for every step and in `finish()`, and redirect to step 1 when it fails.

**6. The Sheet dialog doesn't behave like a modal** (`visuals.tsx:140-155`). It declares `aria-modal`, but:
- focus doesn't move in when it opens;
- focus isn't trapped while it's open;
- focus isn't returned to the opener when it closes;
- Escape is bound on the sheet itself. **[verified]** With focus still on "Adjust", Escape leaves the sheet open;
- the sheet is the last element in the DOM, so Tab walks through the whole report behind the backdrop first;
- the background isn't made `inert` and its scroll isn't locked.

*Fix:* use a native `<dialog>` with `showModal()`, which provides focus handling, Escape and the backdrop. Otherwise add a focus trap, `inert` on `.app` and focus restore.

**7. The back button traps returning users.** Redirects use `go()`, which pushes history entries (`App.tsx:25`, `router.ts:19`). **[verified]** Loading `/` as an onboarded user and pressing Back stays on `#/report`, so the user can't leave the PWA with Back. After onboarding, Back from the report goes to `#/start/5`. The stepper's "Back" is a link, so it pushes entries too (`Stepper.tsx:78`).
*Fix:* add `go(path, {replace:true})` using `location.replace` for guards and for finishing onboarding. Use `history.back()` for in-app Back.

**8. Undo works one slider tick at a time.** Every `onChange` on the Adjust sliders calls `updateProfile` with `record: true` (`Report.tsx:298`, `:311`; `store.ts:108`), which saves a history entry and an IndexedDB write. **[verified]** Budget $25 → $55 over 6 ticks. Undo restored $50, and then the strip disappeared because `undo` sets `change: null` (`store.ts:134`), leaving 5 entries the user can't reach. The e2e test uses one `fill()`, which hides this.
*Fix:* take a snapshot when the gesture starts (pointerdown or focus) and merge records made within the debounce window. Throttle `persist()`. Keep Undo visible while history isn't empty.

## P2

- **whyNot is inconsistent** (`worker.ts:31-32`). It compares against the first-pass basket (the quick LP from the cached food set), not the refined plan on screen, so "already in your week" can disagree with the badge. Each call runs a full MIP. Results in `FoodLibrary.tsx:108` go stale when the profile changes. *Fix:* send the displayed blueprint; clear results on profile change.
- **Debounce gap** (`store.ts:111-113`). In the 250 ms window, the old request's `refined` result still sets "ready" with the old plan, and the change diff can use the first-pass result (`store.ts:126`).
- **Erase and import don't cancel work** (`store.ts:148-157`). They leave the debounce timer and the in-flight plan running, so a late `refined` result fills the blueprint back in after "Erase everything".
- **Trade-off choice is lost.** `applyTradeoff` (`store.ts:138`) isn't persisted, so it reverts on reload, and Undo reverts a profile edit, not the pick.
- **Persistence.** The app never calls `navigator.storage.persist()`, and Safari evicts storage after a while. The fallback to memory (`persist.ts:42-50`) is silent, so users think their data is saved. *Fix:* request persistent storage and show a "not saved on this device" notice when falling back.
- **Export and import** (`Settings.tsx:175`, `:197`). `revokeObjectURL` runs right after `click()`, which can break the download in Safari and Firefox; defer it. The file input isn't reset, so the same file can't be picked again after a failure. There is no size cap.
- **Data loading.** There's no `r.ok` check for foods and reference (`load.ts:23-24`), so a missing file shows up as a JSON parse error. The worker hardcodes base `"/"` (`worker.ts:26`), which breaks under a non-root `base`. The window and the worker each fetch, parse and hash all ~680 KB of data (about 15 ms on desktop, more on phones).
- **PWA.** The first visit precaches 5.1 MB, and the worker fetches the 4 MB wasm at the same time, so it downloads twice before the service worker takes over. `autoUpdate` with skipWaiting and cleanupOutdatedCaches gives no update prompt and can delete chunks an open tab still needs. E2E runs with `serviceWorkers: "block"`, so offline mode is never tested. *Fix:* use `registerType: "prompt"`, add an offline e2e test, and warm the worker and HiGHS during the stepper (about 2 minutes of idle time).
- **Router.** A malformed `%` in the hash makes `decodeURIComponent` throw (`router.ts:3`), which crashes the app. Focus isn't moved to the new `h1` on route change; there's only a scroll to the top.
- **Tabs** (`Report.tsx:165-168`) lack `aria-controls` and arrow-key support.
- **Re-render cost.** Report, Adjust, Prices, FoodDetail, FoodLibrary and Settings call `useKirby()` with no selector, so every store change re-renders the whole screen. Each slider tick re-runs `evaluateAlerts`, because `profile` is a new object each time. *Fix:* use selectors with `useShallow`, and `memo` on `NutrientRow` and `AlertBlock`. This matters little at 92 foods but adds up at the spec's ~250.
- **Profile round trip.** `fromProfile` can produce `heightIn = 12` (`Stepper.tsx:62`).
- **Code organization.** `Stepper.tsx` (404 lines) holds 5 steps, the draft store, `PRESETS` and `PriorityList`. Report imports from it and Settings imports `useDraft`, which ties the screens together. Logic is duplicated: period→weeks (`Stepper.tsx:377`, `:393`; `Report.tsx:290`, `:300`) and nearest preset (`Stepper.tsx:279`, `Report.tsx:311`). JSX lines run over 300 characters (`Report.tsx:77`, `:152`). *Fix:* split into `app/stepper/*`, move shared widgets to `components/`, and put the domain helpers in `format.ts`.
- **Spec drift.** §9 names Tailwind and Recharts, which aren't used. That's a good call for bundle size; update the spec. Missing: units toggle (§2.3); budget chips and g/kg protein in Adjust (§2.2).
- **Tests.**
  - `store.ts` and `client.ts` have no tests (stale filtering, debounce, undo, import, error paths).
  - Sheet keyboard behaviour and the router are untested.
  - The persist test only covers the in-memory path.
  - axe only runs on the report.
  - `prices-food.spec.ts:44-47` has a dead locator (`void row`).
- **Hardening.** Citation `url` (`schema.ts:168`) accepts `javascript:`; restrict it to `https:`.

## What's solid

- Strict TypeScript (including `noUncheckedIndexedAccess`) and lint with the hooks rules both pass. Hooks always run before early returns.
- The solver runs off the main thread. The client delivers only the latest request's results. A stale matrix is detected by foods hash and ignored safely.
- Bundled data is Zod-validated at load. Imported user prices are validated too, including positive amounts.
- Privacy holds up: no request carries user data, there are no third-party scripts or fonts, there's no `dangerouslySetInnerHTML`, and external links use `noopener`.
- The main bundle is 120 kB gzip, and the HiGHS glue stays out of it.
- Every chart has a text equivalent (`role="img"` plus a label). Touch targets are 44 px. Toggles use `aria-pressed`. Reduced motion is respected. The report passes axe. 360 px width is tested.
- The e2e suite covers real flows, including the safety rules.
