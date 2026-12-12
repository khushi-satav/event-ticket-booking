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