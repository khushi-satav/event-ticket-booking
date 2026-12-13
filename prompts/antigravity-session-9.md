Hum strict TDD follow kar rahe hain. Backend backend/ folder mein hai (Node, TypeScript, Express, Jest, Supertest, Mongoose, MongoDB Atlas, JWT). Auth middleware backend/src/middleware/authMiddleware.ts (authenticate) mein hai, events ka code backend/src/routes/events.ts, backend/src/services/eventService.ts, backend/src/models/Event.ts mein, aur token/DB setup ka pattern backend/src/routes/events.test.ts mein hai.

Naya test file backend/src/routes/bookings.test.ts likho, same DB setup ke saath (afterEach users, events aur bookings collections saaf). Events seedha Mongoose Event model se insert karo. describe('POST /api/events/:id/book', ...) ke andar 4 alag it tests:

Normal user token se future event (price 100, seatsAvailable 10) par { tickets: 2 } bhejo: status 201, body.booking mein id, eventId, userId, tickets 2, totalPrice 200, status CONFIRMED, bookedAt.
Us booking ke baad DB mein event ka seatsAvailable 8 ho.
Bina token ke status 401.
Nonexistent event id par status 404 aur error message.

Implementation mat likho, koi model, route ya service mat banana. Existing tests mat chhedna. Commit mat karna. npm test mat chalana, main khud chalaungi.

Naya test file bookings.test.ts create kar diya gaya hai.

Kya add kiya gaya:

  
DB & cleanup setup: events.test.ts jaisa connectDB / disconnectDB lifecycle, aur afterEach mein users, events, aur bookings collections ki cleanup.

  
Event seeding: Future events seedha Mongoose Event model (Event.create) ke through insert kiye gaye hain.

  
describe('POST /api/events/:id/book', ...) ke 4 it tests:
  
  

  
Normal user token se future event (price: 100, seatsAvailable: 10) par { tickets: 2 } bhejne par 201 status aur body.booking mein id, eventId, userId, tickets: 2, totalPrice: 200, status: 'CONFIRMED', bookedAt verify karta hai.

  
Successful booking ke baad DB mein event ka seatsAvailable 8 hone ki verification karta hai.

  
Bina Authorization token ke 401 status verify karta hai.

  
Nonexistent event ID par 404 status aur non-empty error message verify karta hai.

  

  

Koi implementation file nahi banayi gayi, existing tests nahi chhede gaye, aur npm test ya git commit nahi chalaya gaya.

backend/src/models/Booking.ts mein Mongoose Booking model: userId (ref User), eventId (ref Event), tickets (Number), totalPrice (Number), status (String, default "CONFIRMED"), bookedAt (Date, default now).
backend/src/services/bookingService.ts mein bookTickets(userId, eventId, tickets): event dhundo (na mile ya id invalid ho to existing AppError se 404 "Event not found"), totalPrice = event.price * tickets banao, event ke seatsAvailable ko atomic findOneAndUpdate ($inc: -tickets) se kam karo, booking save karo aur return karo.
backend/src/routes/events.ts mein POST /:id/book add karo jo authenticate use kare, service call kare, aur status 201 ke saath { booking: { id, eventId, userId, tickets, totalPrice, status, bookedAt } } return kare.

Implementation files create aur update ho gayi hain; ab TypeScript typecheck chal rahi hai, complete hone ka wait kar raha hoon.

TypeScript typecheck pass ho gayi hai. Ab bookings.test.ts run kar raha hoon.

Teeno files implement ho gayi hain:


  

  

Booking.ts:


  

  
Mongoose Booking model (IBooking + bookingSchema) with userId (ObjectId, ref: 'User'), eventId (ObjectId, ref: 'Event'), tickets (Number), totalPrice (Number), status (String, default 'CONFIRMED'), and bookedAt (Date, default Date.now).

  

  

  

  

bookingService.ts:


  

  
bookTickets(userId, eventId, tickets): invalid ObjectId ya missing event par AppError('Event not found', 404) throw karta hai, totalPrice = event.price * tickets calculate karta hai, Event.findOneAndUpdate({ _id: eventId, seatsAvailable: { $gte: tickets } }, { $inc: { seatsAvailable: -tickets } }, { returnDocument: 'after' }) se atomically seats kam karta hai, Booking.create(...) save karta hai, aur { id, eventId, userId, tickets, totalPrice, status, bookedAt } return karta hai.

  

  

  

  

events.ts:


  

  
POST /:id/book route add kiya gaya hai jo authenticate middleware use karta hai, bookTickets call karta hai, aur status 201 ke saath { booking } return karta hai.

  

  

  
Verification:

  
npx tsc --noEmit (backend/) exit code 0 ke saath pass hua.

  
Jest tests (bookings.test.ts) run nahi ho sake kyunki sandbox mein MongoDB Atlas network available nahi hai aur unsandboxed test run deny hua tha — aap backend/ mein npm test chala kar verify kar sakti hain.

  
Hum strict TDD follow kar rahe hain. backend/src/routes/bookings.test.ts mein naya describe('POST /api/events/:id/book validation rules', ...) likho, same DB setup ke saath. Events seedha Mongoose Event model se insert karo. 5 alag it tests, normal user token ke saath:

tickets: 0 par status 400 aur error message, event ka seatsAvailable unchanged.
tickets: 1.5 (non-integer) aur tickets: "2" (string) par status 400, seats unchanged.
tickets missing ho to status 400.
tickets seatsAvailable se zyada ho to status 400 aur error message, seats unchanged, koi booking record na bane.
Past event (dateTime beet chuka) par status 400 aur error message, seats unchanged.

Implementation mat likho, service ya route mat badalna. Existing tests mat chhedna. Commit mat karna. npm test mat chalana, main khud chalaungi.

bookings.test.ts mein naya describe('POST /api/events/:id/book validation rules', ...) block add kar diya gaya hai, same DB setup (connectDB, afterEach cleanup of users, events, bookings, aur disconnectDB) ke saath.

Added 5 tests (normal user token + Mongoose Event model seeding):

  
tickets: 0 par 400, non-empty error message, aur seatsAvailable unchanged (10).

  
tickets: 1.5 aur tickets: '2' par 400, aur seatsAvailable unchanged (10).

  
tickets missing ({}) par 400.

  
tickets (11) > seatsAvailable (10) par 400, non-empty error message, seatsAvailable unchanged (10), aur bookings collection mein 0 records.

  
Past event (dateTime in the past) par 400, non-empty error message, aur seatsAvailable unchanged (10).

  

Existing tests, service, aur route mein koi badlav nahi kiya gaya, aur npm test / git commit nahi chalaya gaya.

Push ke baad Antigravity (isi session 9) mein ye prompt do:

Test pass karne ke liye minimal code likho. backend/src/services/bookingService.ts mein bookTickets ke shuru mein:

tickets ek integer number ho (Number.isInteger, string na ho) aur >= 1 ho, warna AppError 400 "Tickets must be a whole number of at least 1".
Event dhundne ke baad agar event.dateTime <= now ho to AppError 400 "Event has already started".
Seats update atomic rakho: findOneAndUpdate mein filter { _id, seatsAvailable: { $gte: tickets } } lagao. Agar update na ho (seats kam) to AppError 400 "Not enough seats available", aur booking record na bane.

Route mein error handling pehle jaisi rahe. Commit mat karna. npm test mat chalana, main khud chalaungi.

Phir cd backend aur npm test: 48 passed, 48 total aana chahiye. Output paste karo.

Validation checks add kar diye gaye hain; ab npx tsc --noEmit complete hone ka wait kar raha hoon.

Validation logic add kar diya gaya hai:


  

  

bookingService.ts:


  

  
bookTickets ab tickets: unknown accept karta hai aur shuru mein validate karta hai ki typeof tickets === 'number', Number.isInteger(tickets), aur tickets >= 1 ho — warna AppError('Tickets must be a whole number of at least 1', 400) throw karta hai.

  
Event milne ke baad check karta hai ki event.dateTime <= new Date() ho to AppError('Event has already started', 400) throw ho.

  
Atomic Event.findOneAndUpdate({ _id: eventId, seatsAvailable: { $gte: tickets } }, { $inc: { seatsAvailable: -tickets } }, { returnDocument: 'after' }) pehle se hi seats kam karta hai aur result na milne par Booking.create(...) se pehle AppError('Not enough seats available', 400) throw karta hai.

  

  

  

  

events.ts:


  

  
Route error handling unchanged rakhte hue Number(tickets) ki jagah raw tickets pass kiya gaya hai taaki string values (e.g. "2") service mein number mein convert na hon aur 400 return karein.

  

  

  

npx tsc --noEmit (backend/) exit code 0 ke saath pass hua. npm test aur git commit nahi chalaya gaya hai — ab aap cd backend aur npm test chala sakti hain.

Refactor karo, behaviour bilkul same rakhna. backend/src/services/bookingService.ts mein:

Tickets ki validation alag chhote function mein (assertValidTicketCount(tickets)).
Past event ka check alag function mein (assertEventNotStarted(event)).
Booking ko response format mein badalne ka helper (serializeBooking), taaki route mein repeat na ho.
Seat decrement ki logic ek hi jagah rahe, taaki cancel mein seats wapas karne ke liye baad mein reuse ho sake.

Naye tests mat likho, existing tests mat badalna. Commit mat karna. npm test mat chalana, main khud chalaungi.

Refactor complete ho gaya hai; ab npx tsc --noEmit complete hone ka wait kar raha hoon.

bookingService.ts ko same behaviour rakhte hue refactor kar diya gaya hai:


  
assertValidTicketCount: tickets ke integer aur >= 1 hone ki validation aur TypeScript type narrowing (asserts tickets is number).

  
assertEventNotStarted: Past event check (event.dateTime <= new Date()).

  
serializeBooking: Booking document ko BookingDTO ({ id, eventId, userId, tickets, totalPrice, status, bookedAt }) mein convert karne ka exported helper.

  
adjustEventSeats: Atomic Event.findOneAndUpdate helper jo negative seatDelta (booking) par seatsAvailable >= -seatDelta check ke saath decrement karta hai aur positive seatDelta (future cancel flow) ke liye seats wapas add karne mein reuse ho sakta hai.

  

npx tsc --noEmit (backend/) exit code 0 ke saath pass hua. Koi test file modify nahi ki gayi, aur npm test / git commit nahi chalaya gaya hai.