import AuthForm from "@/components/AuthForm";
import { safeNextPath } from "@/lib/next-path";

export const metadata = { title: "Log in - Meal Planner" };

export default async function LoginPage({ searchParams }) {
  const { next } = await searchParams;
  return (
    <>
      <h1>Log in</h1>
      <AuthForm mode="login" next={safeNextPath(next)} />
    </>
  );
}
