# SlotPilot architecture

## Overview

SlotPilot is a Vite-built React single-page application. The browser entry point mounts the app, and React Router selects feature pages. The frontend talks directly to Supabase for authentication, database queries, and student document storage. A Supabase Edge Function is configured to upload files to Google Drive, though no frontend invocation of that function was found. Firebase Hosting is configured to serve the Vite `dist` output.

## Architecture diagram

```mermaid
flowchart TB
    Visitor["Student / employer / visitor"]
    Hosting["Firebase Hosting<br/>serves dist (configured)"]
    Browser["Browser"]
    Entry["src/main.jsx<br/>mounts React app"]
    App["src/App.jsx<br/>providers, shared UI, routes"]
    Features["Feature pages and components<br/>education, visa, community,<br/>student and employer portals"]
    SupabaseClient["Supabase JS client(s)"]
    Auth["Supabase Auth"]
    DB["Supabase Database<br/>application and reference data"]
    Storage["Supabase Storage<br/>student documents"]
    Edge["Supabase Edge Function<br/>upload-to-drive"]
    Drive["Google Drive API"]
    Pixel["Meta Pixel<br/>optional browser analytics"]

    Visitor --> Hosting
    Hosting --> Browser
    Browser --> Entry --> App --> Features
    Features --> SupabaseClient
    SupabaseClient --> Auth
    SupabaseClient --> DB
    SupabaseClient --> Storage
    Edge --> Drive
    App -. "when VITE_META_PIXEL_ID is set<br/>and metaPixel is available" .-> Pixel
```

The Google Drive function is shown as a separate configured backend capability: the frontend source does not currently invoke it.

## Components and responsibilities

- **Application bootstrap and routing:** [`src/main.jsx`](../src/main.jsx) mounts [`App`](../src/App.jsx). `App` configures React Query, tooltips, toast notifications, browser routing, theme initialization, scroll handling, and routes for education, visa, community, student, employer, and policy pages.
- **Feature UI:** `src/pages/` contains route-level pages; `src/components/` contains the student/employer experiences and shared interface components. UI primitives are under `src/components/ui/`.
- **Supabase client access:** [`src/integrations/supabase/client.ts`](../src/integrations/supabase/client.ts) creates a typed client used by most authenticated and data-backed features. [`src/utils/supabaseClient.js`](../src/utils/supabaseClient.js) is a second client path that reads Vite environment variables and is used by `VisaApplication`. Keep in mind these clients have different configuration behavior.
- **Supabase services:** Student and employer sign-in use Supabase Auth. Feature pages query application/reference tables directly; examples include the student dashboards, employer dashboard, `JourneyForm`, college listing, visa services, and visa application. `StudentDashboardNew` also reads/writes the `student_documents` table and uploads files to Supabase Storage.
- **Google Drive integration:** [`supabase/functions/upload-to-drive/index.ts`](../supabase/functions/upload-to-drive/index.ts) obtains Google credentials from server-side environment secrets, then creates/finds a student folder and uploads a file through the Google Drive API. [`supabase/config.toml`](../supabase/config.toml) explicitly enables JWT verification for this function. `test-drive` checks Google Drive credentials/connectivity; no frontend call to either function was found.
- **Hosting and build:** [`vite.config.ts`](../vite.config.ts) configures Vite, React, and the `@` source alias. [`firebase.json`](../firebase.json) sets Firebase Hosting's public directory to `dist`; [`.firebaserc`](../.firebaserc) selects the default Firebase project.
- **Optional analytics:** `App` checks `VITE_META_PIXEL_ID` and calls `metaPixel.init` and `metaPixel.pageView` when available. The global's source/loading mechanism was not found in the inspected application source.

## Key data flows

1. A request reaches Firebase Hosting (as configured) and loads the Vite-built frontend. `main.jsx` mounts `App`, which renders the matching route.
2. Sign-in and account-related screens call Supabase Auth from the browser. Feature components then query Supabase tables using the authenticated client.
3. The student dashboard stores document records in Supabase and uploads/removes document files in Supabase Storage.
4. The `upload-to-drive` Edge Function accepts file data and student identity, obtains a Google OAuth access token from configured server secrets, and uploads to Google Drive. The code exists, but frontend wiring was not found.

## Assumptions and open questions

- Firebase Hosting is configured to serve `dist`; this repository inspection does not establish whether or where a live deployment currently exists.
- The project has two Supabase client modules with different setup and failure behavior. Confirm whether both are intentionally needed and whether they should share configuration.
- Google Drive upload is implemented as an Edge Function, but its caller and intended user flow are unclear from the frontend code.
- `App` initializes Meta Pixel only when an ID is configured, but the source of the `metaPixel` global is not evident in the inspected files.
- A React Query provider is present, but feature data access found here uses direct Supabase calls rather than React Query hooks.
