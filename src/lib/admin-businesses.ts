import type { Business, CreateBusinessRequest } from "@/lib/api-client";
import { apiGet, apiSend } from "@/lib/api-fetch";

/**
 * Admin onboarding of a business together with its owner (M21, back#73).
 *
 * An admin creates a business with the owner's email, or invites an owner for
 * a business the admin already owns. The backend creates (or finds) the
 * BUSINESS user, moves the business to them, and emails the same single-use
 * set-password link as the influencer manual-add (M28).
 *
 * These calls go through `apiFetch` because `specs/api_contract.openapi.yaml`
 * does not describe back#73 yet. Once the contract is refreshed, regenerate
 * `src/lib/api-client` and replace this file with the generated calls.
 *
 * Field names `owner_email`, `invite_sent` and the invite-owner route come from
 * platform#40. `owner_role` on list rows is an assumption to confirm against
 * back#73; when it is missing, `isAdminOwned` falls back to comparing the owner
 * with the signed-in admin.
 */
export type CreateBusinessWithOwnerRequest = CreateBusinessRequest & {
    /** The owner to invite. Omit to keep the business on the admin's account. */
    owner_email?: string;
};

export type AdminBusiness = Business & {
    /** The owner's email, when the API includes it. */
    owner_email?: string | null;
    /** The owner's role (ADMIN for a business no owner has claimed yet). */
    owner_role?: string | null;
    /** Whether the set-password email went out (create and invite-owner responses). */
    invite_sent?: boolean;
};

export function listBusinesses(): Promise<AdminBusiness[]> {
    return apiGet<AdminBusiness[]>("/businesses");
}

export function createBusiness(body: CreateBusinessWithOwnerRequest): Promise<AdminBusiness> {
    return apiSend<AdminBusiness>("/businesses", "POST", body);
}

/**
 * Invite `email` to own business `id` and send them the set-password link.
 * Also used to resend the invite when the first email didn't go out.
 */
export function inviteBusinessOwner(id: string, email: string): Promise<AdminBusiness> {
    return apiSend<AdminBusiness>(
        `/admin/businesses/${encodeURIComponent(id)}/invite-owner`,
        "POST",
        { email }
    );
}

/** True while the business still belongs to an admin account (no owner invited). */
export function isAdminOwned(business: AdminBusiness, adminUserId: string | undefined): boolean {
    if (business.owner_role) return business.owner_role === "ADMIN";
    return adminUserId !== undefined && business.owner_id === adminUserId;
}
