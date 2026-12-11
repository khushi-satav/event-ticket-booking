ool: Antigravity (Gemini)
Hum strict TDD follow kar rahe hain. Backend backend/ folder mein hai (Node, TypeScript, Express, Jest, Supertest, Mongoose). Sirf ek failing test likho: backend/src/config/db.test.ts mein. Test ./db se connectDB aur disconnectDB import karega. Test process.env.MONGODB_URI_TEST (dotenv se load karke) ke saath connectDB(uri) call kare, aur expect kare ki mongoose.connection.readyState 1 ho. Test ke baad disconnectDB() call kare. Implementation mat likho, db.ts mat banana. Commit mat karna. npm test mat chalana, main khud chalaungi.

db.test.ts mein ek failing test likh diya hai:


  
./db se connectDB aur disconnectDB import karta hai.

  
dotenv.config() se environment variables load karke process.env.MONGODB_URI_TEST ke saath connectDB(uri) call karta hai.

  
mongoose.connection.readyState ko 1 expect karta hai.

  
Test ke baad afterAll mein disconnectDB() call karta hai.

  

Instructions ke mutabik db.ts nahi banaya gaya hai, npm test nahi chalaya gaya hai, aur koi commit nahi kiya gaya hai. Aap ab npm test chala kar failing test verify kar sakti hain.

Test pass karne ke liye minimal code likho. backend/src/config/db.ts banao jisme connectDB(uri: string) (mongoose.connect call kare) aur disconnectDB() (mongoose.disconnect call kare) export ho. Kuch extra mat daalna. Commit mat karna. npm test mat chalana, main khud chalaungi.

db.ts bana diya hai minimal implementation ke saath:


  
connectDB(uri: string): await mongoose.connect(uri) call karta hai.

  
disconnectDB(): await mongoose.disconnect() call karta hai.

  

Koi extra code add nahi kiya gaya hai, commit nahi kiya gaya hai, aur npm test nahi chalaya gaya hai. Aap ab npm test chala kar verify kar sakti hain.