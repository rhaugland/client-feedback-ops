import './globals.css';

export const metadata = {
  title: "Two Cents",
  description: "Two Cents feedback platform",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
