# EntryPass

Level reached: Level 3 features implemented. 29 of 29 acceptance checks marked as passed.

Tech stack: Laravel 12 (PHP), React, Bootstrap 5, Vite, PostgreSQL.

## Live demo and staff login

Website: https://entry-pass-nine.vercel.app/

Staff sign-in:https://entry-pass-nine.vercel.app/entrypass-staff

Seeded User Staff Credentials - Live Website

Organizer

Username: organizer 
Password: Iamorganizer.1

Door Staff 

Username: doorstaff
Password: Iamdoorstaff.1

## Local Setup and run

Install PHP 8.2+ with PDO PostgreSQL, Composer 2, Node.js 22 LTS, and PostgreSQL. Create a database named `entrypass`. From the project folder in PowerShell, run:

```powershell
Copy-Item .env.example .env
composer install
npm.cmd ci
php artisan key:generate
```

Set `DB_USERNAME` and `DB_PASSWORD` in `.env` to your PostgreSQL credentials. Then run:

```powershell
php artisan migrate --seed
npm.cmd run build
php artisan serve --host=localhost
```

Open [EntryPass locally](http://localhost:8000).

## Local seed data and staff login

The setup command loads two staff accounts and three events, including a fully booked 30-seat workshop. To load demo data into an already migrated local database, run `php artisan db:seed`.

At [staff sign-in](http://localhost:8000/entrypass-staff), use `staff` for organizer access or `door` for door staff. Both use `DEMO_STAFF_PASSWORD` from `.env`, which defaults to `EntryPass-Demo-2026` in the example file.

## Data model


events - Schedule, venue, capacity, publication status 
registrations - Event ID, attendee, seat, ticket code, status, check-in time and staff ID 
staff_users - Username, password hash, role 
audit_logs - Staff ID when applicable, action, affected record, timestamp
`sessions`, `cache`, `cache_locks` - Laravel session and cache storage

## Completed features

- Attendees can reserve free tickets, select seats, retrieve a QR ticket, cancel, or join a waitlist.
- Organizers can manage events and staff, promote waitlisted attendees, view counts and audit logs, and export attendance to CSV.
- Door staff can scan QR codes or enter ticket codes. Duplicate scans show the original check-in time.
- Registration and promotion emails include ticket links.

## Simultaneous registrations and check-ins

- **Last available spot.** Registration runs inside a Laravel `DB::transaction()`. Before counting occupied spots, EntryPass locks the event row with `lockForUpdate()` (PostgreSQL `SELECT ... FOR UPDATE`). If two people request the last spot, the second request waits for the first transaction to finish, then checks capacity again. Once the first booking commits, the second attendee can join the waitlist. If they did not opt in, the form prompts them to join.
- **Two scans of one ticket.** Check-in locks the event row and then the matching registration row in the same transaction. The first valid scan saves the check-in time. A simultaneous second scan waits, reads the saved status, and returns “Already checked in” with the original time.

## Known limitations

The interactive seat map supports 30-seat events. Check-in is limited to the event's start date in Philippine time. Local email goes to the application log unless SMTP is configured.

## Acceptance checklist

Project-reported result: **29/29 passed**.

### Level 1

1. Register for Cebu Dev Meetup 2026 on a phone-sized screen and see a QR ticket - passed

2. Scan the QR with any phone QR app: it shows the same ticket code - passed

3. Refresh the browser, then find the ticket again with ticket code + email - passed

4. A wrong ticket code or wrong email shows "Ticket not found" and no details - passed

5. Register the same email twice for one event: the second attempt is blocked - passed

6. Submit the form with a bad email and a 10-digit mobile number: both show errors - passed

7. Open the seeded full event: it shows "Full" and the Register button is disabled - passed

8. Open a staff page while signed out: you are sent to the sign-in page - passed

9. Check in a valid ticket: green "Checked in" with the name - passed

10. Check in the same ticket again: yellow "Already checked in" with the first time - passed

11. Enter a made-up code, and a real code from a different event: both show "Invalid ticket" - passed

12. The attendee list shows correct registered and checked-in totals - passed

### Level 2

1. Create a Draft event: attendees cannot see it. Publish it: it appears - passed

2. Try to save an event whose end time is before its start time: blocked - passed

3. Try to lower capacity below the number registered: blocked with a message - passed

4. Fill an event, then join the waitlist and see your position - passed

5. Scan a waitlisted ticket: "On waitlist — not confirmed" - passed

6. Cancel one confirmed registration: spots left goes up by 1; scanning it shows "Cancelled" - passed

7. Promote the first waitlisted person: they now check in successfully - passed

8. Try to cancel a checked-in registration: blocked - passed

9. Undo a check-in: the ticket can be checked in again, and the undo is recorded - passed

10. Dashboard counts match the attendee list. CSV export opens correctly in Excel - passed

### Level 3

1. Scan a ticket from another phone's screen with the camera: correct result, then ready for the next scan - passed

2. Two browsers register for the last spot at the same moment: only one gets it - passed

3. Two devices check in the same ticket at the same moment: only one says "Checked in" - passed

4. Guess a sequential or edited ticket code: never valid - passed

5. Registration and waitlist-promotion emails arrive in the sandbox inbox with the QR or ticket link - passed

6. Door staff cannot create or edit events; Organizer can - passed

7. The deployed link works on a phone over HTTPS, including the camera - passed
