
import MicrosoftEntraID from 'next-auth/providers/microsoft-entra-id';
import type { NextAuthConfig } from "next-auth"

export const authConfig = {
    providers: [
        MicrosoftEntraID({
            clientId: process.env.AUTH_MICROSOFT_ENTRA_ID_ID || process.env.AUTH_MICROSOFT_ID,
            clientSecret: process.env.AUTH_MICROSOFT_ENTRA_ID_SECRET || process.env.AUTH_MICROSOFT_SECRET,
            issuer: `https://login.microsoftonline.com/${process.env.AUTH_MICROSOFT_ENTRA_ID_TENANT_ID || 'common'}/v2.0`,

            authorization: {
                params: {
                    scope: 'openid profile email User.Read Calendars.Read offline_access',
                },
            },
        }),
    ],
    callbacks: {
        authorized({ auth }) {
            // Logic for middleware to determine if user is authorized
            return !!auth?.user;
        },
    },
} satisfies NextAuthConfig
