import Link from "next/link";
import AuthProvider from "@/components/AuthProvider";
import AuthNav from "@/components/AuthNav";
import "./globals.css";
import DarkMode from "@/components/DarkMode";
export const metadata = {
  title: "Meal Planner",
  description: "Personal meal planner and recipe manager",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <header className="header">
            <Link href="/recipes">Recipes</Link>
            <Link href="/recipes/new">New recipe</Link>
            <AuthNav />
            <DarkMode />
          </header>
          <main className="main">{children}</main>
        </AuthProvider>
      </body>
    </html>
  );
}
