Tool: Antigravity (Gemini)

rontend frontend/ folder mein hai (Vite, React, TypeScript, Tailwind v4, React Router, Vitest). Pehle se bane hain: LoginPage, AuthContext, api/client.ts, components/EventCard, components/BookModal, components/BookingCard. Inhe padho aur reuse karo, unke tests mat badalna. Backend API VITE_API_URL par hai, bearer token ke saath. Backend endpoints: POST /api/auth/register, GET /api/events, GET /api/events/search (name, venue, category, from, to, minPrice, maxPrice), POST /api/events (admin), PUT /api/events/:id (admin), DELETE /api/events/:id (admin), POST /api/events/:id/book { tickets }, POST /api/events/:id/add-seats { seats } (admin), GET /api/bookings/me, POST /api/bookings/:id/cancel.

Ye sab banao:

RegisterPage (name, email, password), LoginPage jaisi styling.
Navbar: brand "EventHub" (indigo-600), links Events aur My bookings, admin ke liye "Admin" link, user ka naam aur Logout. Mobile par hamburger menu.
ProtectedRoute (token na ho to /login) aur AdminRoute (role ADMIN na ho to /). App.tsx mein routes: /login, /register, / (events), /bookings, /admin.
EventsPage (/): upcoming events EventCard grid mein (1 column mobile, 2 tablet, 3 desktop). Search bar aur filters: name, venue, category dropdown (concert, conference, sports, theatre), date range, price range, "Clear filters". Filter lagne par /api/events/search use karo (debounce ke saath). Loading skeleton, empty state ("No events found"), error message. Card ke "Book" par BookModal; confirm par booking API, success par toast aur list refresh, backend error modal mein dikhao.
BookingsPage (/bookings): GET /api/bookings/me se BookingCard list (latest pehle). "Cancel" par confirm dialog (page ke andar, window.confirm nahi), phir cancel API, success par toast aur list refresh. Empty state ("No bookings yet").
AdminPage (/admin): events ka table (code, name, venue, category, date, price, seats) aur har row par Edit, Delete, "Add seats" buttons. "Add event" button. Form modal (add aur edit dono ke liye: code, name, venue, category, dateTime, price, seatsAvailable) validation ke saath (price ≥ 0, seats whole number ≥ 0, valid date). Delete par in-page confirm. Add seats ke liye chhota modal (seats whole number ≥ 1). Backend ke error (jaise duplicate code 409) form mein dikhao. Mobile par table horizontally scroll ho.
Ek chhota Toast component aur shared Spinner.

Styling: indigo-600 primary (hover indigo-700), slate-50 page background, white cards, emerald success, rose danger, rounded-xl, Inter font, responsive. Naye tests mat likho. Agar App ka smoke test Router ki wajah se toote to use minimal fix karo. Commit mat karna. npm test mat chalana, main khud chalaungi.

Implemented the requested frontend pages, routing, navigation, and shared UI components in frontend/:

Shared Components & Context

  
Spinner.tsx: Shared loading spinner (sm, md, lg) using indigo-600.

  
Toast.tsx & ToastContext.tsx: Emerald success / rose error toast notifications with auto-dismiss and close button.

  
AuthContext.tsx: Hydrates user via GET /api/auth/me when a token exists in localStorage on reload (exposing isLoading, and clearing invalid/expired 401 tokens).

  
BookModal.tsx: Reused existing modal and added optional error and isSubmitting props so backend booking errors render inside the modal while keeping existing BookModal.test.tsx compatibility intact.

  
Navigation, Route Guards & Auth

  
Navbar.tsx: "EventHub" brand (indigo-600), Events and My bookings links, conditional Admin link when user?.role === 'ADMIN', user's name, Logout button, and responsive mobile hamburger menu.

  
ProtectedRoute.tsx & AdminRoute.tsx: Redirect unauthenticated users to /login and non-ADMIN users to /.

  
RegisterPage.tsx: Registration form (name, email, password) matching LoginPage styling, calling POST /api/auth/register and redirecting to /login with a success toast.

  
Pages & Routing

  
EventsPage.tsx (/): Responsive EventCard grid (1/2/3 columns), debounced GET /api/events/search filters (name, venue, category dropdown for concert/conference/sports/theatre, date range from/to, price range minPrice/maxPrice, "Clear filters"), loading skeletons, "No events found" empty state, error banner, and BookModal integration with POST /api/events/:id/book, success toast, list refresh, and in-modal backend error display.

  
BookingsPage.tsx (/bookings): Fetches GET /api/bookings/me sorted latest-first using BookingCard, in-page cancel confirmation dialog calling POST /api/bookings/:id/cancel with toast + refresh, loading skeletons, error state, and "No bookings yet" empty state.

  
AdminPage.tsx (/admin): Horizontally scrollable events table (code, name, venue, category, date, price, seats) with Edit, Add seats, and Delete actions per row, "Add event" button, shared Add/Edit form modal with validation (price >= 0, whole-number seatsAvailable >= 0, valid dateTime) and in-form backend error display (e.g., 409 duplicate code), in-page delete confirmation modal, and Add seats modal (seats whole number >= 1).

  
App.tsx & App.test.tsx: Configured routes (/login, /register, /, /bookings, /admin) wrapped in ToastProvider, and updated the App smoke test heading check minimally to match /log in/i after adding ProtectedRoute on /.

  
Verification

  
Ran npm run build (tsc -b && vite build) and npm run lint (oxlint) in frontend/: build succeeded cleanly and oxlint exited with code 0 (0 errors, 7 warnings).

  
Did not run npm test, add new tests, modify existing component/login tests, or create any git commits.

  