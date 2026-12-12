Tool: Antigravity (Gemini)
Hum strict TDD follow kar rahe hain. Backend backend/ folder mein hai (Node, TypeScript, Express, Jest, Supertest, Mongoose, MongoDB Atlas). POST /api/auth/register already bana hua hai (backend/src/routes/auth.ts, backend/src/models/User.ts), aur uske tests backend/src/routes/auth.test.ts mein hain. Sirf ek failing test likho, auth.test.ts mein existing describe ke andar naya test: register par missing name bhejo, to status 400 aaye aur response body mein error message ho. Implementation mat likho, auth.ts ya User.ts mat badalna. Existing tests mat chhedna. Commit mat karna. npm test mat chalana, main khud chalaungi.

auth.test.ts mein existing describe('POST /api/auth/register', ...) block ke andar ek naya failing test add kar diya hai:


  
Missing name ke saath POST /api/auth/register par request bhejta hai.

  
Status 400 aur response body (message ya error) mein non-empty string error message assert karta hai.

  

auth.ts, User.ts, aur existing tests ko touch nahi kiya gaya hai, commit nahi kiya hai, aur npm test bhi nahi chalaya hai. Aap ab tests run kar sakti hain.

Test pass karne ke liye minimal code likho. Register route mein agar name missing ya empty string ho to status 400 aur { error: "Name is required" } return karo. Email ya password ki validation abhi mat daalna. Commit mat karna. npm test mat chalana, main khud chalaungi.

auth.ts mein POST /api/auth/register handler ke andar minimal validation add kar di hai:


  
Agar name missing ho (typeof name !== 'string') ya empty string ho (name.trim() === ''), to route status 400 aur { error: 'Name is required' } return karta hai.

  

Email ya password validation add nahi ki gayi hai, commit nahi kiya hai, aur npm test bhi nahi chalaya hai. Aap ab tests run kar sakti hain.

Hum strict TDD follow kar rahe hain. Sirf ek failing test likho, backend/src/routes/auth.test.ts mein existing describe ke andar naya test: register par invalid email format bhejo (jaise "not-an-email"), to status 400 aaye aur response body mein error message ho. Implementation mat likho, auth.ts ya User.ts mat badalna. Existing tests mat chhedna. Commit mat karna. npm test mat chalana, main khud chalaungi.

auth.test.ts mein existing describe('POST /api/auth/register', ...) block ke andar ek naya failing test add kar diya hai:


  
Invalid email format ("not-an-email") ke saath POST /api/auth/register par request bhejta hai.

  
Status 400 aur response body (message ya error) mein non-empty string error message assert karta hai.

  

auth.ts, User.ts, aur existing tests ko touch nahi kiya gaya hai, commit nahi kiya hai, aur npm test bhi nahi chalaya hai. Aap ab tests run kar sakti hain.

Test pass karne ke liye minimal code likho. Register route mein agar email missing ho ya valid email format na ho (simple regex jaise /^[^\s@]+@[^\s@]+\.[^\s@]+$/) to status 400 aur { error: "Valid email is required" } return karo. Password ki validation abhi mat daalna. Commit mat karna. npm test mat chalana, main khud chalaungi.

auth.ts mein POST /api/auth/register handler ke andar minimal email validation add kar di hai:


  
Agar email missing ho (typeof email !== 'string') ya /^[^\s@]+@[^\s@]+\.[^\s@]+$/ regex match na kare, to status 400 aur { error: 'Valid email is required' } return karta hai.

  

Password validation add nahi ki gayi hai, commit nahi kiya hai, aur npm test bhi nahi chalaya hai. Aap ab tests run kar sakti hain.

Hum strict TDD follow kar rahe hain. Sirf ek failing test likho, backend/src/routes/auth.test.ts mein existing describe ke andar naya test: register par password 8 characters se chhota bhejo (jaise "abc123"), to status 400 aaye aur response body mein error message ho. Implementation mat likho, auth.ts ya User.ts mat badalna. Existing tests mat chhedna. Commit mat karna. npm test mat chalana, main khud chalaungi.

auth.test.ts mein existing describe('POST /api/auth/register', ...) block ke andar ek naya failing test add kar diya hai:


  
8 characters se chhota password ("abc123") bhej kar POST /api/auth/register par request karta hai.

  
Status 400 aur response body (message ya error) mein non-empty string error message assert karta hai.

  

auth.ts, User.ts, aur existing tests ko touch nahi kiya gaya hai, commit nahi kiya hai, aur npm test bhi nahi chalaya hai. Aap ab tests run kar sakti hain.

Green: password length validation 🟢

Antigravity (session 4) mein ye prompt do:

Test pass karne ke liye minimal code likho. Register route mein agar password missing ho ya 8 characters se chhota ho to status 400 aur { error: "Password must be at least 8 characters" } return karo. Commit mat karna. npm test mat chalana, main khud chalaungi.

auth.ts mein POST /api/auth/register handler ke andar minimal password validation add kar di hai:


  
Agar password missing ho (typeof password !== 'string') ya 8 characters se chhota ho (password.length < 8), to status 400 aur { error: 'Password must be at least 8 characters' } return karta hai.

  

Commit nahi kiya hai aur npm test bhi nahi chalaya hai. Aap ab tests run kar sakti hain.