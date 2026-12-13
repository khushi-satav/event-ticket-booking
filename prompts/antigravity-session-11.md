Tool: Antigravity (Gemini)

Hum strict TDD follow kar rahe hain. Backend backend/ folder mein hai (Node, TypeScript, Express, Jest, Supertest, Mongoose, MongoDB Atlas, JWT). Events ka code backend/src/routes/events.ts, backend/src/services/eventService.ts, backend/src/models/Event.ts mein hai, aur test pattern backend/src/routes/events.test.ts mein hai (admin token helper, DB setup).

backend/src/routes/events.test.ts ke describe('PUT /api/events/:id', ...) ke andar 2 naye it tests likho:

Do events (code EVT-A aur EVT-B) insert karo. Admin token se EVT-B ko { code: "EVT-A" } se update karo: status 409 aur error message, aur EVT-B ka code DB mein unchanged.
Admin token se event ko naya unique code (EVT-NEW) se update karo: status 200, response mein code: "EVT-NEW".

Implementation mat likho, route ya service mat badalna. Existing tests mat chhedna. Commit mat karna. npm test mat chalana, main khud chalaungi.

events.test.ts mein describe('PUT /api/events/:id', ...) ke andar 2 naye it tests add kar diye gaye hain:


  
Duplicate code update (409): EVT-A aur EVT-B insert karke admin token se EVT-B ko { code: 'EVT-A' } ke saath PUT karta hai, status 409 aur error message verify karta hai, aur DB mein EVT-B ka code unchanged ('EVT-B') check karta hai (events.test.ts).

  
Unique code update (200): Admin token se event ko { code: 'EVT-NEW' } se PUT karta hai, aur status 200 ke saath response.body.event mein code: 'EVT-NEW' verify karta hai (events.test.ts).

  

Route, service, ya existing tests mein koi change nahi kiya gaya hai, commit nahi kiya gaya hai, aur npm test nahi chalaya gaya hai.

Test pass karne ke liye minimal code likho. backend/src/services/eventService.ts ke updateEvent mein code ko bhi updatable fields mein jodo. Agar naya code kisi doosre event se match kare (Mongo duplicate key error 11000), to AppError 409 "Event code already exists" do, aur event unchanged rahe. Create wali duplicate handling ka helper reuse karo agar ho. Kuch extra mat daalna. Commit mat karna. npm test mat chalana, main khud chalaungi.

eventService.ts mein minimal changes kar diye gaye hain:


  
UPDATABLE_EVENT_FIELDS mein 'code' add kiya gaya hai (eventService.ts).

  
updateEvent mein await Event.init() ke saath Event.findByIdAndUpdate ko try/catch mein wrap karke existing isDuplicateKeyError helper reuse kiya gaya hai, jo Mongo duplicate key error (11000) par new AppError('Event code already exists', 409) throw karta hai aur DB update fail hone par event unchanged rehta hai (eventService.ts).

  

Koi extra code add nahi kiya gaya hai, commit nahi kiya gaya hai, aur npm test nahi chalaya gaya hai.

Hum strict TDD follow kar rahe hain. backend/src/routes/events.test.ts mein naya describe('Event input validation', ...) likho, same DB setup aur admin token helper ke saath. 6 alag it tests (admin token se):

POST /api/events mein price: -10 par status 400 aur error message, DB mein event na bane.
POST /api/events mein seatsAvailable: -5 ya non-integer (2.5) par status 400.
POST /api/events mein dateTime: "not-a-date" par status 400.
POST /api/events mein required field missing (name ya venue ya code ya category) par status 400 aur error message.
PUT /api/events/:id mein price: -1 par status 400, event DB mein unchanged.
PUT /api/events/:id mein seatsAvailable: -1 par status 400, event unchanged.

Implementation mat likho, route ya service mat badalna. Existing tests mat chhedna. Commit mat karna. npm test mat chalana, main khud chalaungi.

events.test.ts mein describe('Event input validation', ...) add kar diya gaya hai, same DB setup (beforeAll, afterEach, afterAll) aur getAdminToken helper ke saath 6 it tests ke saath:


  
POST /api/events mein price: -10 par status 400, error message, aur DB mein koi event save na ho (events.test.ts).

  
POST /api/events mein seatsAvailable: -5 aur 2.5 par status 400 (events.test.ts).

  
POST /api/events mein dateTime: 'not-a-date' par status 400 (events.test.ts).

  
POST /api/events mein required field (name) missing hone par status 400 aur error message (events.test.ts).

  
PUT /api/events/:id mein price: -1 par status 400 aur DB mein event unchanged (events.test.ts).

  
PUT /api/events/:id mein seatsAvailable: -1 par status 400 aur DB mein event unchanged (events.test.ts).

  

Route, service, ya existing tests ko touch nahi kiya gaya hai, commit nahi kiya gaya hai, aur npm test nahi chalaya gaya hai.

Test pass karne ke liye minimal code likho. backend/src/validators/eventValidator.ts banao: validateEventInput(body, { partial }). Create mein code, name, venue, category non-empty strings, dateTime valid date, price number >= 0, seatsAvailable integer >= 0 required. Update (partial) mein sirf jo fields diye gaye hon unhe wahi rules se check karo. Galat ho to AppError 400 clear message ke saath. eventService.createEvent aur updateEvent ke shuru mein ise call karo. Kuch extra mat daalna. Commit mat karna. npm test mat chalana, main khud chalaungi.

eventValidator.ts bana diya gaya hai aur eventService.ts mein integrate kar diya gaya hai:


  
validateEventInput(body, { partial }) (eventValidator.ts):
  
  

  
Full mode (partial = false): code, name, venue, category non-empty strings, dateTime valid date, price finite number >= 0, aur seatsAvailable integer >= 0 require karta hai.

  
Partial mode (partial = true): sirf jo fields pass kiye gaye hon (!== undefined) unhi par wahi rules check karta hai.

  
Validation fail hone par clear message ke saath AppError(..., 400) throw karta hai.

  

  
createEvent aur updateEvent (eventService.ts):
  
  

  
createEvent ke shuru mein validateEventInput(input) aur updateEvent ke shuru mein validateEventInput(input, { partial: true }) call kiya gaya hai.

  

  

Koi extra code nahi daala gaya hai, commit nahi kiya gaya hai, aur npm test nahi chalaya gaya hai.