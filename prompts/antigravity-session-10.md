Tool: Antigravity (Gemini)

Hum strict TDD follow kar rahe hain. Backend backend/ folder mein hai (Node, TypeScript, Express, Jest, Supertest, Mongoose, MongoDB Atlas, JWT). Middleware backend/src/middleware/authMiddleware.ts (authenticate, requireAdmin), events ka code backend/src/routes/events.ts, backend/src/services/eventService.ts, aur booking ka code backend/src/services/bookingService.ts mein hai. Test pattern backend/src/routes/bookings.test.ts mein hai.

Naya test file backend/src/routes/addSeats.test.ts likho, same DB setup ke saath. describe('POST /api/events/:id/add-seats', ...) ke andar 6 alag it tests:

Admin token se { seats: 50 } par status 200, aur DB mein event ka seatsAvailable 50 badh jaye.
Normal user token par status 403, seats unchanged.
Bina token ke status 401.
seats: 0, negative, non-integer ya missing par status 400, seats unchanged.
Nonexistent event id par status 404 aur error message.
Response mein updated event (seatsAvailable naya value).

Implementation mat likho, route ya service mat banana. Existing tests mat chhedna. Commit mat karna. npm test mat chalana, main khud chalaungi.

addSeats.test.ts likh diya gaya hai (same DB setup aur existing test patterns ke saath).

describe('POST /api/events/:id/add-seats', ...) ke andar 6 alag it tests hain:


  
Admin token se { seats: 50 } par 200 aur DB mein seatsAvailable 50 badhne ki verification (100 se 150).

  
Normal user token par 403 aur DB mein seatsAvailable unchanged (100).

  
Missing Authorization header par 401.

  
seats: 0, negative (-10), non-integer (12.5), aur missing ({}) par 400 aur DB mein seatsAvailable unchanged.

  
Nonexistent event ID par 404 aur non-empty error message.

  
Response mein response.body.event ke andar updated seatsAvailable (150).

  

Koi implementation, route, service, existing test change, commit, ya npm test run nahi kiya gaya hai.

Test pass karne ke liye minimal code likho.

backend/src/services/eventService.ts mein addSeats(eventId, seats) add karo: seats ek integer ho aur >= 1 ho (Number.isInteger, string na ho), warna AppError 400 "Seats must be a whole number of at least 1". Event na mile (ya id invalid ho) to AppError 404 "Event not found". Update atomic rakho: findByIdAndUpdate mein $inc: { seatsAvailable: seats } aur returnDocument: 'after'. Updated event return karo.
backend/src/routes/events.ts mein POST /:id/add-seats add karo jo authenticate aur requireAdmin use kare, service call kare, aur status 200 ke saath { event: { id, code, name, venue, category, dateTime, price, seatsAvailable } } return kare (existing event serializer use karo).

Kuch extra mat daalna. Commit mat karna. npm test mat chalana, main khud chalaungi.

Minimal implementation add kar di gayi hai:


  
eventService.ts & eventService.ts: addSeats(eventId, seats) add kiya gaya hai jo:
  
  

  
seats ko validate karta hai (typeof seats === 'number', Number.isInteger(seats), seats >= 1), warna AppError 400 "Seats must be a whole number of at least 1" throw karta hai.

  
Invalid ObjectId ya nonexistent event par AppError 404 "Event not found" throw karta hai.

  
Event.findByIdAndUpdate(eventId, { $inc: { seatsAvailable: seats } }, { returnDocument: 'after' }) se atomic update karke serializeEvent(updatedEvent) return karta hai.

  

  
events.ts: POST /:id/add-seats route add kiya gaya hai jo authenticate aur requireAdmin middleware use karta hai, addSeats call karta hai, aur status 200 ke saath { event } return karta hai.

  

Koi extra changes, commit, ya npm test run nahi kiya gaya hai.

Hum strict TDD follow kar rahe hain. Backend backend/ folder mein hai (Node, TypeScript, Express, Jest, Supertest, Mongoose, MongoDB Atlas, JWT). Booking model backend/src/models/Booking.ts, service backend/src/services/bookingService.ts (serializeBooking helper), aur test pattern backend/src/routes/bookings.test.ts mein hai.

Naya test file backend/src/routes/myBookings.test.ts likho, same DB setup ke saath (afterEach users, events, bookings saaf). Events aur bookings seedha Mongoose models se insert karo. describe('GET /api/bookings/me', ...) ke andar 4 alag it tests:

User A ki 2 bookings hon aur User B ki 1: User A ke token se status 200 aur body.bookings mein sirf A ki 2 bookings.
Har booking mein id, eventId, tickets, totalPrice, status, bookedAt ho (event ka name, venue, dateTime bhi, taaki frontend dikha sake).
Bookings bookedAt ke hisaab se latest pehle (descending) sorted hon.
Bina token ke status 401.

Koi booking na ho to status 200 aur bookings: []. Implementation mat likho, route ya service mat banana. Existing tests mat chhedna. Commit mat karna. npm test mat chalana, main khud chalaungi.

myBookings.test.ts likh diya gaya hai (same DB setup, afterEach mein users, events, bookings clear karte hue, aur Mongoose Event / Booking models se seedha data insert karke).

describe('GET /api/bookings/me', ...) ke andar tests cover karte hain:


  
User A ki 2 bookings aur User B ki 1 booking hone par User A ke token se 200 aur body.bookings mein sirf User A ki 2 bookings.

  
Har booking mein id, eventId, tickets, totalPrice, status, bookedAt ke saath event: { name, venue, dateTime }.

  
bookedAt ke hisaab se descending (latest first) sorting.

  
Missing Authorization header par 401.

  
Koi booking na hone par 200 aur bookings: [].

  

Koi implementation, route, service, existing test change, commit, ya npm test run nahi kiya gaya hai.

Test pass karne ke liye minimal code likho.

backend/src/services/bookingService.ts mein listUserBookings(userId) add karo: us user ki bookings dhundo, eventId ko populate karo (name, venue, dateTime), bookedAt descending sort karo, aur serializeBooking se response format banao. Response mein event ka name, venue, dateTime bhi ho (jaise event: { id, name, venue, dateTime }), aur eventId bhi rahe.
backend/src/routes/bookings.ts mein naya router banao: GET /me jo authenticate use kare aur status 200 ke saath { bookings: [...] } return kare (koi booking na ho to []).
app.ts mein ise /api/bookings par mount karo.

Cancel ya koi extra feature mat daalna. Commit mat karna. npm test mat chalana, main khud chalaungi.

Minimal implementation add kar di gayi hai:


  
bookingService.ts & bookingService.ts: listUserBookings(userId) add kiya gaya hai jo Booking.find({ userId }) ke saath eventId ko 'name venue dateTime' par populate karta hai, bookedAt: -1 (descending) sort karta hai, aur serializeBooking se base booking format bana kar event: { id, name, venue, dateTime } (aur eventId string) ke saath return karta hai.

  
bookings.ts: Naya router banaya gaya hai jisme GET /me (authenticate middleware ke saath) status 200 par { bookings } return karta hai.

  
app.ts: bookingRoutes ko /api/bookings par mount kiya gaya hai.

  

Koi extra feature, commit, ya npm test run nahi kiya gaya hai.

Hum strict TDD follow kar rahe hain. Booking model backend/src/models/Booking.ts, service backend/src/services/bookingService.ts, router backend/src/routes/bookings.ts, aur test pattern backend/src/routes/myBookings.test.ts mein hai.

Naya test file backend/src/routes/cancelBooking.test.ts likho, same DB setup ke saath (afterEach users, events, bookings saaf). Events aur bookings seedha Mongoose models se insert karo. describe('POST /api/bookings/:id/cancel', ...) ke andar 7 alag it tests:

Owner apni CONFIRMED booking (future event) cancel kare: status 200, booking status CANCELLED.
Cancel ke baad event ka seatsAvailable booking ke tickets ke barabar badh jaye.
Doosra user cancel kare to status 403, booking aur seats unchanged.
Jis event ki dateTime beet chuki ho uski booking cancel par status 400 aur error message, seats unchanged.
Already cancelled booking dobara cancel par status 400 (ya 409) aur error message, seats dobara na badhein.
Nonexistent booking id par status 404 aur error message.
Bina token ke status 401.

Implementation mat likho, route ya service mat badalna. Existing tests mat chhedna. Commit mat karna. npm test mat chalana, main khud chalaungi.

cancelBooking.test.ts likh diya gaya hai (same DB setup, afterEach mein users, events, bookings clear karte hue, aur Mongoose Event / Booking models se seedha data insert karke).

describe('POST /api/bookings/:id/cancel', ...) ke andar 7 alag it tests hain:


  
Owner apni CONFIRMED future booking cancel kare -> status 200 aur booking status CANCELLED (response aur DB dono mein).

  
Cancel ke baad event ka seatsAvailable booking ke tickets ke barabar badh jaye (10 se 13).

  
Doosra user cancel karne ki koshish kare -> status 403, booking status aur seatsAvailable unchanged.

  
Past event (dateTime beet chuki) ki booking cancel par -> status 400, error message, aur seatsAvailable unchanged.

  
Already CANCELLED booking dobara cancel par -> status 400 ya 409, error message, aur seatsAvailable unchanged.

  
Nonexistent booking ID par -> status 404 aur error message.

  
Bina token ke -> status 401.

  

Koi implementation, route/service change, existing test edit, commit, ya npm test run nahi kiya gaya hai.

Test pass karne ke liye minimal code likho.

backend/src/services/bookingService.ts mein cancelBooking(userId, bookingId) add karo:
Booking na mile (ya id invalid ho) to AppError 404 "Booking not found".
booking.userId requesting user se alag ho to AppError 403 "You can only cancel your own bookings".
Booking ka status already CANCELLED ho to AppError 400 "Booking is already cancelled".
Event ki dateTime <= now ho to AppError 400 "Event has already started".
Double cancel se bachne ke liye status update atomic rakho: findOneAndUpdate({ _id, status: "CONFIRMED" }, { status: "CANCELLED" }). Agar update na ho to AppError 400 "Booking is already cancelled". Update successful ho tabhi event ke seatsAvailable ko $inc: +tickets se badhao (booking wali seat logic ke saath helper reuse karo).
Updated booking serializeBooking se return karo.
backend/src/routes/bookings.ts mein POST /:id/cancel add karo jo authenticate use kare aur status 200 ke saath { booking: {...} } return kare.

Kuch extra mat daalna. Commit mat karna. npm test mat chalana, main khud chalaungi.

Minimal implementation add kar di gayi hai:


  
bookingService.ts: cancelBooking(userId, bookingId) add kiya gaya hai jo:
  
  

  
Invalid ObjectId ya missing booking par AppError 404 "Booking not found" throw karta hai.

  
Non-owner par AppError 403 "You can only cancel your own bookings" throw karta hai.

  
Already CANCELLED status par AppError 400 "Booking is already cancelled" throw karta hai.

  
Event ki dateTime <= now hone par existing assertEventNotStarted helper se AppError 400 "Event has already started" throw karta hai.

  
Booking.findOneAndUpdate({ _id: bookingId, status: 'CONFIRMED' }, { status: 'CANCELLED' }, { returnDocument: 'after' }) se atomic update karta hai (fail hone par AppError 400 "Booking is already cancelled").

  
Atomic update successful hone par existing adjustEventSeats helper se seatsAvailable ko +tickets se increment karta hai aur serializeBooking se updated booking return karta hai.

  

  
bookings.ts: POST /:id/cancel route add kiya gaya hai jo authenticate middleware use karta hai aur status 200 par { booking } return karta hai.

  

Koi extra feature, commit, ya npm test run nahi kiya gaya hai.

est pass karne ke liye minimal code likho.

backend/src/services/bookingService.ts mein cancelBooking(userId, bookingId) add karo:
Booking na mile (ya id invalid ho) to AppError 404 "Booking not found".
booking.userId requesting user se alag ho to AppError 403 "You can only cancel your own bookings".
Booking ka status already CANCELLED ho to AppError 400 "Booking is already cancelled".
Event ki dateTime <= now ho to AppError 400 "Event has already started".
Double cancel se bachne ke liye status update atomic rakho: findOneAndUpdate({ _id, status: "CONFIRMED" }, { status: "CANCELLED" }). Agar update na ho to AppError 400 "Booking is already cancelled". Update successful ho tabhi event ke seatsAvailable ko $inc: +tickets se badhao (booking wali seat logic ke saath helper reuse karo).
Updated booking serializeBooking se return karo.
backend/src/routes/bookings.ts mein POST /:id/cancel add karo jo authenticate use kare aur status 200 ke saath { booking: {...} } return kare.

Kuch extra mat daalna. Commit mat karna. npm test mat chalana, main khud chalaungi.

Yeh implementation already dono files mein added hai aur current disk state verify kar li gayi hai:


  
bookingService.ts: cancelBooking(userId, bookingId) maujood hai — invalid ID / missing booking par 404 "Booking not found", alag user par 403 "You can only cancel your own bookings", already CANCELLED par 400 "Booking is already cancelled", past event par assertEventNotStarted ke zariye 400 "Event has already started", atomic Booking.findOneAndUpdate({ _id: bookingId, status: 'CONFIRMED' }, { status: 'CANCELLED' }, { returnDocument: 'after' }), success ke baad adjustEventSeats ke zariye +tickets increment, aur serializeBooking(cancelledBooking) return karta hai.

  
bookings.ts: POST /:id/cancel route (authenticate ke saath) status 200 par { booking } return karta hai.

  

Koi extra code, commit, ya npm test run nahi kiya gaya hai.

Refactor karo, behaviour bilkul same rakhna. backend/src/services/bookingService.ts mein cancelBooking ko chhote helper functions mein todo (jaise assertBookingOwner, assertBookingCancellable), aur seats wapas karne ki logic ko seats kam karne wali logic ke saath ek shared helper (jaise adjustEventSeats(eventId, delta)) mein rakho, taaki book aur cancel dono wahi use karein. Naye tests mat likho, existing tests mat badalna. Commit mat karna. npm test mat chalana, main khud chalaungi.

bookingService.ts ko same behaviour rakhte hue refactor kar diya gaya hai:


  
Shared helpers:
  
  

  
findEventOrThrow: bookTickets aur cancelBooking (via assertBookingCancellable) dono ke liye event lookup aur 404 validation.

  
adjustEventSeats: bookTickets (-tickets) aur cancelBooking (+tickets) dono ke liye shared atomic seat update helper.

  

  
cancelBooking helpers:
  
  

  
findBookingOrThrow: ObjectId check aur booking lookup (404 "Booking not found").

  
assertBookingOwner: ownership check (403 "You can only cancel your own bookings").

  
assertBookingCancellable: CANCELLED status check aur event start-time check (assertEventNotStarted).

  
cancelBooking: in helpers ko sequence mein call karke atomic Booking.findOneAndUpdate aur adjustEventSeats chalata hai.

  

  

Koi naya ya existing test change, commit, ya npm test run nahi kiya gaya hai.