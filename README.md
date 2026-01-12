# Availability Emailer

A Next.js application that connects to your Microsoft Outlook calendar to compute and display open meeting slots, generate email-ready availability blocks, and create "Add to calendar" links.

## Features

- 🔐 **Secure Microsoft authentication** with OAuth 2.0 and automatic token refresh
- 📅 **Calendar integration** via Microsoft Graph API (read-only access)
- ⏰ **Customizable availability** with working hours and meeting duration settings
- 📧 **Email-ready output** formatted for easy copy/paste
- 🔗 **ICS calendar links** for one-click meeting scheduling
- 🛡️ **Privacy-focused** - no calendar data stored on servers

## Prerequisites

- Node.js 18+
- npm or yarn
- A Microsoft account (personal or work/school)

## Microsoft App Registration

Before running the app, you need to register it in the Microsoft Entra admin center:

### 1. Create the App Registration

1. Go to [Microsoft Entra admin center](https://entra.microsoft.com)
2. Navigate to **Identity** → **Applications** → **App registrations**
3. Click **New registration**
4. Enter the following:
   - **Name**: `Availability Emailer` (or your preferred name)
   - **Supported account types**: Choose based on your needs:
     - "Accounts in any organizational directory and personal Microsoft accounts" for broadest access
     - "Accounts in this organizational directory only" for work/school only
   - **Redirect URI**:
     - Platform: **Web**
     - URL: `http://localhost:3000/api/auth/callback/microsoft-entra-id`
5. Click **Register**

### 2. Configure API Permissions

1. In your app registration, go to **API permissions**
2. Click **Add a permission** → **Microsoft Graph** → **Delegated permissions**
3. Add these permissions:
   - `User.Read` - Sign in and read user profile
   - `Calendars.Read` - Read user calendars
   - `offline_access` - Maintain access to data (for refresh tokens)
4. Click **Add permissions**

> **Note**: For personal Microsoft accounts, admin consent is not required. For work/school accounts, an admin may need to grant consent.

### 3. Create a Client Secret

1. Go to **Certificates & secrets**
2. Click **New client secret**
3. Add a description (e.g., "Development secret")
4. Choose an expiration (recommended: 12 months for dev, shorter for production)
5. Click **Add**
6. **Copy the secret value immediately** - you won't be able to see it again!

### 4. Note Your App IDs

From the **Overview** page, copy:

- **Application (client) ID** - this is your `AUTH_MICROSOFT_ENTRA_ID_ID`
- **Directory (tenant) ID** - this is your `AUTH_MICROSOFT_ENTRA_ID_TENANT_ID` (or use `common` for multi-tenant)

## Environment Setup

1. Copy the example environment file:

```bash
cp .env.example .env
```

2. Fill in your environment variables:

```env
# Database
DATABASE_URL="file:./dev.db"

# NextAuth
AUTH_SECRET="your-auth-secret-here"  # Generate with: openssl rand -base64 32

# Microsoft Entra ID (Azure AD)
AUTH_MICROSOFT_ENTRA_ID_ID="your-client-id-from-step-4"
AUTH_MICROSOFT_ENTRA_ID_SECRET="your-client-secret-from-step-3"
AUTH_MICROSOFT_ENTRA_ID_TENANT_ID="common"  # Or your specific tenant ID

# Optional: Enable telemetry (disabled by default)
# NEXT_PUBLIC_TELEMETRY_ENABLED="true"
```

### Generate AUTH_SECRET

Run this command to generate a secure secret:

```bash
openssl rand -base64 32
```

## Installation

1. Install dependencies:

```bash
npm install
```

2. Generate Prisma client:

```bash
npx prisma generate
```

3. Create the database:

```bash
npx prisma db push
```

4. Start the development server:

```bash
npm run dev
```

5. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

```
src/
├── app/
│   ├── api/auth/[...nextauth]/  # NextAuth API routes
│   ├── auth/
│   │   ├── signin/              # Sign-in page
│   │   ├── error/               # Auth error page
│   │   └── consent/             # Permission consent page
│   ├── privacy/                 # Privacy policy page
│   ├── layout.tsx               # Root layout with providers
│   ├── page.tsx                 # Home page
│   └── providers.tsx            # Client-side providers
├── lib/
│   ├── graph-client.ts          # Microsoft Graph API client
│   ├── graph-errors.ts          # Graph API error types
│   ├── prisma.ts                # Prisma client singleton
│   └── telemetry.ts             # Optional telemetry hooks
├── auth.ts                      # NextAuth configuration
├── auth.config.ts               # Edge-compatible auth config
└── middleware.ts                # Route protection
```

## Token Storage & Security

- **Database storage**: OAuth tokens are stored in SQLite via Prisma
- **Encryption**: Tokens are encrypted at rest using the `AUTH_SECRET`
- **Automatic refresh**: Access tokens are refreshed automatically before expiry
- **Minimal scopes**: Only `User.Read` and `Calendars.Read` permissions requested

## Error Handling

The app handles common auth scenarios with user-friendly pages:

- **Session expired**: Prompts re-login
- **Consent required**: Redirects to consent flow
- **Token refresh failed**: Shows error with recovery options

## Deployment

### Production Redirect URI

When deploying, add your production URL as a redirect URI in the Microsoft app registration:

```
https://your-domain.com/api/auth/callback/microsoft-entra-id
```

### Environment Variables

Make sure to set all environment variables in your hosting platform:

- `DATABASE_URL` - Production database connection string
- `AUTH_SECRET` - Use a unique secret for production
- `AUTH_MICROSOFT_ENTRA_ID_ID`
- `AUTH_MICROSOFT_ENTRA_ID_SECRET`
- `AUTH_MICROSOFT_ENTRA_ID_TENANT_ID`

## License

MIT
