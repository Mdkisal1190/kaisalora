import AuthForm from "@/app/auth-form";

export const metadata = { title: "Create account | KAISALORA" };

export default function SignupPage() {
  return <AuthForm mode="signup" />;
}
