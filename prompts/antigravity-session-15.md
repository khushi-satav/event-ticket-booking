Tool: Antigravity (Gemini)
Hum strict TDD follow kar rahe hain. Frontend frontend/ folder mein hai (Vite, React, TypeScript, Tailwind v4, Vitest, React Testing Library, user-event). Event ka type src/types/index.ts mein hai, aur test pattern src/pages/LoginPage.test.tsx mein hai. Backend event mein id, code, name, venue, category, dateTime (ISO string), price, seatsAvailable hote hain.

Naya test file frontend/src/components/EventCard.test.tsx likho. Component EventCard props leta hai: event aur onBook(event). describe('EventCard', ...) ke andar 3 alag it tests:

Future event, seatsAvailable 10: name, venue, category, price aur seats dikhein, "Book" button enabled ho, aur click par onBook event ke saath ek baar call ho.
seatsAvailable 0 par button disabled ho aur uska text "Sold out" ho, click par onBook call na ho.
Past dateTime wale event par button disabled ho aur uska text "Event started" ho, click par onBook call na ho.

Implementation mat likho, EventCard ya koi component mat banana. Existing tests mat chhedna. Commit mat karna. npm test mat chalana, main khud chalaungi.

EventCard.test.tsx create kar diya hai (strict TDD ke hisaab se koi component/implementation file nahi banayi, existing tests/files nahi chhede, commit nahi kiya, aur npm test nahi chalaya).

describe('EventCard', ...) ke andar 3 it tests likhe hain:


  
Future event (seatsAvailable: 10): name, venue, category, price aur seats render hone ki assertions, "Book" button enabled check, aur click par onBook ko event ke saath ek baar call hone ka check.

  
seatsAvailable: 0: "Sold out" text wale button ke disabled hone aur click par onBook call na hone ka check.

  
Past dateTime: "Event started" text wale button ke disabled hone aur click par onBook call na hone ka check.

  

Note: index.ts mein abhi sirf User aur AuthState hain (Event type exported nahi hai), isliye EventCard.test.tsx mein createEvent fixture inline shape ke saath rakha hai aur EventCard.tsx ko default import (import EventCard from './EventCard') ke roop mein import kiya hai (same pattern as LoginPage.test.tsx). Ab aap npm test chala sakti hain.

Test pass karne ke liye minimal code likho. frontend/src/components/EventCard.tsx banao (named export EventCard, props event aur onBook(event)). Name, venue, category badge, price (₹ ke saath), date/time (readable format) aur seats left dikhao. "Book" button: seatsAvailable 0 ho to disabled aur text "Sold out"; dateTime beet chuka ho to disabled aur text "Event started"; warna enabled "Book", click par onBook(event). Styling Tailwind se: white card, rounded-xl, border slate-200, category badge indigo-50/indigo-700, Book button indigo-600 (hover indigo-700), disabled button slate-200 bg aur slate-400 text, seats left emerald-600 (0 ho to rose-600). Kuch extra feature mat daalna. Commit mat karna. npm test mat chalana, main khud chalaungi.

EventCard.tsx aur index.ts mein Event interface add kar diya hai (existing tests nahi chhede, commit nahi kiya, aur npm test nahi chalaya).

Kya implement kiya:


  
Named export EventCard (saath mein default export bhi rakha hai taaki EventCard.test.tsx bina modify kiye pass ho sake), props event aur onBook(event).

  
Card content: name, venue, category badge (bg-indigo-50 text-indigo-700), readable formatted dateTime, ₹{price}, aur {seatsAvailable} seats left (text-emerald-600, 0 par text-rose-600).

  
Button states:
  
  

  
seatsAvailable <= 0: disabled, text "Sold out" (bg-slate-200 text-slate-400)

  
Past dateTime: disabled, text "Event started" (bg-slate-200 text-slate-400)

  
Warna enabled "Book" (bg-indigo-600 hover:bg-indigo-700 text-white), click par onBook(event).

  

  

Ab aap npm test chala kar verify kar sakti hain.