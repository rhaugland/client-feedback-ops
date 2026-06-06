import './globals.css';

export const metadata = {
  title: "Isotropic Feedback Tool",
  description: "Isotropic feedback platform",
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
