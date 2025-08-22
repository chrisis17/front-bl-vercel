"use client"

import { createContext, useContext, useState, useEffect } from "react"
import { useRouter } from "next/navigation"

const UserContext = createContext({
  userData: null,
  logout: () => {},
})

export function UserProvider({ children }) {
  const [userData, setUserData] = useState(null)
  const router = useRouter()

  useEffect(() => {
    // Load user data from localStorage on component mount
    const storedUserData = localStorage.getItem("userData")
    if (storedUserData) {
      try {
        setUserData(JSON.parse(storedUserData))
      } catch (error) {
        console.error("Failed to parse user data:", error)
        // If data is corrupted, redirect to login
        router.push("/")
      }
    } else {
      // No user data found, redirect to login
      router.push("/")
    }
  }, [router])

  const logout = () => {
    localStorage.removeItem("userData")
    localStorage.removeItem("access_token")
    setUserData(null)
    router.push("/")
  }

  return <UserContext.Provider value={{ userData, logout }}>{children}</UserContext.Provider>
}

export function useUserContext() {
  return useContext(UserContext)
}
