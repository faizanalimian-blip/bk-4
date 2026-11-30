# BK Patterns private portfolio: setup guide

What is already done in code is in `src/`. This guide covers the steps that have to be done by hand in the Wix editor and dashboard.

## What's in the repo

| Where | What |
|---|---|
| `src/backend/portfolio.web.js` | Web methods for buyers: access state, request access, portfolio, collection, artwork, enquiry. Every data method re-checks "approved" on the server. |
| `src/backend/dashboard.web.js` | Web methods for the admin pages (approvals, collections, artworks, uploads, SKU checks). |
| `src/backend/bk/` | `config.js` (every setting, field ID and the `DISPLAY_FIELDS` whitelist), `access.js`, `store.js`, `notify.js`, `upload.js`, `text.js`, `errors.js`. |
| `src/public/bk/` | Page-side controllers (`portfolio-controller.js`, `admin-controller.js`, `bridge.js`). |
| `src/public/custom-elements/` | `bk-portfolio.js` (tags `bk-portfolio`, `bk-collection`, `bk-artwork`) and `bk-admin.js` (tag `bk-admin`: the whole admin on one page, with Access / Collections / Artworks tabs). |
| `src/pages/` | Page code for the four new pages (one line each). |
| `dev/` | Local preview and tests (see "Testing without Wix"). |

CMS collections on the site (all **Admin-only**): `LicensingCollections`, `LicensingArtworks`, `MemberAccess`, `PortfolioEnquiries`.

## 1. Install the two packages (once)

The upload code needs two Wix packages. In the repo folder:

```
wix install @wix/media
wix install @wix/essentials
```

Then commit and push as usual. Without them the backend module `dashboard.web.js` will not load.

## 2. Put the elements on the four pages

For each page: **Add Elements > Embed Code > Custom Element**, **Choose Source > Velo file**, pick the file below, set the **Tag name** and the **ID** (Properties panel, no `#`).

| Page (slug) | File | Tag name | Element ID |
|---|---|---|---|
| Private Portfolio (`/private-portfolio`) | `public/custom-elements/bk-portfolio.js` | `bk-portfolio` | `portfolio` |
| Private Collection (`/private-collection`) | `public/custom-elements/bk-portfolio.js` | `bk-collection` | `collection` |
| Private Artwork (`/private-artwork`) | `public/custom-elements/bk-portfolio.js` | `bk-artwork` | `artwork` |
| BK Admin Access (`/bk-admin-access`, open test page) | `public/custom-elements/bk-admin.js` | `bk-admin` | `adminAccess` |
| **BK Admin** (DASHBOARD page, `/bk-admin`) | `public/custom-elements/bk-admin.js` | `bk-admin` | `adminAccess` |

The page code is already in the repo, so nothing else to write.

**Size.** Wix gives a custom element a fixed-height box. Make the section full width, set the element to **100% width and a tall height** (for the portfolio pages about the height of the screen or more). The element scrolls inside its box, so content is never cut off. Do the same on the mobile view. If you ever place an element where its box can grow, set the attribute `auto-height` to `true` and it uses its natural height instead.

**Page settings (every page).**
- Turn **off** "Let search engines index this page" (SEO panel). Do not add the pages to any menu until go-live.
- The three buyer pages stay **public** (no members-only permission). A members-only page would show Wix's own sign-up screen instead of ours; the real protection is in the backend, which returns nothing unless the person is approved.
- The admin: **BK Admin** is a Wix *dashboard* page (only the owner and collaborators can open it; it shows in the dashboard after the site is published). Give the element 100% width and a tall height there too. The open page `/bk-admin-access` stays for testing until go-live; delete it after (or keep it if the client wants it: it then works only for the site owner signed in on the site). Neither page goes in a menu. The old BK Admin – Collections and BK Admin – Artworks pages are no longer used: delete them in the editor. See "Before going live".

Collection and artwork links look like `/private-collection?sku=BK0701C1`; the page code reads `sku` for you.

## 3. E-mails (Wix Triggered Emails)

The five template IDs are already set in `EMAIL_TEMPLATES` in `src/backend/bk/config.js`. The HTML for each, the subjects and the variable lists are in the **untracked `email-templates` folder next to this repo** (`bkpatterns/email-templates/README.md`). For each one: **Dashboard > Developer Tools > Triggered Emails > create a new email**, set the template ID exactly as below, paste the HTML, save, publish. A template that doesn't exist yet is simply skipped (logged). Requests and enquiries are always saved in the CMS first, so nothing is lost while templates are missing.

| Template ID | Key in `config.js` | Goes to | Variables |
|---|---|---|---|
| `bk_admin_access_request` | `adminAccessRequest` | Katarina | `name`, `email`, `company`, `website`, `message`, `adminUrl` (button: review the request) |
| `bk_admin_enquiry` | `adminEnquiry` | Katarina | `enquiryType`, `sku`, `itemTitle`, `name`, `email`, `company`, `message`, `memberEmail` |
| `bk_buyer_request_received` (optional) | `buyerRequestReceived` | the buyer | `name`, `replyTime` |
| `bk_buyer_approved` | `buyerApproved` | the buyer | `name`, `portalUrl` (button: open the portfolio) |
| `bk_buyer_rejected` (optional) | `buyerRejected` | the buyer | `name` |

`ADMIN_NOTIFY_EMAIL` (default `contact@bkpatterns.com`, the studio's real inbox) is where the two admin e-mails go. **Point it at your own address while testing**, then set it back. Variables are plain strings.

A phone notification through the Wix app is **not** guaranteed by a triggered e-mail. If Katarina needs the app ping, route enquiries through a Wix Forms submission as well (to test).

## 4. Sign-up and login: e-mail and password only

Before switching off Google and Facebook, list the members who signed up that way (especially approved clients) and give the list to Sohaib. Then turn both off in the member sign-up and login settings (sign-up form, login form and any custom login pages) and test "Forgot password" with a social-login account.

## 5. How access works (for reference)

`MemberAccess.status` is the single source of truth: `member` (logged in, never asked) > `requested` > `approved` / `rejected`. A row is created the first time a logged-in member opens the portfolio. Katarina approves or rejects on **BK Admin Access**.

**Request form (same fields as the studio's own "Access request to Portfolio" page):** first name, last name, registered company name, company website and/or social profile, contact person e-mail, contact person position, message (optional), and a **mandatory** "I agree to the Terms and Conditions and Privacy Policy" box. The links are `LEGAL_LINKS` in `backend/bk/config.js` (`/copy-of-privacy-policy` is the Terms and Conditions page and `/general-5` the Privacy Policy; the slugs are leftovers from copied Wix pages). The date the box was ticked is saved in `MemberAccess.consentAt`. The form heading is "Access request to Portfolio", the same name as the studio's own page. The tick is on this form only (the access gate); the Wix sign-up pop-up is left as it is.

**Rejecting:** on every tab (Requests, Members, Approved: "Remove access") the dialog has an optional reason box. It is saved in `MemberAccess.rejectReason`, shown on the Rejected tab, and sent to the buyer as `reasonLine` in the rejection e-mail (see `email-templates/README.md`). Approving again clears it.

**Added / Last edited:** Collections and Artworks show the time the CMS recorded when the item was created and last edited (hidden items too). Read-only; there is no field to change it.

**New `MemberAccess` fields (added to the live CMS on 2026-11-23):** `position` (text), `contactEmail` (text), `consentAt` (date and time), `rejectReason` (text).

**What each person sees on `/private-portfolio`** (the prototype's entry screen: heading, five swatches on a gold rail, then a card):

| Who | Card under the swatches |
|---|---|
| Visitor | "New to BK PATTERNS?" (Request Portfolio Access opens Wix sign-up) and "Already have portfolio access?" (Sign In). Swatches are the pre-blurred teasers. |
| Member who never requested | The request form, with the three-step line (Request access, Under review, Portfolio opens). |
| Member who requested | "Your access request is being reviewed", with the request date and the three-step line. |
| Rejected | A polite message and a Contact the studio button. |
| Approved | "Welcome back, name, company", real swatches, and **Enter Private Portfolio**, which opens Collections / Artworks. The welcome screen shows once per browser session; the collection and artwork pages link straight back into the listing. |

The locked screens quote two numbers and the category names ("11 original designs in 3 collections, across Fashion and Lifestyle & Home"). That is the only information a visitor gets about the portfolio; set `PUBLIC_SUMMARY = false` in `config.js` to hide it. Confirm with the client (brief section 11, public teaser).

Two shortcuts, both in `config.js`: members who already hold the old Wix role **"Approved Licensing Client"** are treated as approved and copied into the CMS on their first visit (`HONOR_LEGACY_WIX_ROLE`, switch it off once migrated); the site owner (Wix "Admin" role) can always preview the portfolio.

## 6. Before going live

0. Switch off the testing helpers: `DEBUG = false` in `public/bk/pages.js` (removes the console logging and the "Technical details" box), and set `ADMIN_NOTIFY_EMAIL` back to `contact@bkpatterns.com`.
1. **Admin security switch (one push, at publish time):** every web method in `backend/dashboard.web.js` and `backend/dashboard-upload.web.js` changes from `Permissions.SiteMember` to **`Permissions.Admin`** (Wix then refuses the call for anyone who is not a site admin), the member-role check in `assertAdmin` goes, `ADMIN_CHECK = true` (removes the "Testing mode" banner) and `PAGES.adminAccess` / the `adminUrl` in the admin e-mail point to the dashboard page `/bk-admin`. Until then the admin web methods only require a logged-in member, so anyone logged in who finds them could approve themselves or edit content. Do not publish before this is in.
2. Not done earlier on purpose: a dashboard page only exists after publishing, so switching first would lock you out of the admin while testing.
3. Delete every row starting with **SAMPLE** (collections, artworks, member access).
4. Confirm `REPLY_TIME_TEXT` with the client.
5. Go-live steps from the brief: remove the old public Artworks / Collection / Licensing Portfolio pages, add 301 redirects, lock `Artworks`, `Portfolio`, `Items` to Admin read, rename the Private Portfolio page slug to the final one.

## 7. Uploads

The dashboard uploads straight from the browser into the Media Manager (folder **BK Portfolio**), so one selection can hold many files. Files are sent as a plain upload, which Wix recommends for files under about 10 MB; very large videos may fail on a poor connection (a resumable upload is not built). Limits: images 25 MB, videos 500 MB (`UPLOAD` in `config.js`).

## 8. Testing without Wix

```
node dev/serve.mjs                         # preview at http://localhost:5188/
node --no-warnings --import ./dev/test/register.mjs --test dev/test/backend.test.mjs
```

The preview runs the real elements, controllers and backend code over in-memory demo data (switch the visitor type at the top). The tests cover the access rules, the whitelist (no `internalNotes` / `visible` ever sent), hidden items, the trending-colour rule, enquiries and the dashboard rules.

Test with five accounts on the real site: visitor, member who never requested, member who requested, approved client, owner.

## 9. Things to verify on the real site (could not be tested offline)

- The upload round trip and video playback URL (first real upload of an image and a video).
- That `currentMember.getRoles()` role objects use `name` (the code accepts `name` or `title`).
- Element height and scrolling inside the Wix box on desktop and phone.
- That a logged-out browser cannot read the four collections or call the web methods.
