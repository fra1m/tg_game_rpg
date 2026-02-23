export function initTelegramWebApp(): void {
  const webApp = window.Telegram?.WebApp

  if (!webApp) {
    return
  }

  webApp.ready()
  webApp.expand()
}
