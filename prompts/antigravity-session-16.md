Tool: Antigravity (Gemini)

Hum strict TDD follow kar rahe hain. Frontend frontend/ folder mein hai (Vite, React, TypeScript, Tailwind v4, Vitest, React Testing Library, user-event). Event ka type src/types/index.ts mein hai, aur test pattern src/components/EventCard.test.tsx mein hai. Backend POST /api/events/:id/book body { tickets } leta hai.

Naya test file frontend/src/components/BookModal.test.tsx likho. Component BookModal props leta hai: event, onConfirm(tickets), onClose(). describe('BookModal', ...) ke andar 3 alag it tests:

Event ka naam, price aur ticket count input (default 1) dikhe, aur total price (price × tickets) dikhe. Tickets 3 karne par total update ho.
Tickets 0, negative ya decimal ho to "Confirm booking" button disabled ho aur error message dikhe, onConfirm call na ho.
Tickets event ke seatsAvailable se zyada ho to "Confirm booking" disabled ho aur error dikhe. Valid count (jaise 2) par button enabled ho aur click par onConfirm(2) call ho.

Implementation mat likho, BookModal ya koi component mat banana. Existing tests mat chhedna. Commit mat karna. npm test mat chalana, main khud chalaungi.

BookModal.test.tsx create kar diya hai, describe('BookModal', ...) ke andar 3 alag it tests ke saath (matching the pattern in EventCard.test.tsx and Event type from index.ts):


  
Event details & total price update (lines 24-48): Event ka naam, price (499), aur default ticket count (1) verify karta hai, aur tickets 3 karne par updated total (1497 / 1,497) check karta hai.

  
Invalid ticket counts (0, -2, 1.5) (lines 50-81): Har invalid input par Confirm booking button disabled hone, role="alert" error dikhne, aur click par onConfirm call na hone ko verify karta hai.

  
Exceeding seatsAvailable vs valid count (2) (lines 83-113): seatsAvailable (5) se zyada (6) par button disabled + role="alert" error verify karta hai, aur valid count (2) par button enabled hone, alert hatne, aur click par onConfirm(2) call hone ko verify karta hai.

  

Koi implementation file ya existing test modify nahi kiya hai, commit nahi kiya hai, aur npm test nahi chalaya hai.

Test pass karne ke liye minimal code likho. frontend/src/components/BookModal.tsx banao (named export BookModal, props event, onConfirm(tickets), onClose()). Event ka naam, price, ticket count number input (default 1, min 1) aur total price (price × tickets, ₹ ke saath) dikhao. Validation: tickets whole number ≥ 1 ho aur event.seatsAvailable se zyada na ho, warna "Confirm booking" button disabled ho aur clear error message dikhe (jaise "Enter a whole number of at least 1" ya "Only N seats available"). Valid par button enabled aur click par onConfirm(tickets) call ho. "Cancel" button onClose call kare. Styling Tailwind se: faux overlay (fixed inset-0, slate-900/50), white card rounded-xl, Confirm button indigo-600 (hover indigo-700), disabled slate-200/slate-400, error text rose-600. Kuch extra feature mat daalna. Commit mat karna. npm test mat chalana, main khud chalaungi.

BookModal.tsx create kar diya hai (named export BookModal ke saath default export bhi diya hai taaki BookModal.test.tsx ka import pass ho).

Implemented behaviour:


  
Props & Display: event, onConfirm(tickets), onClose() props leta hai; event ka naam, unit price (₹{event.price}), ticket count number input (min={1}, default 1), aur total price (₹{totalPrice}) dikhata hai.

  
Validation: Tickets whole number >= 1 na hone par "Enter a whole number of at least 1" aur event.seatsAvailable se zyada hone par "Only N seat(s) available" error role="alert" (text-rose-600) ke saath dikhata hai aur Confirm booking button disabled rakhta hai.

  
Actions & Styling: Valid count par Confirm booking (bg-indigo-600 hover:bg-indigo-700) enabled hota hai aur click par onConfirm(tickets) call karta hai; Cancel button onClose call karta hai; faux overlay (fixed inset-0 ... bg-slate-900/50) aur white rounded-xl card use kiya gaya hai.

  

Commit aur npm test nahi chalaya hai.