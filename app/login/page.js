import AuthForm from "@/app/auth-form";

export const metadata = { title: "Sign in | KAISALORA" };

export default function LoginPage() {
  return <AuthForm mode="login" />;
}
