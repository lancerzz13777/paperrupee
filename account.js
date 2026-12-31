/* Optional login. Email and password go to Firebase Authentication, and a copy of the person's progress to Firestore (both Google, free plan).
   Plain web requests, no Google code inside the app. Nobody has to sign in: without it everything stays on the phone.
   Off until `key` and `project` are filled in (README.md, "Login"). They're public by design: firestore.rules is what keeps people's progress apart. */
(function (root) {
  "use strict";
  const CLOUD = { key: "", project: "", login: "https://identitytoolkit.googleapis.com", token: "https://securetoken.googleapis.com", data: "https://firestore.googleapis.com" };
  const KEY = "dry-run-account";
  const SAY = {
    EMAIL_EXISTS: "There's already an account with this email. Sign in instead.", INVALID_EMAIL: "That email doesn't look right.", MISSING_PASSWORD: "Type your password.",
    INVALID_LOGIN_CREDENTIALS: "The email or password is wrong.", INVALID_PASSWORD: "The email or password is wrong.", EMAIL_NOT_FOUND: "The email or password is wrong.",
    WEAK_PASSWORD: "Use a longer password.", PASSWORD_DOES_NOT_MEET_REQUIREMENTS: "Use a longer password.", USER_DISABLED: "This account is switched off. Write to us (see Privacy).", TOO_MANY_ATTEMPTS_TRY_LATER: "Too many tries. Wait a few minutes.",
  };
  const OVER = /^(TOKEN_EXPIRED|USER_DISABLED|USER_NOT_FOUND|INVALID_REFRESH_TOKEN|INVALID_GRANT)/; // signed out for good, for example after a new password
  const fail = (code, text) => Object.assign(new Error(text), { code });

  /** Who is signed in: { uid, email, refresh, at, fp }. Read fresh each time, as another tab may have changed it.
      at: the version of the saved copy this device last saw. fp: what the progress looked like then.
      fresh: just signed in, so a missing copy means "make one", not "the account was deleted". */
  const who = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
  const note = (x) => localStorage.setItem(KEY, JSON.stringify({ ...who(), ...x }));
  let pass = null; // short-lived, only in memory

  async function ask(url, options) {
    let r;
    try { r = await fetch(url, { ...options, signal: AbortSignal.timeout(12e3) }); } catch { throw fail("offline", "No internet, or the login service didn't answer. Try again."); }
    const body = await r.json().catch(() => ({}));
    if (r.ok) return body;
    const code = String(body.error?.message || body.error || r.status);
    throw Object.assign(fail(code, SAY[code.split(" ")[0]] || "That didn't work. Try again in a few minutes."), { status: r.status, reason: body.error?.status });
  }
  const post = (what, body) => ask(`${CLOUD.login}/v1/accounts:${what}?key=${CLOUD.key}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const keep = (id, uid, seconds) => { pass = { id, uid, until: Date.now() + (seconds - 60) * 1000 }; return id; };

  /** what: "signUp" for a new account, "signInWithPassword" for an old one. */
  async function enter(what, email, password) {
    const r = await post(what, { email, password, returnSecureToken: true }), had = who();
    keep(r.idToken, r.localId, +r.expiresIn);
    // the same person again on this device: remember what was already saved
    localStorage.setItem(KEY, JSON.stringify({ ...(had?.uid === r.localId ? had : {}), uid: r.localId, email: r.email || email, refresh: r.refreshToken, fresh: true }));
  }
  const forgot = (email) => post("sendOobCode", { requestType: "PASSWORD_RESET", email }).catch((e) => { if (!/^EMAIL_NOT_FOUND/.test(e.code)) throw e; }); // don't tell strangers who has an account
  const forget = () => { pass = null; localStorage.removeItem(KEY); };
  async function token() {
    const m = who();
    if (!m?.refresh) throw fail("over", "Sign in again to keep saving.");
    if (pass?.uid === m.uid && Date.now() < pass.until) return pass.id;
    try {
      const r = await ask(`${CLOUD.token}/v1/token?key=${CLOUD.key}`, { method: "POST", body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: m.refresh }) });
      if (who()?.uid === m.uid) note({ refresh: r.refresh_token });
      return keep(r.id_token, m.uid, +r.expires_in);
    } catch (e) {
      if (!OVER.test(e.code)) throw e;
      if (who()?.uid === m.uid) note({ refresh: "" });
      throw fail("over", "Sign in again to keep saving.");
    }
  }

  // ---- the saved copy: one document per person, holding the app's own state as text
  const docs = () => `projects/${CLOUD.project}/databases/(default)/documents`, place = (uid) => `${CLOUD.data}/v1/${docs()}/saves/${uid}`;
  const signed = async (more) => ({ headers: { Authorization: `Bearer ${await token()}`, "Content-Type": "application/json" }, ...more });
  async function get(uid) {
    let d;
    try { d = await ask(place(uid), await signed()); } catch (e) { if (e.status === 404) return null; throw e; }
    let state; try { state = JSON.parse(d.fields.state.stringValue); } catch { /* handled below */ }
    if (state?.v !== 1) throw fail("strange", "Your saved copy needs a newer version of the app.");
    return { at: d.updateTime, state };
  }
  /** Saves, unless another device saved in between: then it gives false and changes nothing. at: the version to replace, or null for the first one. */
  async function put(uid, s, at) {
    const fp = print(s), text = JSON.stringify(s);
    note({ sent: fp }); // if the answer gets lost, this tells us later that the saved copy is ours
    let d;
    const write = { update: { name: `${docs()}/saves/${uid}`, fields: { state: { stringValue: text } } }, currentDocument: at ? { updateTime: at } : { exists: false } }; // not as a PATCH: there Google's test server ignores the version
    try { d = (await ask(`${CLOUD.data}/v1/${docs()}:commit`, await signed({ method: "POST", body: JSON.stringify({ writes: [write] }) }))).writeResults[0]; }
    catch (e) { if (e.status === 404 || e.status === 409 || e.reason === "FAILED_PRECONDITION") return false; throw e; }
    if (who()?.uid === uid) note({ at: d.updateTime, fp, sent: fp, saved: Date.now(), fresh: false });
    return true;
  }

  /** A short mark of what the person did. Things the app does by itself (safety sells, running strategies, scores) are left out:
      every device works those out from the same prices, so they must not count as a change. */
  function print(s) {
    const t = JSON.stringify([s.startedAt, s.start, s.nextId, s.closed.filter((x) => x.how === "you").length, s.rounds.length, s.rounds[s.rounds.length - 1]?.keep, s.name, s.friends, s.marks, s.plans, s.runs.map((r) => r.id), s.edits || 0]); // edits: a changed safety sell or a cancelled order
    let h = 5381, g = 52711;
    for (let i = 0; i < t.length; i++) { h = (h * 33) ^ t.charCodeAt(i); g = (g * 31) ^ t.charCodeAt(i); }
    return (h >>> 0).toString(36) + "." + (g >>> 0).toString(36);
  }
  const used = (s) => s.nextId > 1 || s.rounds.length > 0 || s.plans.length > 0 || s.runs.length > 0 || Object.values(s.marks).some((l) => l.length > 0);
  const changed = (s) => { const m = who(); return !!m && print(s) !== m.fp; };

  /** Makes this device and the saved copy the same. s: the progress here, or null.
      Gives {} when they are, { take } when the saved copy should replace what's here, or { clash } when both moved on and the person must choose. */
  async function sync(s) {
    const m = who(), here = s && print(s);
    if (s && m.at && here !== m.fp && await put(m.uid, s, m.at)) return {};
    const doc = await get(m.uid), now = who();
    if (now?.uid !== m.uid) return {}; // signed out while we waited
    if (!doc) {
      if (!now.at || now.fresh) { if (s && !await put(m.uid, s, null)) throw fail("again", "Another device saved at the same moment. Trying again."); return {}; }
      note({ refresh: "", at: null, fp: null }); pass = null; // the account was deleted on another device: don't bring its data back
      throw fail("over", "Sign in again to keep saving.");
    }
    if (now.fresh) note({ fresh: false });
    if (doc.at === now.at) {
      if (s && here !== now.fp) throw fail("refused", "Your latest changes couldn't be saved. Trying again."); // the save was turned down although nobody else changed anything
      return {};
    }
    const there = print(doc.state);
    if (s && (there === here || there === m.sent)) { note({ at: doc.at, fp: there, saved: Date.now() }); return {}; } // ours after all: a lost answer, or another tab
    return !s || here === now.fp || !used(s) ? { take: doc } : { clash: doc };
  }
  const took = (doc) => note({ at: doc.at, fp: print(doc.state), saved: Date.now() });
  const keepMine = async (s, doc) => { if (!await put(who().uid, s, doc.at)) throw fail("again", "Another device saved at the same moment. Try again."); };
  /** Deletes the saved copy and the login. The password is asked again, so nobody can do it on an unlocked phone. */
  async function erase(password) {
    const { uid, email } = who();
    await enter("signInWithPassword", email, password);
    if (who().uid !== uid) throw fail("other", "That's another account.");
    await ask(place(uid), await signed({ method: "DELETE" }));
    await post("delete", { idToken: await token() });
    forget();
  }
  root.Account = { CLOUD, KEY, on: () => !!(CLOUD.key && CLOUD.project), who, enter, forgot, forget, sync, took, keepMine, erase, changed, print };
})(typeof window === "undefined" ? globalThis : window);
