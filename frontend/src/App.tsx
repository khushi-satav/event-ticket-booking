import { Route, Routes } from 'react-router-dom'

function App() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Routes>
        <Route
          path="/"
          element={
            <main className="mx-auto max-w-5xl px-4 py-12">
              <h1 className="text-2xl font-semibold tracking-tight">
                Event Ticket Booking
              </h1>
            </main>
          }
        />
      </Routes>
    </div>
  )
}

export default App
