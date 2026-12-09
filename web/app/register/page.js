import AuthForm from "@/components/AuthForm";
import { safeNextPath } from "@/lib/next-path";

export const metadata = { title: "Register - Meal Planner" };

export default async function RegisterPage({ searchParams }) {
  const { next } = await searchParams;
  return (
    <>
      <h1>Register</h1>
      <AuthForm mode="register" next={safeNextPath(next)} />
    </>
  );
}
