"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { AdminBusiness, inviteBusinessOwner, isAdminOwned, listBusinesses } from "@/lib/admin-businesses";
import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Plus, Loader2, Mail } from "lucide-react";
import Link from "next/link";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow
} from "@/components/ui/table";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function BusinessesListPage() {
    const { user } = useAuth();
    const [businesses, setBusinesses] = useState<AdminBusiness[]>([]);
    const [loading, setLoading] = useState(true);
    const [inviting, setInviting] = useState<AdminBusiness | null>(null);

    const fetchBusinesses = useCallback(async () => {
        try {
            const data = await listBusinesses();
            setBusinesses(data);
        } catch (error) {
            console.error(error);
            toast.error("Failed to load businesses");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchBusinesses();
    }, [fetchBusinesses]);

    return (
        <div className="flex flex-col gap-6 p-8">
            <div className="flex items-center justify-between">
                <h1 className="text-3xl font-bold tracking-tight">Businesses</h1>
                <Link href="/admin/businesses/new">
                    <Button>
                        <Plus className="mr-2 h-4 w-4" />
                        Add Business
                    </Button>
                </Link>
            </div>

            {loading ? (
                <div className="flex justify-center p-8">
                    <Loader2 className="animate-spin h-6 w-6 text-primary" />
                </div>
            ) : (
                <div className="rounded-md border">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Name</TableHead>
                                <TableHead>Owner</TableHead>
                                <TableHead>Website</TableHead>
                                <TableHead>Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {businesses.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={4} className="text-center h-24 text-muted-foreground">
                                        No businesses found.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                businesses.map((business) => {
                                    const adminOwned = isAdminOwned(business, user?.id);
                                    return (
                                        <TableRow key={business.id}>
                                            <TableCell className="font-medium">{business.name}</TableCell>
                                            <TableCell>
                                                {adminOwned ? (
                                                    <span className="text-muted-foreground">Admin-owned</span>
                                                ) : (
                                                    business.owner_email ?? (
                                                        <span className="text-muted-foreground">Unknown</span>
                                                    )
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                {business.website ? (
                                                    <a href={business.website} target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline">
                                                        {business.website}
                                                    </a>
                                                ) : (
                                                    <span className="text-muted-foreground">N/A</span>
                                                )}
                                            </TableCell>
                                            <TableCell className="flex flex-wrap gap-2">
                                                <Link href={`/admin/campaigns/new?business_id=${business.id}`}>
                                                    <Button size="sm" variant="default">
                                                        <Plus className="mr-2 h-3 w-3" />
                                                        Create Campaign
                                                    </Button>
                                                </Link>
                                                {adminOwned && (
                                                    <Button size="sm" variant="outline" onClick={() => setInviting(business)}>
                                                        <Mail className="mr-2 h-3 w-3" />
                                                        Invite owner
                                                    </Button>
                                                )}
                                            </TableCell>
                                        </TableRow>
                                    );
                                })
                            )}
                        </TableBody>
                    </Table>
                </div>
            )}

            <InviteOwnerDialog
                business={inviting}
                onClose={() => setInviting(null)}
                onInvited={fetchBusinesses}
            />
        </div>
    );
}

/** Small form that invites an owner for an admin-owned business. */
function InviteOwnerDialog({
    business,
    onClose,
    onInvited,
}: {
    business: AdminBusiness | null;
    onClose: () => void;
    onInvited: () => Promise<void>;
}) {
    const [email, setEmail] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [isSending, setIsSending] = useState(false);

    function close() {
        setEmail("");
        setError(null);
        onClose();
    }

    async function submit(event: FormEvent) {
        event.preventDefault();
        if (!business) return;
        const address = email.trim();
        if (!EMAIL_PATTERN.test(address)) {
            setError("Enter the owner's email address.");
            return;
        }
        setIsSending(true);
        setError(null);
        try {
            const result = await inviteBusinessOwner(business.id, address);
            if (result.invite_sent === false) {
                toast.warning(`${business.name} now belongs to ${address}, but the invite email wasn't sent.`);
            } else {
                toast.success(`Invite sent to ${address}`);
            }
            close();
            await onInvited();
        } catch (e) {
            console.error(e);
            setError(e instanceof Error ? e.message : "Could not invite the owner.");
        } finally {
            setIsSending(false);
        }
    }

    return (
        <Dialog open={business !== null} onOpenChange={(open) => { if (!open) close(); }}>
            <DialogContent>
                <form onSubmit={submit} className="grid gap-4">
                    <DialogHeader>
                        <DialogTitle>Invite owner</DialogTitle>
                        <DialogDescription>
                            {business?.name} moves to this owner. They&apos;ll get an email with a link
                            to set a password and sign in to the business portal.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-2">
                        <Label htmlFor="invite-owner-email">Owner&apos;s email</Label>
                        <Input
                            id="invite-owner-email"
                            type="email"
                            autoComplete="off"
                            placeholder="owner@example.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            autoFocus
                        />
                        {error ? <p className="text-sm text-destructive">{error}</p> : null}
                    </div>
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={close}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={isSending}>
                            {isSending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Send invite
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
