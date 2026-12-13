Tool: Antigravity (Gemini)

Hum strict TDD follow kar rahe hain. Frontend frontend/ folder mein hai (Vite, React, TypeScript, Tailwind v4, React Router, Vitest, React Testing Library, user-event). Pehle se bane hain: src/api/client.ts, src/context/AuthContext.tsx, src/types/index.ts. Inhe padho aur unhi ka pattern use karo. Backend POST /api/auth/login { token, user } return karta hai, galat credentials par 401 aur { error }.

Naya test file frontend/src/pages/LoginPage.test.tsx likho. Component ko MemoryRouter aur AuthProvider ke andar render karo, aur network ko mock karo (vi.stubGlobal('fetch', ...) ya src/api/client ko mock karo). describe('LoginPage', ...) ke andar 4 alag it tests:

Email field, password field aur "Log in" button dikhein.
Email ya password khaali ho to submit par error message dikhe aur fetch call na ho.
Backend 401 de to error message screen par dikhe.
Backend success ({ token, user }) de to token localStorage mein save ho aur user events page (/) par navigate ho jaye.

Implementation mat likho, LoginPage ya koi component mat banana. Existing tests mat chhedna. Commit mat karna. npm test mat chalana, main khud chalaungi.

LoginPage.test.tsx create kar diya hai, aur koi component implementation, existing test edit, commit, ya npm test run nahi kiya hai.

Kya likha gaya hai

client.ts, AuthContext.tsx, aur index.ts ke patterns (TOKEN_STORAGE_KEY, AuthProvider, User, aur JSON Response format) ke hisab se describe('LoginPage', ...) mein MemoryRouter + AuthProvider wrapper aur vi.stubGlobal('fetch', ...) mock ke saath 4 it tests add kiye hain:


  
Fields & button: Email aur Password inputs (getByLabelText) aur "Log in" button (getByRole('button', { name: /log in/i })) render hote hain.

  
Empty validation: Email ya password khaali hone par submit karne se role="alert" error message dikhta hai aur fetch call nahi hota.

  
401 error handling: Backend 401 aur { error: 'Invalid email or password' } return kare to POST /api/auth/login call ke baad error message screen par render hota hai.

  
Successful login: Backend { token, user } return kare to TOKEN_STORAGE_KEY ('token') localStorage mein save hota hai aur user / (Events Page) par navigate ho jata hai.

  

Ab aap frontend folder mein npm test chala kar failing TDD state verify kar sakti hain.

Test pass karne ke liye minimal code likho. frontend/src/pages/LoginPage.tsx banao (default export). Email aur password inputs (labels ke saath), "Log in" button. Submit par: dono fields khaali na hon, warna error message dikhao aur API call mat karo. AuthContext ka login use karo (ya api/client se POST /api/auth/login), success par token TOKEN_STORAGE_KEY se localStorage mein save ho aur / par navigate ho. Backend error (401) par error message screen par dikhao. Styling Tailwind se: indigo-600 primary button (hover indigo-700), white card, rounded-xl, slate-50 page background, error text rose-600. Register page ka link ("Create an account") bhi rakho. Kuch extra feature mat daalna. Commit mat karna. npm test mat chalana, main khud chalaungi.

LoginPage.tsx create kar diya hai (default export LoginPage), aur commit ya npm test run nahi kiya hai.

Implementation summary

  
Form & validation: Email aur Password labeled inputs aur "Log in" submit button (noValidate form ke saath). Dono mein se koi bhi field khaali ho to role="alert" error ("Email and password are required") dikhata hai aur API call nahi karta.

  
Auth & navigation: client.ts ke api.post('/api/auth/login', ...) se login request bhejta hai, success par AuthContext.tsx ka login(data.token, data.user) call karke TOKEN_STORAGE_KEY ('token') mein token save karta hai aur navigate('/') karta hai.

  
Error handling: ApiError / backend 401 error message ko text-rose-600 ke saath role="alert" mein render karta hai.

  
Styling & link: bg-slate-50 page background, white rounded-xl card, bg-indigo-600 hover:bg-indigo-700 button, aur /register ke liye "Create an account" Link diya gaya hai.

  

Ab aap frontend folder mein npm test chala sakti hain.