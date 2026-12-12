Tool: Antigravity (Gemini)

Hum strict TDD follow kar rahe hain. Backend backend/ folder mein hai (Node, TypeScript, Express, Jest, Supertest, Mongoose, MongoDB Atlas, bcryptjs, jsonwebtoken). POST /api/auth/register already bana hua hai (backend/src/routes/auth.ts, backend/src/models/User.ts), tests backend/src/routes/auth.test.ts mein hain. JWT_SECRET .env mein hai.

auth.test.ts mein ek naya describe('POST /api/auth/login', ...) block likho, same DB setup (beforeAll connect, afterEach users collection saaf, afterAll disconnect) ke saath. Isme 3 alag it tests:

Register kiye hue user ke sahi email/password par status 200, aur body mein token (string) aur user (id, name, email, role, bina password).
Sahi email par galat password se status 401 aur error message.
Unknown email par status 401 aur error message.

Implementation mat likho, auth.ts ya User.ts mat badalna. Existing tests mat chhedna. Commit mat karna. npm test mat chalana, main khud chalaungi.

auth.test.ts mein describe('POST /api/auth/login', ...) block pehle se hi uncommitted change ke roop mein maujood hai aur aapki sabhi requirements ko poora karta hai:


  
DB Setup (auth.test.ts): beforeAll (connectDB), afterEach (users collection deleteMany({})), aur afterAll (disconnectDB).

  
3 it tests:
  
  

  
Valid login (auth.test.ts): Registered user ke sahi email/password par 200, token non-empty string, aur user object (id, name, email, role, bina password ke).

  
Wrong password (auth.test.ts): Registered email par galat password ke saath 401 aur non-empty error message (message ya error).

  
Unknown email (auth.test.ts): Unknown email par 401 aur non-empty error message (message ya error).

  

  

Existing POST /api/auth/register tests, auth.ts, aur User.ts untouched hain, koi commit nahi kiya gaya hai, aur npm test nahi chalaya gaya hai. Aap ab npm test chala kar red phase verify kar sakti hain.

Test pass karne ke liye minimal code likho. backend/src/routes/auth.ts mein POST /login add karo. Email se user dhundo (User.findOne({ email })), bcryptjs.compare se password check karo. Unknown email ya galat password dono par status 401 aur { error: "Invalid email or password" } return karo. Sahi credentials par jsonwebtoken se token banao (payload mein user id aur role, process.env.JWT_SECRET se sign, expiry 1d) aur status 200 ke saath { token, user: { id, name, email, role } } return karo, password kabhi nahi. Commit mat karna. npm test mat chalana, main khud chalaungi.

auth.ts mein POST /login route add kar diya hai:


  
Validation & lookup: req.body se email aur password check karke User.findOne({ email }) aur bcrypt.compare se credentials verify karta hai.

  
Unauthorized (401): Non-string input, unknown email, ya galat password par 401 status aur { error: 'Invalid email or password' } return karta hai.

  
Token & response (200): Sahi credentials par process.env.JWT_SECRET se { id: user._id.toString(), role: user.role } payload aur '1d' expiry ke saath jwt.sign karta hai, aur { token, user: { id, name, email, role } } (bina password) return karta hai.

  
TypeScript declaration: Kyunki @types/jsonwebtoken installed nahi hai, jsonwebtoken.d.ts add ki gayi hai. npx tsc --noEmit exit code 0 ke saath pass hua.

  

Koi commit nahi kiya hai aur npm test nahi chalaya hai — ab aap npm test chala sakti hain.

Refactor karo, behaviour bilkul same rakhna. backend/src/routes/auth.ts ko 3 hisso mein todo:

backend/src/validators/authValidator.ts: validateRegisterInput(body) jo error message ya null return kare.
backend/src/services/authService.ts: registerUser(...) (duplicate check, bcrypt hash, save) aur loginUser(...) (user dhundo, password compare, JWT banao). Errors ke liye backend/src/errors/AppError.ts mein AppError class (statusCode ke saath) use karo.
auth.ts route patla ho: sirf request padhe, validator/service call kare, response de, aur AppError ko sahi status code mein badle.

Naye tests mat likho, existing tests mat badalna. backend/src/types/jsonwebtoken.d.ts ko dekho: agar @types/jsonwebtoken ke saath uski zarurat nahi hai to hata do, par tests pass rehne chahiye. Commit mat karna. npm test mat chalana, main khud chalaungi.

auth.ts ko same behaviour ke saath 3 hisson mein refactor kar diya hai:


  
AppError.ts: AppError class add ki gayi hai jo message aur statusCode carry karti hai.

  
authValidator.ts: validateRegisterInput(body) extract kiya gaya hai jo invalid input par error message string aur valid input par null return karta hai.

  
authService.ts: registerUser (duplicate check, bcrypt.hash, User.create, 11000 handling) aur loginUser (user lookup, bcrypt.compare, jwt.sign with { id, role }, process.env.JWT_SECRET, '1d' expiry) move kiye gaye hain; errors ke liye AppError (409 / 401) throw hota hai aur password kabhi return nahi hota.

  
auth.ts: Route handlers ab sirf request padhte hain, validator/service call karte hain, response bhejte hain, aur handleRouteError ke zariye AppError ko uske statusCode aur { error: err.message } mein convert karte hain.

  

jsonwebtoken.d.ts check: package.json aur backend/node_modules/@types mein @types/jsonwebtoken installed nahi hai (Test-Path backend\node_modules\@types\jsonwebtoken -> False), isliye jsonwebtoken.d.ts ko rakha gaya hai.

npx tsc --noEmit exit code 0 ke saath pass hua. Koi test file modify ya add nahi ki gayi hai, koi commit nahi kiya gaya hai, aur npm test nahi chalaya gaya hai — ab aap npm test chala sakti hain.