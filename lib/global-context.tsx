"use client"

import React, {createContext, useContext, useState} from "react"

export const GlobalContext = createContext(null)

export function GlobalProvider({children} : {children: React.ReactNode}) {
    const [line, setLine] = useState<string>("")

    return (
        <GlobalContext.Provider value={{ line, setLine }}>
            {children}
        </GlobalContext.Provider>
    )
}

export function useGlobalContext() {
    const context = useContext(GlobalContext)
    if (!context) {
        throw new Error("useGlobalContext must be used within a GlobalProvider")
    }
    return context
}