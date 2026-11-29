# Prompt: Add a Visitors module to Upskill Management MIS

Copy everything below the line into a new Claude session opened in the **Upskill Management MIS** project folder.

---

I want to add a **Visitors** module (a front-desk visitor register) to this Upskill Management MIS project. Staff enter each visitor who comes to the institute, check them in and out, and track today's records, past days and totals.

## Before writing any code
1. Look at how this project is built: backend framework, database, auth and roles, folder structure, how existing list pages, forms, tables, stat cards and charts are made. **Follow the same patterns and reuse the existing components**; don't add new libraries unless there is no other way, and ask me first.
2. Tell me in a few lines what you found and your plan, and ask before any big architectural change.
3. Keep the code beginner-friendly: short comments at the top of each file explaining what it does, clear names, no clever tricks.
4. Work one piece at a time: backend first and test it, then the page, then check it in the browser.
5. Every number must come from real data in the database. No fake or placeholder stats.

## Who can use it
- Admin: full access (add, edit, check out, delete, export).
- If this project has a front-desk / receptionist / staff role, give them add, edit and check out (no delete). Ask me if unsure.
- Trainees/students: no access. Enforce this on the backend, not only by hiding the menu item.

## Data for each visitor
| Field | Rules |
|---|---|
| name | required, max 80 chars |
| phone | required, max 30 chars |
| idNumber | optional (CNIC / ID card), max 40 |
| purpose | required, one of: `course-inquiry` (Course inquiry), `enrollment` (Enrollment / admission), `guardian-meeting` (Parent / guardian meeting), `trainer-meeting` (Trainer meeting), `interview` (Interview), `delivery` (Delivery / vendor), `official` (Official / inspection visit), `other` (Other) |
| host | optional link to a staff/trainer user they came to meet |
| hostName | text; filled from the host's name, or typed when "Someone else" is chosen (e.g. "Accounts office") |
| course | optional link to a course/program they asked about, if this project has courses |
| visitorsCount | number of people in the group, 1–50, default 1 |
| checkIn | date-time, default now; can be set earlier for back-entry; never in the future (allow 5 min clock drift) |
| checkOut | date-time or empty (empty = still inside); can't be before checkIn or in the future |
| notes | optional, max 500 |
| createdBy | the logged-in user who entered it |

`status` is **calculated** from checkOut ("inside" / "checked-out"), not stored, so it can't go out of date. Add database indexes on `checkIn` and on `checkOut + checkIn`.

## Backend endpoints (adapt paths to this project's style)
- `GET /visitors?from=&to=&search=&purpose=&status=&before=&page=&limit=`: paginated list, newest check-in first. Search matches name, phone, ID number and hostName. status = `inside`, `checked-out`, or `not-checked-out` (still inside but checked in before `before`, which is usually the start of today; this one ignores from/to).
- `GET /visitors/export?<same filters>`: every matching row (max 5000) for CSV download.
- `GET /visitors/stats?from=&to=&tz=&todayStart=`: for the selected range: total entries, total people (sum of visitorsCount), checked out, still inside, average stay in minutes (checked-out only), previous-period total (same length just before `from`) and change %, busiest hour, counts by purpose, counts for all 24 hours. Plus, ignoring the range: inside now (entries and people) and how many were never checked out from before `todayStart`.
- `GET /visitors/daily?range=7|30|90&tz=`: one point per day, `{ date, previousDate, current, previous, people }`, plus totals and change % (this period vs the previous one).
- `POST /visitors`: add (check in).
- `PUT /visitors/:id`: edit any field, including fixing checkIn/checkOut; `checkOut: null` re-opens a visit checked out by mistake.
- `PATCH /visitors/:id/checkout`: check out now; error if already checked out.
- `DELETE /visitors/:id`: admin only.

**Dates and time zones (important):** "today" means the institute's day, not the server's. The browser sends exact ISO `from`/`to` moments for the range (end is exclusive) and its time zone name (`Intl.DateTimeFormat().resolvedOptions().timeZone`). The backend validates the tz (fall back to UTC if invalid) and uses it when grouping by day and hour. Return clear 400 errors for bad dates, a range where to ≤ from, an invalid id, and validation failures; 404 when a visitor doesn't exist.

## The Visitors page (top to bottom)
1. **Header**: title, short description, "Export CSV" button, "Add visitor" button.
2. **Date range pills**: Today · Yesterday · This week (starts Monday) · This month · Custom (two date pickers). Keep the selected range and filters in the URL so a refresh keeps them. Switching to Custom starts from the range currently shown.
3. **Warning bar**: "N visitors from earlier days were never checked out" with a "Show them" button that filters the table.
4. **Stat cards** for the selected range: Visitors (with ↑/↓ % vs the previous period and the people count), Inside now, Checked out (plus how many are still inside), Busiest hour, Average stay.
5. **Charts**: daily visitors line/area chart (7/30/90 days, this period vs last) and a donut of visits by purpose.
6. **Inside right now**: list with name (+group size), purpose and host, "since 10:15 AM" (or a red "Since Nov 27" chip if it's from an earlier day), and a Check out button. Next to it, a **busiest hours** bar chart (show at least 8 AM–5 PM).
7. **Visitor records table**: search box, purpose and status filters, pagination. Columns: Visitor (name + phone), Purpose (+ notes), To meet, People, Check in, Check out (time, or a "Check out" button), Stay ("45 min", "1h 20m so far"), Status chip (Inside / Checked out / red Not checked out), row menu (Check out now, Edit, Delete with confirmation).
8. **Daily summary**: one row per day for the chart's range, newest first: day name and date, visitors (with a small bar), people, and a "View" button that opens that day's records.
9. **Add/Edit form** (modal): all fields above; "Person to meet" dropdown grouped by role with a "Someone else (type it)" option; check-in defaults to now with a hint "change it if they arrived earlier"; check-out only when editing ("leave empty if still inside"). Validate on the client too and show server errors in the form. Show a success toast after saving.
10. **CSV export**: everything matching the current range and filters: Name, Phone, ID number, Purpose, Person to meet, People, Check in, Check out, Stay (minutes), Status, Notes, Entered by.
11. After any add, edit, check-out or delete, refresh the stats, charts, inside-now list and table.

Add a **Visitors** item to the sidebar for the allowed roles, and a route for the page.

## Checking it works
- Test every endpoint: wrong role gets 403, validation errors, future check-in rejected, double check-out rejected, check-out before check-in rejected, filters and search, stats numbers, daily points, export. Delete any test data you create.
- Open the page in the browser, add a visitor, check them out, edit, delete, try each date range and the custom range, and export a CSV. Check the browser console for errors.
- Don't restart or kill a server I'm running myself; start your own copy on another port if needed.
- When done, tell me what you changed, file by file, in plain words. Don't commit until I ask.

Optional, only if it fits easily: a "Visitors today" stat card on the admin dashboard linking to the Visitors page.
