Tool: Antigravity (Gemini)

Pehla Red prompt:

Hum strict TDD follow kar rahe hain. Backend backend/ folder mein hai (Node, TypeScript, Express, Jest, Supertest, Mongoose). Sirf ek failing test likho: backend/src/routes/auth.test.ts mein POST /api/auth/register. Valid body { name, email, password } par status 201 aaye, response body mein user ho jisme id, name, email, role ho, aur password na ho. Test ../app se app aur ../config/db se connectDB/disconnectDB import kare, MONGODB_URI_TEST (dotenv se) use kare, beforeAll mein connect, afterEach mein users collection saaf kare, afterAll mein disconnect. Implementation mat likho, koi route ya model mat banana. Commit mat karna. npm test mat chalana, main khud chalaungi.

auth.test.ts mein POST /api/auth/register ka ek failing test add kar diya hai:


  
../app se app aur ../config/db se connectDB / disconnectDB import karta hai, aur dotenv ke through MONGODB_URI_TEST use karta hai.

  
beforeAll mein DB connect, afterEach mein users collection clear (deleteMany({})), aur afterAll mein DB disconnect karta hai.

  
Valid { name, email, password } payload bhejkar status 201, response.body.user mein id, name, email, role ki maujoodgi, aur password property na hone ko assert karta hai.

  
Koi implementation, route, ya model add nahi kiya gaya hai, commit nahi kiya hai, aur npm test bhi nahi chalaya hai. Ab aap khud npm test chala kar Red state verify kar sakti hain.

  
Test pass karne ke liye minimal code likho. backend/src/models/User.ts mein Mongoose User model (name, email unique, password, role default "USER"), aur backend/src/routes/auth.ts mein POST /register jo user create kare aur 201 ke saath { user: { id, name, email, role } } return kare (password response mein na ho). app.ts mein express.json() aur route ko /api/auth par mount karo. Abhi password hashing, validation ya duplicate check mat daalna. Commit mat karna. npm test mat chalana, main khud chalaungi.

Minimal Green implementation add kar diya hai:


  
User.ts: name, email (unique: true), password, aur role (default: 'USER') ke saath Mongoose User model banaya.

  
auth.ts: POST /register route add kiya jo User.create se user banata hai aur 201 ke saath { user: { id, name, email, role } } return karta hai (bina password ke).

  
app.ts: express.json() middleware add kiya aur authRoutes ko /api/auth par mount kiya.

  

Password hashing, validation, ya duplicate check add nahi kiya hai, commit nahi kiya hai, aur npm test bhi nahi chalaya hai. Ab aap npm test chala kar verify kar sakti hain.

Hum strict TDD follow kar rahe hain. Sirf ek failing test likho, backend/src/routes/auth.test.ts mein existing describe ke andar naya test: register ke baad DB mein user ka password field plain text na ho (register body wale password se alag ho), aur bcrypt.compare(plainPassword, storedPassword) true return kare. DB se user mongoose.connection.collection('users').findOne({ email }) se padho. Implementation mat likho, auth.ts ya User.ts mat badalna. Existing tests mat chhedna. Commit mat karna. npm test mat chalana, main khud chalaungi.

auth.test.ts mein existing describe block ke andar ek naya failing test add kar diya hai:


  
POST /api/auth/register ke baad mongoose.connection.collection('users').findOne({ email: payload.email }) se saved user read karta hai.

  
Verify karta hai ki DB mein stored password plain text (payload.password) ke barabar nahi hai aur bcrypt.compare(payload.password, savedUser?.password as string) true return karta hai.

  

Existing tests, auth.ts, aur User.ts ko nahi chheda hai, commit nahi kiya hai, aur npm test bhi nahi chalaya hai. Ab aap npm test chala kar Red state verify kar sakti hain.

Test pass karne ke liye minimal code likho. Register route mein user save karne se pehle password ko bcryptjs se hash karo (salt rounds 10). Plain password kabhi DB mein save na ho. Response mein password abhi bhi na aaye. Validation ya duplicate check mat daalna. Commit mat karna. npm test mat chalana, main khud chalaungi.

auth.ts mein POST /register route ko update kar diya hai:


  
User.create se pehle bcrypt.hash(password, 10) se password hash kiya jata hai aur DB mein sirf hashedPassword save hota hai.

  
Response ab bhi 201 ke saath { user: { id, name, email, role } } return karta hai (bina password ke).

  

Validation ya duplicate check add nahi kiya hai, commit nahi kiya hai, aur npm test bhi nahi chalaya hai. Ab aap npm test chala kar verify kar sakti hain.

Test pass karne ke liye minimal code likho. Register route mein duplicate email par 409 status aur { error: "Email already registered" } return karo. Pehle User.findOne({ email }) se check karo, aur saath mein MongoDB duplicate key error (code 11000) bhi handle karo (race condition ke liye). Validation mat daalna. Commit mat karna. npm test mat chalana, main khud chalaungi.

auth.ts mein POST /register route ko update kar diya hai:


  
Pehle User.findOne({ email }) se check karta hai; agar user already exist karta hai toh 409 status ke saath { error: 'Email already registered' } return karta hai.

  
Race condition ke liye User.create ko try/catch mein rakha hai aur MongoDB duplicate key error (code === 11000) par bhi 409 status ke saath { error: 'Email already registered' } return karta hai.

  

Koi extra validation add nahi ki hai, commit nahi kiya hai, aur npm test bhi nahi chalaya hai. Ab aap npm test chala kar verify kar sakti hain.