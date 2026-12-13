export interface User {
  id: string
  name: string
  email: string
  role: string
}

export interface AuthState {
  user: User | null
  token: string | null
  isAuthenticated: boolean
}

export interface Event {
  id: string
  code: string
  name: string
  venue: string
  category: string
  dateTime: string
  price: number
  seatsAvailable: number
}
