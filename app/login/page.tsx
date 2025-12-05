"use client"

import type React from "react"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Shield, Key } from "lucide-react"

export default function LoginPage() {
  const router = useRouter()
  const [step, setStep] = useState<"username" | "token">("username")
  const [username, setUsername] = useState("")
  const [token, setToken] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  const handleUsernameSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")

    if (username !== "skufig" && username !== "volk") {
      setError("Неверный логин")
      return
    }

    setLoading(true)

    try {
      // Generate a 6-digit token
      const generatedToken = Math.floor(100000 + Math.random() * 900000).toString()

      const chatId = username === "skufig" ? "940316027" : "7561291837"

      // Get chat ID based on username
      // const chatId = username === "skufig" ? "940316027" : "141241231"

      // Send token via Telegram
      const telegramBotToken = "7965704346:AAFtxfwlm8G_r2LkYgxprTOa6xTdYWghWAs"
      const message = `🔐 Ваш код доступа для входа в систему: ${generatedToken}\n\nКод действителен 30 минут.`

      const response = await fetch(`https://api.telegram.org/bot${telegramBotToken}/sendMessage`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          chat_id: chatId,
          text: message,
        }),
      })

      if (!response.ok) {
        throw new Error("Не удалось отправить код")
      }

      // Store token temporarily in localStorage with timestamp
      const tokenData = {
        token: generatedToken,
        username: username,
        timestamp: Date.now(),
      }
      localStorage.setItem("pending_token", JSON.stringify(tokenData))

      setStep("token")
    } catch (err) {
      setError("Ошибка при отправке кода. Попробуйте снова.")
    } finally {
      setLoading(false)
    }
  }

  const handleTokenSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError("")

    // Get stored token data
    const storedData = localStorage.getItem("pending_token")
    if (!storedData) {
      setError("Сессия истекла. Начните сначала.")
      setStep("username")
      return
    }

    const tokenData = JSON.parse(storedData)

    // Check if token matches
    if (token !== tokenData.token) {
      setError("Неверный код. Проверьте код в Telegram.")
      return
    }

    // Check if token is still valid (within 5 minutes for generation)
    const elapsed = Date.now() - tokenData.timestamp
    if (elapsed > 5 * 60 * 1000) {
      setError("Код истек. Запросите новый код.")
      localStorage.removeItem("pending_token")
      setStep("username")
      return
    }

    // Create session with 30-minute expiry
    const sessionData = {
      username: tokenData.username,
      defaultUnit: tokenData.username === "skufig" ? 2 : 1,
      expiresAt: Date.now() + 30 * 60 * 1000, // 30 minutes
    }
    localStorage.setItem("auth_session", JSON.stringify(sessionData))
    localStorage.removeItem("pending_token")

    // Redirect to main page
    router.push("/")
  }

  const handleBack = () => {
    setStep("username")
    setUsername("")
    setToken("")
    setError("")
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-[95vw] sm:max-w-md">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <div className="bg-primary/10 p-3 rounded-full">
              <Shield className="h-6 w-6 sm:h-8 sm:w-8 text-primary" />
            </div>
          </div>
          <CardTitle className="text-xl sm:text-2xl">
            {step === "username" ? "Вход в систему" : "Введите код"}
          </CardTitle>
          <CardDescription className="text-sm sm:text-base">
            {step === "username" ? "База данных отряда №1 и №2" : "Код отправлен в ваш Telegram чат"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {step === "username" ? (
            <form onSubmit={handleUsernameSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="username" className="text-sm sm:text-base">
                  Логин
                </Label>
                <Input
                  id="username"
                  placeholder="Введите логин"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  autoFocus
                  className="h-10 sm:h-auto"
                />
              </div>
              {error && (
                <div className="bg-destructive/10 text-destructive text-xs sm:text-sm p-3 rounded-md">{error}</div>
              )}
              <Button type="submit" className="w-full h-10 sm:h-auto" disabled={loading}>
                {loading ? "Отправка кода..." : "Получить код"}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleTokenSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="token" className="flex items-center gap-2 text-sm sm:text-base">
                  <Key className="h-4 w-4" />
                  Код из Telegram
                </Label>
                <Input
                  id="token"
                  placeholder="Введите 6-значный код"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  required
                  autoFocus
                  maxLength={6}
                  className="h-10 sm:h-auto"
                />
                <p className="text-xs text-muted-foreground">Код действителен 30 минут</p>
              </div>
              {error && (
                <div className="bg-destructive/10 text-destructive text-xs sm:text-sm p-3 rounded-md">{error}</div>
              )}
              <div className="space-y-2">
                <Button type="submit" className="w-full h-10 sm:h-auto">
                  Войти
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full bg-transparent h-10 sm:h-auto"
                  onClick={handleBack}
                >
                  Назад
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
