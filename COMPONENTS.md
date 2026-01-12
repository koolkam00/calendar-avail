# Component Documentation

## Active Components

### Pages

- **[/](src/app/page.tsx)** - Home/landing page with links to settings and generate
- **[/generate](src/app/generate/page.tsx)** - Main availability generation interface
- **[/settings](src/app/settings/page.tsx)** - User preferences configuration

## Alternate Components (Not Currently Used)

The following components exist in the codebase but are **not currently used** in the routing structure. They represent alternative UI implementations that could be integrated if needed.

### [Dashboard.tsx](src/components/Dashboard.tsx)

Alternative dashboard implementation with these features:

- User email display and sign-out button
- Settings link
- Availability generation with `/api/generate` integration
- Copy-to-clipboard for email snippets
- Displays user's Microsoft account email

**Usage**: This component could replace the `/generate` page if you prefer a more dashboard-style interface with user profile information.

**Integration Example**:

```typescript
// In src/app/dashboard/page.tsx
import { auth } from '@/auth';
import Dashboard from '@/components/Dashboard';

export default async function DashboardPage() {
  const session = await auth();

  if (!session?.user) {
    redirect('/');
  }

  return <Dashboard user={session.user} />;
}
```

### [Landing.tsx](src/components/Landing.tsx)

Marketing-style landing page with these features:

- Professional hero section with "Beta Release" badge
- "Sign In with Microsoft" call-to-action buttons
- Feature highlights:
  - Private by Default
  - Timezone Aware
  - Zero Friction
- Full-height layout with header and footer

**Usage**: This component could replace the current home page (`/`) if you want a more polished marketing-focused landing experience.

**Integration Example**:

```typescript
// In src/app/page.tsx
import Landing from '@/components/Landing';

export default function Home() {
  return <Landing />;
}
```

## Design Decision: Why Keep Them?

These alternate components are intentionally kept in the codebase because:

1. **Future Flexibility**: They provide ready-to-use alternatives if you want to change the UI approach
2. **Reference Implementation**: They demonstrate different patterns for the same functionality
3. **No Harm**: Being unused doesn't cause issues - they're simply available options

## Recommendation

If you decide to:

- **Use them**: Follow the integration examples above
- **Remove them**: Delete `src/components/Dashboard.tsx` and `src/components/Landing.tsx`
- **Keep them**: No action needed - they remain available as alternatives

---

_Note: The current active pages (home, generate, settings) provide a simpler, more streamlined user experience. The alternate components offer more elaborate UI patterns if needed in the future._
