import assert from "node:assert/strict";
import test from "node:test";
import { resolveNaroTutorAccess } from "./naro-access.js";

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
