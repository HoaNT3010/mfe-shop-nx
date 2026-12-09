// The main zone has no pages of its own in this demo: it only routes.
export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
