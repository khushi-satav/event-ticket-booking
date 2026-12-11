Tool: Antigravity (Gemini)
Hum strict TDD follow kar rahe hain. Backend backend/ folder mein hai (Node, TypeScript, Express, Jest, Supertest).

Sirf ek failing test likho: backend/src/app.test.ts mein GET /api/health ka test, jo status 200 aur body { "status": "ok" } expect kare. Test ./app se app import karega.

Implementation mat likho, app.ts mat banana. Commit mat karna. Bas test file banao.npm test bhi mat chalana, main khud chalaunga.

Failing test file app.test.ts bana di gayi hai:

./app se app aur supertest se request import karta hai.
GET /api/health ke liye ek single test case hai jo response.status 200 aur response.body { status: 'ok' } expect karta hai.
Koi implementation ya app.ts nahi banaya gaya, koi commit nahi kiya gaya, aur npm test nahi chalaya gaya.

Note: package.json mein abhi "test" script "echo \"Error: no test specified\" && exit 1" par set hai, aur tsconfig.json mein "module": "nodenext", "types": [], aur "verbatimModuleSyntax": true enabled hain — agar Jest chalane par config error aaye to npx jest ya tsconfig/package.json scripts update karne ki zaroorat pad sakti hai.

Test pass karne ke liye minimal code likho. backend/src/app.ts banao jo Express app create kare, GET /api/health par { status: "ok" } return kare, aur export default app kare. Server start (listen) app.ts mein mat karna, wo alag server.ts mein hoga. Kuch extra feature mat daalna. Commit mat karna. npm test mat chalana, main khud chalaungi.

Minimal implementation app.ts mein bana di gayi hai:

Express app create karke GET /api/health par status 200 ke saath { status: 'ok' } return karta hai.
export default app karta hai, bina listen() ya kisi extra feature ke.
Koi commit nahi kiya gaya aur npm test nahi chalaya gaya.
backend/src/server.ts banao jo ./app se app import kare aur process.env.PORT (default 3000) par listen kare, aur start hone par console mein message print kare. Kuch extra mat daalna. Commit mat karna.

server.ts bana diya gaya hai:

./app se app import karta hai.
Number(process.env.PORT) || 3000 par app.listen(...) call karta hai aur start hone par console mein message print karta hai.
Koi extra code add nahi kiya gaya aur koi commit nahi kiya gaya.