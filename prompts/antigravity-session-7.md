
Tool: Antigravity (Gemini)
Test pass karne ke liye minimal code likho. backend/src/routes/events.ts mein GET / add karo jo authenticate use kare, sirf un events ko dhundhe jinka dateTime abhi (new Date()) se bada ho, dateTime ascending sort kare, aur status 200 ke saath { events: [...] } return kare. Har event mein id, code, name, venue, category, dateTime, price, seatsAvailable ho. Search, filter ya pagination mat daalna. Commit mat karna. npm test mat chalana, main khud chalaungi.

events.ts mein GET / route add kar diya gaya hai:

authenticate middleware use karta hai.
Event.find({ dateTime: { $gt: new Date() } }).sort({ dateTime: 1 }) se sirf future events ko dateTime ascending order mein fetch karta hai.
Shared toEventDTO helper ke through status 200 par { events: [...] } return karta hai (id, code, name, venue, category, dateTime, price, seatsAvailable).
Koi search, filter, pagination, commit, ya npm test run nahi kiya gaya hai.
Verification
.\backend\node_modules\.bin\tsc.cmd -p .\backend\tsconfig.json --noEmit exit code 0 ke saath pass hua.
Hum strict TDD follow kar rahe hain. backend/src/routes/events.test.ts mein naya describe('PUT /api/events/:id', ...) likho, same DB setup ke saath. Event seedha events collection mein insert karo (Mongoose Event model se), admin aur normal user ke tokens pehle jaise banao. 4 alag it tests:

Admin token se valid id par { name, venue, price } update karo, status 200 aur body.event mein updated values ho (code wahi rahe).
Normal user token par status 403 aur error message.
Bina token ke status 401.
Valid format ki par nonexistent id (naya mongoose.Types.ObjectId()) par status 404 aur error message.

Implementation mat likho, route ya service mat banana. Existing tests mat chhedna. Commit mat karna. npm test mat chalana, main khud chalaungi.

events.test.ts mein naya describe('PUT /api/events/:id', ...) block add kar diya gaya hai.

Summary
DB setup: beforeAll (MONGODB_URI_TEST connect), afterEach (users aur events collections clean), aur afterAll (disconnectDB).
4 it tests:
Admin token aur valid id par { name, venue, price } update karke status 200 aur body.event mein updated fields (same code ke saath) check kiye gaye hain.
Normal user token par status 403 aur non-empty error message check kiya gaya hai.
Missing token par status 401 check kiya gaya hai.
Valid format wale nonexistent ObjectId par status 404 aur non-empty error message check kiya gaya hai.
Verification
.\backend\node_modules\.bin\tsc.cmd -p .\backend\tsconfig.json --noEmit exit code 0 ke saath pass hua.
Existing tests, routes/services, git commits, aur npm test ko chheda/run nahi kiya gaya hai.
Test pass karne ke liye minimal code likho. backend/src/routes/events.ts mein PUT /:id add karo jo authenticate aur requireAdmin use kare. Body se sirf name, venue, category, dateTime, price, seatsAvailable update ho sakein (code nahi badalna chahiye). findByIdAndUpdate (new: true) use karo. Event na mile (ya id invalid format ho) to status 404 aur { error: "Event not found" }. Success par status 200 aur { event: { id, code, name, venue, category, dateTime, price, seatsAvailable } }. Validation mat daalna. Commit mat karna. npm test mat chalana, main khud chalaungi.

events.ts mein PUT /:id route add kar diya gaya hai:

authenticate aur requireAdmin middleware use karta hai.
Invalid ObjectId format ya non-existent event par status 404 aur { error: 'Event not found' } return karta hai.
req.body se sirf name, venue, category, dateTime, price, seatsAvailable fields whitelist karke Event.findByIdAndUpdate(id, updates, { new: true }) chalata hai (code update nahi hota).
Success par status 200 aur { event: { id, code, name, venue, category, dateTime, price, seatsAvailable } } return karta hai.
Koi validation, commit, ya npm test run nahi kiya gaya hai.
Verification
.\backend\node_modules\.bin\tsc.cmd -p .\backend\tsconfig.json --noEmit exit code 0 ke saath pass hua.
Hum strict TDD follow kar rahe hain. backend/src/routes/events.test.ts mein naya describe('DELETE /api/events/:id', ...) likho, same DB setup ke saath. Event seedha events collection mein insert karo (Mongoose Event model se), admin aur normal user ke tokens pehle jaise banao. 4 alag it tests:

Admin token se valid id par status 200, aur uske baad Event.findById se event null mile.
Normal user token par status 403 aur error message, aur event DB mein abhi bhi ho.
Bina token ke status 401.
Valid format ki par nonexistent id par status 404 aur error message.

Implementation mat likho, route ya service mat banana. Existing tests mat chhedna. Commit mat karna. npm test mat chalana, main khud chalaungi.

events.test.ts mein naya describe('DELETE /api/events/:id', ...) block add kar diya gaya hai.

Summary
DB setup: beforeAll (MONGODB_URI_TEST connect), afterEach (users aur events collections clean), aur afterAll (disconnectDB).
4 it tests:
Admin token aur valid id par status 200, aur uske baad Event.findById se null check kiya gaya hai.
Normal user token par status 403, non-empty error message, aur Event.findById se DB mein event ka maujood rehna check kiya gaya hai.
Missing token par status 401 check kiya gaya hai.
Valid format wale nonexistent ObjectId par status 404 aur non-empty error message check kiya gaya hai.
Verification
.\backend\node_modules\.bin\tsc.cmd -p .\backend\tsconfig.json --noEmit exit code 0 ke saath pass hua.
Existing tests, routes/services, git commits, aur npm test ko chheda/run nahi kiya gaya hai.
Test pass karne ke liye minimal code likho. backend/src/routes/events.ts mein DELETE /:id add karo jo authenticate aur requireAdmin use kare. findByIdAndDelete se event hatao. Event na mile (ya id invalid format ho) to status 404 aur { error: "Event not found" }. Success par status 200 aur { message: "Event deleted" }. Kuch extra mat daalna (bookings ka check abhi nahi). Commit mat karna. npm test mat chalana, main khud chalaungi.

events.ts mein DELETE /:id route add kar diya gaya hai:

authenticate aur requireAdmin middleware use karta hai.
Shared getValidEventId aur sendEventNotFound helpers ke through invalid ObjectId format ya non-existent event par status 404 aur { error: 'Event not found' } return karta hai.
Event.findByIdAndDelete(id) se event delete karke status 200 aur { message: 'Event deleted' } return karta hai.
Koi extra bookings check, commit, ya npm test run nahi kiya gaya hai.
Verification
.\backend\node_modules\.bin\tsc.cmd -p .\backend\tsconfig.json --noEmit exit code 0 ke saath pass hua.
Refactor karo, behaviour bilkul same rakhna. backend/src/routes/events.ts ko todo:

backend/src/services/eventService.ts: createEvent, listUpcomingEvents, updateEvent, deleteEvent (DB logic, duplicate code 11000 handling, not found). Errors ke liye existing AppError use karo.
backend/src/utils/serializeEvent.ts (ya service ke andar ek helper): Event document ko { id, code, name, venue, category, dateTime, price, seatsAvailable } mein badalne ka ek hi function, taaki repeat na ho.
findByIdAndUpdate mein new: true ki jagah returnDocument: 'after' use karo (Mongoose deprecation warning hatane ke liye).
Route patla ho: sirf request padhe, service call kare, response de, AppError ko status code mein badle.

Naye tests mat likho, existing tests mat badalna. Commit mat karna. npm test mat chalana, main khud chalaungi.

Events routes ko service aur serializer layer mein refactor kar diya gaya hai, same behaviour preserve rakhte hue:

serializeEvent.ts: Single serializeEvent helper jo Event document ko { id, code, name, venue, category, dateTime, price, seatsAvailable } shape mein serialize karta hai.
eventService.ts: createEvent, listUpcomingEvents, updateEvent, aur deleteEvent functions add kiye gaye hain — Mongo duplicate key error (11000) par AppError('Event code already exists', 409), invalid/missing event par AppError('Event not found', 404), aur findByIdAndUpdate mein returnDocument: 'after' use kiya gaya hai.
events.ts: Thin route handlers jo sirf request parse karke service call karte hain, response bhejte hain, aur handleRouteError se AppError ko HTTP status + { error } JSON mein map karte hain.
Verification
.\backend\node_modules\.bin\tsc.cmd -p .\backend\tsconfig.json --noEmit exit code 0 ke saath pass hua.
Koi naya test nahi likha, existing tests nahi chhede, koi commit nahi kiya, aur npm test run nahi kiya gaya hai.