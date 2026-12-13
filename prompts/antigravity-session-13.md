Tool: Antigravity (Gemini) l
Repo root mein frontend/ folder banao: Vite + React + TypeScript project. Tailwind CSS (v4, @tailwindcss/vite plugin), React Router, Vitest + React Testing Library + jest-dom + user-event install karo. npm test script vitest run ho, aur test:coverage bhi ho. .env.example mein VITE_API_URL=http://localhost:5000 ho. Folder structure: src/api (fetch wrapper jo token Authorization header mein lagaye), src/context (AuthContext), src/components, src/pages, src/types. Abhi koi page ya feature mat banana, sirf setup aur ek simple App smoke test jo pass ho. index.css mein Inter font aur Tailwind import ho, aur body ka background slate-50 ho. .gitignore mein node_modules, dist, .env ho. Commit mat karna. Test mat chalana, main khud chalaungi.

frontend/ folder mein Vite + React + TypeScript project scaffold ho raha hai; complete hone ka wait kar rahe hain.

Frontend dependencies aur testing packages install karne ki command chal rahi hai; complete hone ka wait kar rahe hain.

frontend/ folder mein Vite + React + TypeScript project setup ho gaya hai.

Kya-kya setup kiya gaya:

  
Packages & Scripts (package.json):
  
  

  
tailwindcss + @tailwindcss/vite (v4), react-router-dom, vitest, @vitest/coverage-v8, jsdom, @testing-library/react, @testing-library/jest-dom, aur @testing-library/user-event install kiye gaye hain.

  
"test": "vitest run" aur "test:coverage": "vitest run --coverage" scripts add ki gayi hain.

  

  
Vite, Vitest & TypeScript Config:
  
  

  
vite.config.ts mein @vitejs/plugin-react, @tailwindcss/vite, aur Vitest (environment: 'jsdom', globals: true, setupFiles: './src/setupTests.ts') configure kiya gaya hai.

  
setupTests.ts aur tsconfig.app.json mein @testing-library/jest-dom/vitest aur Vitest globals types configured hain.

  

  
Environment & Gitignore:
  
  

  
.env.example mein VITE_API_URL=http://localhost:5000 set hai.

  
.gitignore mein node_modules, dist, coverage, aur .env included hain.

  

  
Styling:
  
  

  
index.css mein Inter font aur Tailwind CSS import hai, aur body par bg-slate-50 set hai.

  

  
Folder Structure:
  
  

  
src/api: client.ts — apiFetch aur api wrapper jo VITE_API_URL use karta hai aur localStorage se token lekar Authorization: Bearer <token> header attach karta hai.

  
src/context: AuthContext.tsx — AuthProvider aur useAuth (user, token, isAuthenticated, login, logout, setUser).

  
src/types: index.ts — User aur AuthState interfaces.

  
src/components/ aur src/pages/ directories ready hain.

  

  
Minimal Shell & Smoke Test:
  
  

  
main.tsx aur App.tsx mein BrowserRouter, AuthProvider, aur ek minimal root route shell wired hai (koi page ya feature nahi banaya gaya).

  
App.test.tsx mein simple smoke test add kiya gaya hai.

  

  
Verification:

  
npm run build (tsc -b && vite build) pass hua (0 errors).

  
npm run lint (oxlint) 0 errors ke saath pass hua (1 warning src/context/AuthContext.tsx mein useAuth hook export par react(only-export-components)).

  
Aapke instruction ke mutabik tests run nahi kiye gaye aur koi git commit nahi kiya gaya hai. Aap cd frontend karke npm test run kar sakti hain.

  