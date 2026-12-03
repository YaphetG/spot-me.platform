"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useRouter } from "next/navigation";
import { createBusiness, inviteBusinessOwner } from "@/lib/admin-businesses";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
    Form,
    FormControl,
    FormDescription,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form";
import { ArrowLeft, Loader2, Mail } from "lucide-react";
import Link from "next/link";
import { LocationFields } from "@/components/location-fields";
import { coordinatesSchema } from "@/lib/location";

const formSchema = coordinatesSchema.extend({
    name: z.string().min(2, "Name must be at least 2 characters"),
    description: z.string().optional(),
    website: z.string().optional(),
    owner_email: z
        .string()
        .trim()
        .email("Enter the owner's email address, or leave it empty.")
        .or(z.literal("")),
});

/** A business just created with an owner, and whether their invite went out. */
type Created = { id: string; name: string; ownerEmail: string; inviteSent: boolean };

export default function NewBusinessPage() {
    const router = useRouter();
    const [isLoading, setIsLoading] = useState(false);
    const [created, setCreated] = useState<Created | null>(null);
    const [isResending, setIsResending] = useState(false);

    const form = useForm<z.input<typeof formSchema>, unknown, z.output<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            name: "",
            description: "",
            website: "",
            owner_email: "",
            latitude: "",
            longitude: "",
        },
    });

    async function onSubmit(values: z.output<typeof formSchema>) {
        setIsLoading(true);
        try {
            const lat = values.latitude;
            const lng = values.longitude;
            const offset = 0.1; // Roughly a 10km bounding box
            const ownerEmail = values.owner_email || undefined;

            const business = await createBusiness({
                name: values.name,
                owner_email: ownerEmail,
                description: values.description || undefined,
                website: values.website || undefined,
                latitude: values.latitude,
                longitude: values.longitude,
                service_radius: {
                    type: "Polygon",
                    coordinates: [[
                        [lng - offset, lat - offset],
                        [lng + offset, lat - offset],
                        [lng + offset, lat + offset],
                        [lng - offset, lat + offset],
                        [lng - offset, lat - offset]
                    ]]
                }
            });

            toast.success("Business created!");
            if (!ownerEmail) {
                // No owner: the business stays on the admin's account, as before.
                router.push(`/admin/dashboard`);
                return;
            }
            setCreated({
                id: business.id,
                name: business.name,
                ownerEmail,
                inviteSent: business.invite_sent === true,
            });
        } catch (error) {
            console.error(error);
            toast.error("Failed to create business", {
                description: error instanceof Error ? error.message : undefined,
            });
        } finally {
            setIsLoading(false);
        }
    }

    async function resendInvite() {
        if (!created) return;
        setIsResending(true);
        try {
            const result = await inviteBusinessOwner(created.id, created.ownerEmail);
            const sent = result.invite_sent !== false;
            setCreated({ ...created, inviteSent: sent });
            if (sent) toast.success(`Invite sent to ${created.ownerEmail}`);
            else toast.error("The invite still wasn't sent. Try again shortly.");
        } catch (error) {
            console.error(error);
            toast.error("Failed to resend invite", {
                description: error instanceof Error ? error.message : undefined,
            });
        } finally {
            setIsResending(false);
        }
    }

    if (created) {
        return (
            <div className="max-w-2xl mx-auto p-8 space-y-6">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">{created.name} created</h1>
                    {created.inviteSent ? (
                        <p className="text-muted-foreground mt-2" role="status">
                            Invite sent to <span className="font-medium text-foreground">{created.ownerEmail}</span>.
                            They&apos;ll get a link to set a password and sign in to the business portal.
                        </p>
                    ) : (
                        <p className="text-destructive mt-2" role="alert">
                            The business was created for {created.ownerEmail}, but the invite email
                            wasn&apos;t sent.
                        </p>
                    )}
                </div>
                <div className="flex flex-wrap gap-4">
                    {!created.inviteSent && (
                        <Button onClick={resendInvite} disabled={isResending}>
                            {isResending ? (
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            ) : (
                                <Mail className="mr-2 h-4 w-4" />
                            )}
                            Resend invite
                        </Button>
                    )}
                    <Button variant="outline" onClick={() => router.push("/admin/businesses")}>
                        Back to businesses
                    </Button>
                    <Button
                        variant="ghost"
                        onClick={() => {
                            form.reset();
                            setCreated(null);
                        }}
                    >
                        Add another business
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-2xl mx-auto p-8">
            <div className="mb-8">
                <Link href="/admin/dashboard" className="text-muted-foreground hover:text-foreground inline-flex items-center mb-4">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back
                </Link>
                <h1 className="text-3xl font-bold tracking-tight">Add New Business</h1>
                <p className="text-muted-foreground mt-2">
                    Create a business profile and set its location.
                </p>
            </div>

            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    <FormField
                        control={form.control}
                        name="name"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Business Name</FormLabel>
                                <FormControl>
                                    <Input placeholder="Acme Corp" {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    <FormField
                        control={form.control}
                        name="description"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Description</FormLabel>
                                <FormControl>
                                    <Textarea placeholder="A brief description..." {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    <FormField
                        control={form.control}
                        name="website"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Website</FormLabel>
                                <FormControl>
                                    <Input type="url" placeholder="https://example.com" {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    <FormField
                        control={form.control}
                        name="owner_email"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Owner&apos;s email (optional)</FormLabel>
                                <FormControl>
                                    <Input type="email" placeholder="owner@example.com" {...field} />
                                </FormControl>
                                <FormDescription>
                                    {field.value?.trim()
                                        ? "We'll email the owner a link to set a password and sign in to the business portal."
                                        : "Without an owner, this business belongs to your admin account."}
                                </FormDescription>
                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    <LocationFields />

                    <div className="flex gap-4 pt-4">
                        <Button type="button" variant="outline" onClick={() => router.back()}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={isLoading}>
                            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Create Business
                        </Button>
                    </div>
                </form>
            </Form>
        </div>
    );
}
