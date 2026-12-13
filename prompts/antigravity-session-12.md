Hum strict TDD follow kar rahe hain. Backend backend/ folder mein hai (Node, TypeScript, Express, Jest, Supertest). App backend/src/app.ts mein hai, aur health endpoint ka test backend/src/app.test.ts mein hai.

Naya test file backend/src/cors.test.ts likho. describe('CORS', ...) ke andar 3 alag it tests, jinhe DB ki zarurat nahi (health endpoint par):

Origin: http://localhost:5173
 header ke saath health endpoint par GET karo, response header access-control-allow-origin http://localhost:5173
 ho.
Preflight: OPTIONS request (Origin: http://localhost:5173
, Access-Control-Request-Method: POST, Access-Control-Request-Headers: authorization,content-type) par status 204, aur access-control-allow-headers mein authorization ho.
Kisi anjaan origin (http://evil.example.com
) se GET par access-control-allow-origin header na ho.

Implementation mat likho, cors package install mat karna, app.ts mat badalna. Existing tests mat chhedna. Commit mat karna. npm test mat chalana, main khud chalaungi.
cors.test.ts
 bana diya gaya hai. Ismein describe('CORS', ...) ke andar /api/health endpoint par 3 alag it tests hain:

Origin: http://localhost:5173 ke saath GET /api/health par access-control-allow-origin header http://localhost:5173 check karta hai.
Preflight OPTIONS /api/health (Origin: http://localhost:5173, Access-Control-Request-Method: POST, Access-Control-Request-Headers: authorization,content-type) par status 204 aur access-control-allow-headers mein authorization (case-insensitive) check karta hai.
Unknown origin (http://evil.example.com) ke saath GET /api/health par access-control-allow-origin header na hone (undefined) ko check karta hai.
Koi implementation, package install, existing test edit, commit, ya npm test run nahi kiya gaya hai. Aap ab npm test chala sakti hain.


est pass karne ke liye minimal code likho. backend/ mein cors package aur uske types (@types/cors, dev dependency) install karo. backend/src/app.ts mein cors middleware lagao, routes se pehle. Allowed origins .env ke CORS_ORIGINS (comma separated) se aayein, aur default http://localhost:5173
 ho. Methods GET, POST, PUT, DELETE, OPTIONS; allowed headers Content-Type aur Authorization. backend/.env.example mein CORS_ORIGINS=http://localhost:5173
 jodo (agar .env.example hai). Kuch extra mat daalna. Commit mat karna. npm test mat chalana, main khud chalaungi.
backend/src/app.ts aur backend/.env.example update kar diye hain; cors package install ho raha hai, complete hote hi @types/cors install karti hoon.

cors package install ho gaya hai; ab @types/cors (dev dependency) install ho raha hai. Complete hone par aage verify karti hoon.

CORS setup complete ho gaya hai:

package.json
: cors (^2.8.6) dependency aur @types/cors (^2.8.19) devDependency install kar di gayi hai.
app.ts
: Routes se pehle cors middleware lagaya gaya hai, jo process.env.CORS_ORIGINS (comma-separated, default http://localhost:5173) ko allowed origins ke roop mein use karta hai, aur methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'] tatha allowedHeaders: ['Content-Type', 'Authorization'] configure karta hai.
.env.example
: CORS_ORIGINS=http://localhost:5173 add kar diya gaya hai.
Koi commit ya npm test nahi chalaya gaya hai—aap ab khud tests run kar sakti hain.



hide snow
