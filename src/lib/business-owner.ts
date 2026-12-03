/**
 * Who owns a business, as the admin businesses list shows it (M21).
 *
 * Kept free of app imports so the unit test can run it with plain `node --test`.
 */

/**
 * True while the business still belongs to an admin account, so the list
 * offers "Invite owner". Uses the owner's role when the API sends it, and
 * otherwise compares the owner with the signed-in admin.
 */
export function isAdminOwned(
    business: { owner_id: string; owner_role?: string | null },
    adminUserId: string | undefined
): boolean {
    if (business.owner_role) return business.owner_role === "ADMIN";
    return adminUserId !== undefined && business.owner_id === adminUserId;
}
