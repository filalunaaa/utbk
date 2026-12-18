import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { resolveNaroTutorAccess } from "./naro-access.js";

const workerSource = readFileSync(new URL("./index.js", import.meta.url), "utf8");
const clientSource = readFileSync(new URL("../js/naro-ai.js", import.meta.url), "utf8");
const configSource = readFileSync(new URL("../wrangler.jsonc", import.meta.url), "utf8");

test("allows every authenticated student when the admin lookup is empty", () => {
  assert.deepEqual(resolveNaroTutorAccess({ id: "student-uuid" }, []), {
    allowed: true,
    userId: "student-uuid",
    isAdmin: false
  });
});

test("retains admin classification only for the matching account", () => {
  assert.deepEqual(
    resolveNaroTutorAccess({ id: "admin-uuid" }, [{ user_id: "admin-uuid" }]),
    { allowed: true, userId: "admin-uuid", isAdmin: true }
  );
});

test("does not grant admin treatment from another user's row", () => {
  assert.deepEqual(
    resolveNaroTutorAccess({ id: "student-uuid" }, [{ user_id: "other-user" }]),
    { allowed: true, userId: "student-uuid", isAdmin: false }
  );
});

test("rejects a missing or malformed authenticated identity", () => {
  assert.equal(resolveNaroTutorAccess(null, []).allowed, false);
  assert.equal(resolveNaroTutorAccess({ id: "" }, []).allowed, false);
  assert.equal(resolveNaroTutorAccess({ id: 42 }, []).allowed, false);
});

test("Worker no longer requires an admin record or pilot allowlist to call tutor", () => {
  assert.match(workerSource, /resolveNaroTutorAccess\(user, adminRows\)/);
  assert.match(workerSource, /reserveNaroUsage\(env, \{ userId: access\.userId, isAdmin: access\.isAdmin \}\)/);
  assert.doesNotMatch(workerSource, /NARO_QUOTA_TEST_USER_IDS/);
  assert.doesNotMatch(workerSource, /NARO AI masih dalam tahap uji coba terbatas/);
});

test("regular practice context is no longer gated by the ADMIN frontend flag", () => {
  const start = clientSource.indexOf("function setContext(");
  const end = clientSource.indexOf("\n  // The launcher is portaled", start);
  assert.ok(start >= 0 && end > start, "setContext function must be present");
  const setContextSource = clientSource.slice(start, end);
  assert.match(setContextSource, /const isPractice = mode === "latihan"/);
  assert.match(setContextSource, /if \(!isPractice \|\| !soal\)/);
  assert.doesNotMatch(setContextSource, /ADMIN/);
});

test("no obsolete pilot allowlist remains in production or preview config", () => {
  assert.doesNotMatch(configSource, /NARO_QUOTA_TEST_USER_IDS/);
});
