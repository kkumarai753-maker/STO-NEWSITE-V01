@frontend/AGENTS.md

# Website changes must stay editable from the admin panel (owner's standing rule)

Whenever the public website (sunrisetechorigin.com, `frontend/`) gets new or changed content — a new
section, page, slider, picture set, list, form wording, contact detail — also make it editable in
the admin panel (`/admin`) and stored by the backend, in the same change. Do not hard-code content
that the owner may want to edit later.

How, following the existing pattern:

1. **Backend** (`backend/app/schemas/content.py`): add a schema to `SETTINGS` (one document, e.g.
   a section's texts) or `COLLECTIONS` (a list of items, e.g. cards). Validation lives here; extend
   `backend/tests/test_content.py`. No new table is needed for content; add an Alembic migration only
   for new tables/columns. Production runs migrations on start-up (`AUTO_MIGRATE=true`).
2. **Shapes and defaults** (`frontend/lib/content/types.ts`, `frontend/lib/content/defaults.ts`): add
   the type and the built-in content (the current text and images), used whenever nothing is saved.
3. **Admin editor** (`frontend/lib/content/sections.ts`): add a `Section` with its fields. The
   generic editor, media picker, ordering and show/hide work automatically. If it belongs in the
   content hub, add its key to `HUB` in `frontend/app/admin/(panel)/content/page.tsx`.
4. **Website**: read it on the server with `getSetting(key)` / `getCollection(key)` from
   `frontend/lib/server/content.ts` (client components get it as props, or via `useBusiness()` for
   business info). Never break the page if the backend is down: the helpers fall back to the built-in content.
5. **Pictures**: use image fields (media library uploads are served from `/media/<id>`).
6. Check: backend pytest, `npx tsc --noEmit`, `npx eslint`, `npm run build`, and an admin edit →
   website check. Pushing to `main` deploys both the website and the backend automatically on Vercel.

New enquiry or feedback forms must save through the backend (`saveContactSubmission` with a form
`source`), so submissions appear under Enquiries & feedback, trigger email alerts and export to Excel.
