"use client"

import type React from "react"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const [isAuthenticated, setIsAuthenticated] = useState(false)

  useEffect(() => {
    const checkAuth = () => {
      const sessionData = localStorage.getItem("auth_session")

      if (!sessionData) {
        router.push("/login")
        return
      }

      const session = JSON.parse(sessionData)

      // Check if session is expired
      if (Date.now() > session.expiresAt) {
        localStorage.removeItem("auth_session")
        router.push("/login")
        return
      }

      setIsAuthenticated(true)

      // Set up interval to check session every minute
      const interval = setInterval(() => {
        const currentSession = localStorage.getItem("auth_session")
        if (!currentSession) {
          router.push("/login")
          return
        }

        const parsedSession = JSON.parse(currentSession)
        if (Date.now() > parsedSession.expiresAt) {
          localStorage.removeItem("auth_session")
          alert("Сессия истекла. Пожалуйста, войдите снова.")
          router.push("/login")
        }
      }, 60000) // Check every minute

      return () => clearInterval(interval)
    }

    checkAuth()
  }, [router])

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Проверка авторизации...</p>
        </div>
      </div>
    )
  }

  return <>{children}</>
}
