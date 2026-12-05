# Authentication and Roles

Who can use Rosita Parking, what each role can do, and the security rules every login and account action must follow.

## Roles

The system has two roles. Both use the same login page and the same system. There is no registration: accounts are never created from the login page (see ROLE-01).

| Role | Who | Count |
|------|-----|-------|
| **Super Admin** | The owner of Rosita Parking | Exactly one account, created during setup (seeded), never through the system |
| **Admin** | Staff the owner gives access to | Any number, created by the Super Admin |

### What each role can do

The Super Admin can do everything an Admin can, plus manage Admin accounts. That is the only difference.

| Action | Super Admin | Admin |
|--------|:-----------:|:-----:|
| Log in, log out, change own password, reset own forgotten password | Yes | Yes |
| Use all parking operations (every module except account management) | Yes | Yes |
| View the list of Admin accounts | Yes | No |
| Create an Admin account | Yes | No |
| Delete an Admin account | Yes | No |
| Delete or change the Super Admin account | No one | No one |
| Change anyone's role | No one | No one |

## Account rules

- **ROLE-01:** There is no registration anywhere in the system. The login page has only the login form: no "Sign up", "Register" or "Create account" link or button. The backend has no public registration route or endpoint (if a Laravel starter kit or auth package adds one, it must be removed or disabled). The only way an Admin account comes to exist is the Super Admin creating it in the Account Management module.
- **ROLE-02:** There is always exactly one Super Admin. The Super Admin account cannot be deleted, demoted or duplicated through the system.
- **ROLE-03:** Roles are fixed when an account is created. No one can promote an Admin to Super Admin or change a role through the system.
- **ROLE-04:** An Admin cannot see, create or delete any account, including other Admins.
- **ROLE-05:** Email addresses are unique. Creating an Admin with an email that is already used (including a deleted account's email) is refused with a clear message.

### Creating an Admin (Super Admin only)

Admin accounts are created only in the **Account Management** module, which only the Super Admin can open. That module's screens, fields and validation are defined in its own doc (to be written); the outline below is the minimum it must follow.

1. Super Admin opens Account Management and chooses to add an Admin.
2. Enters the Admin's name and email, and sets a temporary password.
3. The system creates the account and records who created it and when.
4. On the Admin's first login, they must change the temporary password before they can use anything else.

### Deleting an Admin (Super Admin only)

1. Super Admin selects an Admin and chooses Delete.
2. The system asks for confirmation, naming the account being deleted.
3. On confirmation:
   - The Admin is logged out everywhere immediately and can no longer log in.
   - The account is soft-deleted: hidden from the account list and unable to log in, but kept in the database so records they created (transactions, logs) still show who did them.
   - The deletion is recorded with who did it and when.
4. An Admin who is currently using the system is logged out on their next action and sent to the login page with a message that their access has ended.

## Security rules

### Login

- **AUTH-01:** Users log in with email and password.
- **AUTH-02:** A failed login shows the same message whether the email doesn't exist or the password is wrong ("Incorrect email or password"), so attackers can't find out which emails have accounts.
- **AUTH-03:** Login is rate-limited: after 5 failed attempts for the same email and IP, further attempts are blocked for 15 minutes. The message says how long to wait.
- **AUTH-04:** Deleted accounts cannot log in. The message is the same as AUTH-02.
- **AUTH-05:** Every login, failed login, and logout is recorded with time and IP address.

### Passwords

- **AUTH-06:** Passwords must be 8–128 characters with at least one uppercase letter, one lowercase letter, one number and one symbol.
- **AUTH-07:** Passwords are stored hashed (Laravel's default bcrypt), never in plain text, never logged, never shown again after they are set, and never sent in API responses.
- **AUTH-08:** Changing your own password requires entering the current password first.
- **AUTH-09:** After a password change or reset, every other session of that account is logged out.
- **AUTH-10:** A temporary password set by the Super Admin must be changed on first login (see Creating an Admin).

### Forgot password

- **AUTH-11:** "Forgot password?" sends a reset link to the account's email. The page always shows the same message ("If that email has an account, a reset link has been sent"), whether or not the email exists.
- **AUTH-12:** A reset link works once and expires after 60 minutes. Requesting a new link cancels the old one.
- **AUTH-13:** Reset requests are rate-limited per email and IP (e.g. 3 per 15 minutes).

### Sessions

- **AUTH-14:** After login, the session token is kept in an httpOnly, secure cookie that page scripts cannot read. It is never stored in localStorage.
- **AUTH-15:** Sessions end after 30 minutes without activity, and after 12 hours at most even when active. The user is sent to the login page with a message saying their session ended.
- **AUTH-16:** "Keep me logged in" extends the maximum session to 7 days on that device. It does not skip the inactivity timeout.
- **AUTH-17:** Logging out ends the session on the server, not just in the browser.
- **AUTH-18:** When an account is deleted or its password changes, its active sessions are ended immediately (see AUTH-09 and Deleting an Admin).

### Access control

- **AUTH-19:** Every protected page and API endpoint checks on the server that the user is logged in and has the required role. Hiding a button in the UI is never the only protection.
- **AUTH-20:** Account management endpoints (list, create, delete Admins) accept only the Super Admin. Any other caller gets "403 Forbidden".
- **AUTH-21:** Requests that change data are protected against cross-site request forgery (CSRF) when cookies are used.
- **AUTH-22:** The site is served over HTTPS only in production.

### Audit trail

- **AUTH-23:** The system records an activity log entry for: login, failed login, logout, password change, password reset, Admin created, Admin deleted. Each entry has who, what, when and IP address.
- **AUTH-24:** Activity log entries cannot be edited or deleted through the system.

## Open questions

Decide these before building:

- Can the Super Admin reset an Admin's password directly (for an Admin who has no access to their email), or only through the email reset link?
- Should a deleted Admin's account be restorable by the Super Admin, or is deletion final from the user's point of view?
- Can the Super Admin edit an Admin's name or email, or only create and delete?
- Who can view the activity log: Super Admin only, or both roles?
- Are the limits above right for the business (5 attempts / 15 minutes, 30-minute idle timeout, 7-day "keep me logged in")?
