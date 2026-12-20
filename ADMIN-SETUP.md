# Thunder Creative Studio — Accounts & Admin

- Supabase is connected through `config.js`.
- The administrator email `thunderx.5342@gmail.com` is already listed in `public.admins` and has an existing Auth user.
- Admin access is checked with the database `is_admin()` function and protected by the existing Row Level Security policies.
- Admin page: `/admin.html`. It contains CRUD tools for Projects and Services, plus order review, status/price updates and deletion.
- Customer sign-in and sign-up page: `/auth.html`. Customers must sign in before submitting a project request.
- Project requests are saved to `public.orders`; they are no longer sent through WhatsApp.

## One Supabase setting to enable customer registration

The previous setup disabled public sign-ups. To allow normal customers to create accounts:

1. Open the Supabase project dashboard.
2. Go to **Authentication → Sign In / Providers → Email**.
3. Enable **Allow new users to sign up** and save.
4. Keep email confirmation enabled if you want customers to verify their email before signing in.

The app code is ready for email/password sign-up and sign-in. This provider toggle must be enabled in the Supabase dashboard before new customer registrations will work.

## Admin access

Sign in using the existing administrator account with `thunderx.5342@gmail.com`. Admin users are redirected to the private admin panel; public pages redirect admin sessions back to the panel. Do not add another email to `public.admins` unless you intentionally want to grant it administrator privileges.
