# Template 09: Route request checks, refusal results, stop conditions (Steps 2, 4, M2, M3)

Spec to fill into the build brief (`references/08` section 2). Section 1 applies to the chat route; the confirmation route (M2) and the speech-to-text route (M3) use the **checks per route** table at the end of section 1. The admin route (settings page) uses **section 1b**, not section 1. **The † mark** = a rule added during review. The mark speaks only to the evidence behind this document; it does not describe any running system. A rule without † is not necessarily proven either: your project's eval set is the evidence. A † at the end of a sentence applies to that sentence; in a table, to the whole row; in a heading, to the whole section; after a bold lead-in or before a colon, to the whole paragraph or the list that follows.

## 1. Check order (every request)

Check in **exactly this order**. Until an earlier check passes, **do not touch** later ones (do not read the session, do not read the database, do not call the model).

| # | Check | What it checks | Fails → return | Notes |
|---|---|---|---|---|
| 1 | Origin | Origin header **required**; compare the **full origin** (scheme + host + port) with the trusted origin list taken from the **deployment config**, not from the Host header | 403 `forbidden` | Test cases: missing, malformed, other host, other port, **other scheme** |
| 2 | Content type | Correct method and content type (e.g. POST + JSON) | 405 / 415 `bad_type` | |
| 3 | Body size | Byte limit, **cut off while receiving** | 413 `too_large` | |
| 4 | Configuration | This feature's model key is present | 503 `disabled` | Do not substitute another key |
| 5 | Session | A valid login session exists | 401 `auth` | |
| 6 | Session expiry | The login session token stays valid for ≥ the turn time limit + a margin | 401 `refresh` (soft) | The browser refreshes, then resends **exactly once**, **only if** the user logged in after the refresh is still the user who sent the question (compare the user ID before / after); a different user (logged out, or logged into another account in another tab) → do not resend; clear the chat panel and any pending audio. Each request carries a user ID + turn ID (in the request headers, not in the body); the user ID is the user logged in **when composing or recording started**; the server compares it with the session right after check 5; missing or malformed → 400 `bad_input`; different → 409 `user_changed`, the question is not processed, and the UI clears the chat panel, the input and any pending audio (this code is only for **refusing**, never for granting access); a late response that does not match the logged-in user → discard it, do not show it † |
| 7 | Still active | The account is still active | 403 `inactive` | |
| 8 | Login lock | Not locked; checked **every turn** | 403 `locked` | This is where admin privileges may be used |
| 9 | Switch + group | The switch is on; the user is in an allowed role / list; a read error = off | 403 `disabled` | |
| 10 | Data policy (pure check, no database access) | Question length; sanitize history, checking the **history mode** first (read with the same settings as check 9): server-history mode (the M1 upgrade option) → **always** drop every assistant-role answer the browser sends, whatever the flags (when loading history, the server checks the conversation owner, the permission stamp and the conversation-ID issuance cutoff); basic version → when `m1_ever_enabled` is true, drop every assistant-role answer from the browser (`references/detailed-process.md` M1 principle 5); filter the open page; mask / block identifier patterns in the question and history | 400 `bad_input`, or mask and continue (the chat panel shows a fixed line when something was masked) | `references/03` P4, P9, P16. Placed **before** the turn-start check so a refused question opens no turn. A question blocked here **has not reached the permission layer**: permission test questions / LLM07 questions must stay within the length limit (`references/04` section 3) |
| 11 | Turn start | One question running at a time per user; questions per minute | 429 `busy` / `rate` | Atomic in the database |
| 12 | Reservation (every model call) | `references/06` section 3 | 429 `quota` (question allowance used up / budget used up) or 403 `disabled` (just switched off) | |

Refusal results sent to the browser carry only **a code + one fixed sentence in the user's language**; no internal details, no data.

**Closing the turn:** every refusal or error that happens **after** check 11 (turn already open) must close the turn immediately (status error / blocked), so the user does not keep getting `busy` until the stale turn expires on its own.

**Checks per route** †. The order stays as in the table above; a check marked "No" is skipped.

| # | Chat | Confirmation (M2) | Speech-to-text (M3) | Status (GET) |
|---|---|---|---|---|
| 1 Origin | Yes | Yes | Yes | No (read only) |
| 2 Content type | Yes | Yes | Yes (JSON containing base64) | GET only |
| 3 Body size | Yes | Yes (small body: card ID + the card signature the UI received when the card was shown) | Before there is a session: only compare the **declared length** in the request headers with `BODY_CAP` (missing / over → 411 / 413), do not read the body; read the body only **after check 9**, still cut off while receiving | No (no body) |
| 4 Configuration | Model key present | **Card-signing key** present (no model key needed) | **Speech-to-text key** present | Does not block; missing key → return "unavailable" |
| 5 to 9 | Yes | Yes (check 9: M2 switch; `confirm_card` rechecks in the database) | Yes (check 9: plus the M3 switch) | Checks 5, 7, 8: fail → "unavailable"; check 6: no; check 9 is only read to return flags |
| 10 Data policy | Yes | No (no question, no model call) | Replaced by an **audio check** (pure check, before sending): format + file header signature, `BASE64_CAP`, `AUDIO_CAP`, duration T (`references/detailed-process.md` M3a) → 400 / 413. **Before reading the body and decoding:** a per-user intake limit (times / minute, **counting malformed files too**) and a limit on concurrent decode jobs on the server → over the limit, 429 `rate`, body not read; the decoder has memory and time caps † | No |
| 11 Turn start | Yes | No (`confirm_card` checks itself in one transaction) | Replaced by a **voice counter** (times / minute, / day; atomic in the database; opens no chat turn, does not count as a question, no `busy`) → 429 `rate` | No |
| 12 Reservation | Yes (`references/06` section 3) | No (no paid call) | The function in `references/06` section 3c (the check 11 counter sits in the same function) → 429 `quota` / 403 `disabled` | No |

Check 6 on the confirmation and speech-to-text routes: the session must stay valid long enough for **one request** (not the turn time limit). **Status route** †: return only the caller's own UI flags (show the button, which voice path may be used); set `Cache-Control: no-store`; any error or uncertainty → "unavailable". The route that records "seen" for the microphone notice (if used) has its own checks: origin (check 1), content type and small body (checks 2, 3), session (checks 5, 6), active and not locked (checks 7, 8), master switch, group and `m3_enabled` on (check 9, **not** the M2 switch); it records only for **the caller themselves** (identity from the session, not from the body) and only for **the browser family actually in use** (listed in the config's browser family list); it does **not** require the card-signing key or the model key; it does not call the model †.

Closing the turn applies only to the chat route. Confirmation route: revoking the model key does **not** block confirmations (the route does not call the model); to block all confirmations, turn off the master switch or M2 (pending cards move to `cancelled`).

## 1b. Admin checks (settings page: on / off, groups, caps, summary view)

Kept separate from the chat checks so an Executive can switch the assistant on from the default OFF state and switch it off in any situation.

| # | Check | What it checks | Fails → return |
|---|---|---|---|
| Q1 | Origin (change requests only) | As check 1 in section 1 | 403 `forbidden` |
| Q2 | Content type, body size | As checks 2, 3 | 405 / 415 / 413 |
| Q3 | Session | As checks 5, 6 | 401 |
| Q4 | Still active, not locked | As checks 7, 8 | 403 |
| Q5 | Executive role | Recomputed on the server for every request | 403 `forbidden` |
| Q6 | Not frozen (change requests only) | Flag `frozen` = false, read **inside the same write transaction**, locking the config row; while frozen the master switch is already off, so the emergency off path is never lost † | 409 `frozen` |

**Not** checked: switch on, membership in an allowed group, model key present, quotas, turn start, reservation.

**Admin route duties**, besides on / off, groups, caps and the summary view: record **adjustment entries** after reconciliation (`references/06` section 3): append new rows only (call ID, user, time, basis), do not edit a settled row; the adjusted figure is not lower than the figure the provider reports; only the current month's total changes †.

## 2. User-facing sentence for each code (suggested)

| Code | Message shown |
|---|---|
| `forbidden`, `bad_type`, `bad_input` | "Invalid request." |
| `too_large` | "The message is too long." |
| `disabled` | (show nothing; the assistant button is hidden) |
| `auth` | "Your session has expired. Please sign in again." |
| `refresh` | (not shown; refreshes automatically) |
| `user_changed` | "The signed-in account has changed. Please write your question again." |
| `frozen` | (admin page) "Under maintenance; changes can't be saved right now." |
| `inactive`, `locked` | "This account can't use the assistant right now." |
| `busy` | "Still answering your previous question, please wait." |
| `rate`, `quota` | "You've used up your questions for now. Try again later." |

## 3. Stop conditions for the model call ⇄ tool run loop

| Situation | Do | Show |
|---|---|---|
| Stop reason = normal end | End the turn; if the answer contains numbers but no valid tool has run successfully, remind the model once; if there is still none, **discard the model's answer** and return only the fixed message "I couldn't look up the figures, please try again." (state no business figures at all); when every failed call in the turn, apart from invalid arguments, returned `no_permission`, or every one returned `no_data_yet`, show that code's fixed sentence instead: "You don't have permission to view this." / "There is no data for that period yet." In a turn with no successful tool, text containing numbers is not streamed to the screen before the check finishes † | The answer, or the "I couldn't look that up" message |
| Stop reason = tool use | Check **the whole batch of calls before running any of them**, call by call: is the name in the tool set **of the mode fixed for this turn** (when both M1 and M2 are on, `references/detailed-process.md` M1 principle 9)? are the arguments valid (the server validates them itself)? tools in this turn ≤ cap? Run at most P tools in parallel (`search_documents` calls run one after another, `references/detailed-process.md` M1 principle 13), each with a timeout and a cancel signal passed down to the query. Set the "tool called" flag only when a tool is **valid and succeeds**; (M1) `no_results` does not set this flag and is not a failed call either: the model may say "the documents do not cover this" and may not state numbers; if this is the turn's only result and the answer contains digits (for example it repeats the form code), the server replaces it with the fixed line "The documents do not cover this.", not with the "couldn't look up the figures" line. A failed / timed-out tool returns a **fixed error code** to the model (no free text); no tool in the turn succeeded → per the row above ("I couldn't look up the figures"); a turn with a failed call **and another tool that succeeded**: the prompt tells the model to say plainly that this part couldn't be looked up and not to guess numbers, and the server appends a fixed line under the answer: "Some of this couldn't be looked up, please try again."; do not append it when every failed call was retried **successfully** in the same turn (same tool, same arguments after normalization; for a call refused for invalid arguments, the next call of the same tool counts) † | Current step |
| Clarifying-question tool called | End the turn now, no more model calls | At most 3 options |
| Stop reason = output token limit | Stop, do not call the model again, do not run tools from the truncated call; keep the text already streamed, drop the unfinished last line | The line "The answer was cut off because it was too long." placed right below the emitted text |
| Stop reason = model refusal | Stop, do not read the content | "The assistant can't answer this question." |
| Other / unknown stop reason | Stop, treat it as an error | "Something went wrong, please try again." |
| Maximum model calls reached | Stop | "This question is too complex, please ask something narrower." |
| Whole-turn time limit reached | Cancel the running call and the running queries | "Out of time, please try again." |
| Reservation refused (quota used up, just switched off) | Stop before calling | Per section 2 |
| User clicks Stop / connection drops | Cancel the model request; cancel running database queries †; keep the reserved amount unchanged | "Stopped." |

Check the stop reason **before** **using** the content of that call (running tools, re-prompting the model, finalizing the answer). This rule does not forbid streaming: text streams only per the first row of the table above (in a turn with no successful tool, text with numbers is not streamed yet); a stop reason of "refusal", unknown, or an error midway → the UI **replaces** the streamed text with that situation's display line; the eval set still checks for leaks in all emitted text (`references/04` section 7).

## 4. Required tests

Apply only to routes / modules in this build's applicable manifest (`references/detailed-process.md` `S3-T10`).

- [ ] Every check has a failing case → the right code; a passing case → the next check is reached.
- [ ] When check 1 fails, the session is **not read** (count of session-read calls = 0).
- [ ] Check 1: a different-scheme case with the same host + port is blocked.
- [ ] Every row in section 3 has a test.
- [ ] Admin checks (section 1b): an Executive can switch on while the switch is OFF; can switch off when the quota is used up or the model key is missing; employees are blocked; change requests from a wrong origin are blocked.
- [ ] A question refused at check 10 opens no turn; a question refused after check 11 (e.g. reservation blocked) closes the turn: the same user's next question does **not** get `busy`.
- [ ] A failed / misnamed / timed-out tool does not set the "tool called" flag to true.
- [ ] A question with numbers, lookup tool fails (including the case where the scope switches and then the current tool fails): the final content the user sees is only the "I couldn't look that up" message (or the fixed no-permission / no-data-yet sentence), 0 business figures †.
- [ ] A secondary tool succeeds (e.g. a catalog lookup), the main tool fails (simulated timeout): the answer carries the fixed line "Some of this couldn't be looked up"; the reviewer reads it: no figures for the failed part †.
- [ ] User changes **before the first send**: A composes a question (or has just recorded), another tab logs in as B, Send is clicked while B's session is valid → 409 `user_changed`, 0 model calls, 0 speech-to-text calls †.
- [ ] User changes midway: while waiting for an answer, a different account logs in in another browser tab → the old question is not resent under the new user's name; the old user's late response is not shown; a session refresh that keeps the same user → resent exactly once †.
- [ ] "Seen" route: only M3 on, M2 not configured (no card-signing key, M2 switch off) → records for the right user; recording for someone else (identity in the body) or for a browser family not on the list → blocked; `m3_enabled` off → blocked †.
- [ ] Checks per route: every route has a failing case for each applicable check. Confirmation route: missing card-signing key → 503 `disabled`; swap card ID A for card ID B (same owner, still valid) but keep A's signature → blocked, 0 records written; model key revoked → a valid card still writes correctly. Speech-to-text route: speech-to-text while the user has a chat turn running → no `busy`, question count unchanged; speech-to-text spending cap reached → 429 before the audio is sent (the fake service receives 0 requests); send N+1 malformed files in one minute → attempt N+1 gets 429 `rate` before the body is read †.
- [ ] Status route: the response has `Cache-Control: no-store`; locked / departed account → "unavailable"; switch turned off → the next read sees it off. Speech-to-text route: an unauthenticated request declaring a length over `BODY_CAP` → refused, body bytes read = 0; unauthenticated with a valid declared length → 401, body bytes read = 0 †.
- [ ] With both M1 and M2 on: a read-mode turn with `search_documents` and `propose_*` in both orders and in the same parallel batch → 0 cards; a tool outside the mode returns a "not on the list" error and does not run †.
