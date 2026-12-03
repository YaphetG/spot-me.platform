// Run with `npm test` (Node's built-in test runner; Node strips the types).
import { test } from "node:test";
import assert from "node:assert/strict";
import { isAdminOwned } from "./business-owner.ts";

const ADMIN_ID = "admin-1";

test("a business whose owner role is ADMIN is admin-owned", () => {
    assert.equal(isAdminOwned({ owner_id: "someone", owner_role: "ADMIN" }, ADMIN_ID), true);
});

test("a business owned by a BUSINESS user is not admin-owned, even for its admin", () => {
    assert.equal(isAdminOwned({ owner_id: ADMIN_ID, owner_role: "BUSINESS" }, ADMIN_ID), false);
});

test("without a role, the signed-in admin's own businesses are admin-owned", () => {
    assert.equal(isAdminOwned({ owner_id: ADMIN_ID }, ADMIN_ID), true);
    assert.equal(isAdminOwned({ owner_id: "owner-2", owner_role: null }, ADMIN_ID), false);
});

test("without a role or a signed-in admin, nothing is treated as admin-owned", () => {
    assert.equal(isAdminOwned({ owner_id: ADMIN_ID }, undefined), false);
});
