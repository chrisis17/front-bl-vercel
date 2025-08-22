"use client"

import { createContext, useContext, useState } from "react"

const ErrorsContext = createContext({
  errors: [],
  setErrors: (errors) => {},
})

export function ErrorsProvider({ children }) {
  const [errors, setErrors] = useState([])

  return <ErrorsContext.Provider value={{ errors, setErrors }}>{children}</ErrorsContext.Provider>
}

export function useErrorsContext() {
  return useContext(ErrorsContext)
}
