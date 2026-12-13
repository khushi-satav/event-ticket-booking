Tool: Antigravity (Gemini) 


Hum strict TDD follow kar rahe hain. Frontend frontend/ folder mein hai (Vite, React, TypeScript, Tailwind v4, Vitest, React Testing Library, user-event). Types src/types/index.ts mein hain, aur test pattern src/components/EventCard.test.tsx mein hai. Backend GET /api/bookings/me har booking ke saath id, tickets, totalPrice, status (CONFIRMED ya CANCELLED), bookedAt aur event: { id, name, venue, dateTime } deta hai.

Naya test file frontend/src/components/BookingCard.test.tsx likho. Component BookingCard props leta hai: booking aur onCancel(booking). describe('BookingCard', ...) ke andar 3 alag it tests:

CONFIRMED booking, future event: event ka naam, venue, tickets, total price aur status dikhe, "Cancel" button enabled ho, aur click par onCancel booking ke saath ek baar call ho.
CANCELLED booking: status "Cancelled" dikhe aur "Cancel" button render na ho.
CONFIRMED booking par event ki dateTime beet chuki ho: "Cancel" button render na ho.

Implementation mat likho, BookingCard ya koi component mat banana. Existing tests mat chhedna. Commit mat karna. npm test mat chalana, main khud chalaungi.

BookingCard.test.tsx create kar diya hai, EventCard.test.tsx ke pattern ko follow karte hue.

describe('BookingCard', ...) ke andar 3 it tests likhe hain:


  
Confirmed booking, future event: event ka naam, venue, tickets, total price aur status render hone, "Cancel" button enabled hone, aur click par onCancel ko booking ke saath ek baar call hone ko verify karta hai.

  
Cancelled booking: "Cancelled" status dikhne aur "Cancel" button render na hone ko verify karta hai.

  
Confirmed booking, past event: event ki dateTime beet chuki hone par "Cancel" button render na hone ko verify karta hai.

  

Koi implementation file ya existing test edit nahi ki gayi hai, commit nahi kiya hai, aur npm test run nahi kiya hai.

Test pass karne ke liye minimal code likho. frontend/src/components/BookingCard.tsx banao (default export BookingCard, props booking aur onCancel(booking)). Event ka naam, venue, date/time, tickets, total price (₹ ke saath) aur status badge dikhao: CONFIRMED par "Confirmed" (emerald), CANCELLED par "Cancelled" (slate). "Cancel" button sirf tab render ho jab status CONFIRMED ho aur event ki dateTime abhi se aage ho; click par onCancel(booking). Styling Tailwind se: white card, rounded-xl, border slate-200, Cancel button outline rose-600 (hover rose-50). Kuch extra feature mat daalna. Commit mat karna. npm test mat chalana, main khud chalaungi.

BookingCard.tsx create kar diya hai (default export BookingCard aur booking / onCancel props ke saath).

Implemented behaviour:


  
Event ka naam, venue, formatted date/time, tickets count, aur ₹ ke saath totalPrice render hota hai.

  
Status badge CONFIRMED par "Confirmed" (emerald) aur CANCELLED par "Cancelled" (slate) dikhata hai.

  
"Cancel" button (outline rose-600, hover:bg-rose-50) sirf tab render hota hai jab status === 'CONFIRMED' ho aur event.dateTime future mein ho; click par onCancel(booking) call hota hai.

  
Card Tailwind se white background, rounded-xl, aur border-slate-200 ke saath styled hai.

  

Koi extra feature add nahi kiya hai, commit nahi kiya hai, aur npm test run nahi kiya hai.