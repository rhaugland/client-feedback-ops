import './globals.css';

export const metadata = {
  title: "Too Cents",
  description: "Too Cents feedback platform",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
