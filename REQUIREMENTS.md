# Nabmaya.co WMS: current requirements
This is the guide for the WHOLE project: front end, database, security and deployment.
It overrides the original project brief PDF wherever they differ.
Stack: Next.js, Supabase (Postgres, Google login, RLS), Vercel.

## Edit and delete approval
- Sale Manager and Factory Manager can add entries, but cannot edit a saved entry directly.
  This covers Sales, Production, and Deliveries & Returns.
- On their own role's entry they press "Request edit" and give a reason.
- Super Admin approves or rejects it on a Requests page (with delete requests).
- One approval allows one edit of that one entry by the requester. Saving locks it again.
- Keep a history: old values, new values, who requested, who approved, and when.
- Enforce this in the database, not only in the UI.
- Super Admin can edit and delete directly. Only Super Admin deletes. Other roles can only request a delete. Admin is read-only.

Requests page (edit and delete): Super Admin sees and decides all; Sale Manager and
Factory Manager see only their own; Admin and Employee have no access.

## Factory stock requests
- Sale Manager can request cartons from factory stock at any time, including before a sale.
- If factory stock is short, the request is blocked.
- If factory stock is enough, the cartons move at once: factory stock goes down and store stock goes up.
- Factory Manager and Super Admin see every stock request. Sale Manager sees only their own.
- Factory Manager or Super Admin acknowledges the request, then marks it sent when the cartons are ready or on the way.
- After the request is created, it cannot be rejected.
- Factory Manager can still record a normal delivery without a request.
- Only Super Admin can delete a stock request. Deleting it moves the cartons back to the factory if the store still has them.
- Admin and Employee have no access.

## Languages
- Each person can switch the screens between English and Persian. The choice stays on that device.
- Persian uses a right-to-left layout.
- Product names, emails, invoice numbers, SKUs, currency codes, and typed notes stay as entered.
- Stored values such as Paid, Loan, Delivery, Return, roles, and request statuses stay in English in the database and are shown in the chosen language.

## Roles
| Role | Dashboard | Pages and actions |
|---|---|---|
| Super Admin | Stock, produced, sold amounts, all loans, raw material | Everything, including users, products, approvals, and stock requests |
| Admin | Same as Super Admin | Read-only, with date filters; no user management; cannot see or make requests |
| Sale Manager | Store, factory, total stock; today's cartons sold, sales amount and loans; all loans | Views Stock; adds Sales and Returns; requests factory stock; requests edit or delete |
| Factory Manager | Produced; raw material | Views Raw Materials; adds Production and Deliveries; acknowledges and marks stock requests sent; requests edit. No sales amounts |
| Employee | None | Only records a new raw material entry |

Only Super Admin deletes. Google login is limited to an email allowlist.

## Dashboard
- Stock: total, factory, store (ctn)
- Produced: today, 7 days, 30 days (ctn)
- Sold, for Super Admin, Admin and Sale Manager only:
  cartons sold (ctn), total sales amount, and total loans amount
  (sales where payment = Loan). Total sales amount includes Paid and Loan.
  Super Admin and Admin: today, 7 days and 30 days. Sale Manager: today.
- All loans: total of every sale still marked Loan, any date.
- Never add different currencies together and do not convert.
  Show a separate total for each currency (USD, AFN, IRR, PKR, EUR).
- Factory Manager and Employee must not see any amounts.
- Raw material in hand: Khamira (kg), Plastic (kg), R.W Carton (pcs)

## Records
- Stock: product, SKU, factory stock, store stock, total (factory + store)
- Sales: date, product, cartons, sold to, invoice #, payment (Paid or Loan),
  currency (USD, AFN, IRR, PKR, EUR), price per carton, total amount, notes.
  Total amount is cartons × price per carton, shown with its currency.
  It is calculated; nobody types it. Show it in row details too.
  Sales page summary cards, top right: cartons sold (ctn), total sales amount,
  and total loans amount. The cards follow the date filter and any search or
  column filters. On phones, the cards stack above the table.
  Totals include all matching records, not only the first 1,000 rows.
- Production: date, product, cartons, Khamira kg, R.W carton pcs, plastic kg, notes
- Raw materials: date, Khamira kg, plastic kg, R.W carton pcs, notes, entered by
- Deliveries & Returns: date, status (Delivery = factory to store, Return = store to factory),
  product, cartons, slip/vehicle #, return reason, notes
- No "12 or 60 packs per carton" field.
- Rows open a detail view showing who added and edited them.
- Super Admin and Admin filter by today, 7 days, 30 days or a custom range.

## Stock rules
- Factory = opening + produced - delivered + returned
- Store = opening + delivered - returned - sold
- Raw material = received - used in production
- Nothing may go below zero (assumption from the demo, confirm with client).

## Products
NABMAYA 250 GRAM RED, NABMAYA 300 GRAM GREEN, NABMAYA 60 GRAM RED, NABMAYA BLUE ROLL,
NABMAYA 400 GRAM GREEN, NABMAYA 250 GRAM GREEN, TAKMAYA 350 GRAM PINK,
TAKMAYA 220 GRAM PINK, TAKMAYA PINK ROLL, TAKMAYA 300 GRAM YELLOW,
TAKMAYA 60 GRAM YELLOW, NABMAYA 85 GRAM GREEN, NANMAYA 50 GRAM RED, NANMAYA 250 GRAM RED

SKUs and real opening stock are not decided yet: make them editable by Super Admin.
Super Admin can add a new product with a name, optional SKU, and opening factory and store stock.
Super Admin can remove a product. If the product is unused, it is deleted. If it is used in sales, production, or deliveries, it is hidden from new entries and the old records stay. Super Admin can show a hidden product again.
Admin can view products. Other roles cannot open the Products page.

## Database and security: use schema.sql
`schema.sql` is the database for the whole project (tables, Row-Level Security, edit
approval, history, stock checks). Do not recreate it or weaken its rules.
Later changes go in new migration files.
- Role: `my_role()`. Stock: `stock_summary()`. Raw material: `raw_balance()`.
- The demo's field names differ. Map them: date = entry_date, invoice = invoice_no,
  khamira = khamira_kg, plastic = plastic_kg, rcarton = rcarton_pcs,
  by = created_by_email, at = created_at. Products use database IDs.
- Employees cannot read materials: insert without selecting the row back.
- Edit and delete requests go in `change_requests`.
- Factory stock requests go in `stock_requests`. Run `migrations/002_factory_stock_requests.sql` once, then `migrations/003_fix_stock_request_delete.sql` once.
- Enable only Google sign-in. Turn off Email and anonymous sign-ins.
- Never put the database password, Google client secret or service_role key in
  front-end code or Git.

## Sign-in and security checklist (all required)
- Google sign-in only. Enable the Before User Created hook `hook_only_allowed_users`.
- Unlisted or deactivated emails see "Access denied" and are signed out.
- Check the session and role on the server for every protected page.
- Database access only through the Supabase client or parameterized queries.
  Never build SQL by joining strings with user input.
- Show user text as plain text (no `dangerouslySetInnerHTML`).
- Validate every form; the database constraints stay as the final check.
- Keys: only the Project URL and publishable key in the browser. `.env*` stays out of Git.
- Owners of Supabase, Vercel, GitHub and Google accounts use 2-step verification.
- Before handover, test as a stranger, as each role, and with a deactivated user,
  and run Supabase's Security Advisor.

## Build stages (test each before the next)
1. Run schema.sql on Supabase (set the Super Admin email first) and check each role's access.
2. Google login, access denied screen for unlisted emails, and role-based pages.
   Remove the role switcher, sample data and `output: "export"`.
3. Connect every page to Supabase: dashboard, stock, sales, production, deliveries &
   returns, raw materials, users, products (SKU and opening stock).
4. Edit and delete request screens, using the database rules.
5. Test all 5 roles on desktop and phone, with two people saving at once.
6. Deploy to Vercel (commercial use needs the Pro plan) and set up regular backups.
7. Hand over: enter real users, opening stock and raw material on hand.

## Done means
Each role can do exactly what the table above says, data is shared between devices,
and no unlisted person can read or change anything.
