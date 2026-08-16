export const metadata = {
  title: 'The Fitbar Subscribers API',
  description: 'API for The Fitbar Subscribers',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
