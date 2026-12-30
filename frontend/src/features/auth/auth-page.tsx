import { useMutation } from "@tanstack/react-query";
import { useId, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { api } from "@/lib/api";
import { getSafeNext, setToken, withNext } from "@/lib/session";

const TEXT = {
  login: {
    title: "Sign in",
    description: "Sign in to review your invoices.",
    submit: "Sign in",
    otherPrompt: "No account yet?",
    otherLabel: "Create one",
    otherPath: "/register",
  },
  register: {
    title: "Create an account",
    description: "Sign up to upload and review invoices.",
    submit: "Create account",
    otherPrompt: "Already have an account?",
    otherLabel: "Sign in",
    otherPath: "/login",
  },
} as const;

export function AuthPage({ mode }: { mode: keyof typeof TEXT }) {
  const text = TEXT[mode];
  const isRegister = mode === "register";
  const emailId = useId();
  const passwordId = useId();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const next = getSafeNext(params.get("next"));

  const { mutate, isPending, error } = useMutation({
    mutationFn: () => api[mode]({ email, password }),
    onSuccess: ({ access_token }) => {
      setToken(access_token);
      void navigate(next, { replace: true });
    },
  });

  return (
    <main className="flex min-h-svh items-center justify-center p-4">
      <title>{`${text.title} · Invoice Review`}</title>
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>
            <h1>{text.title}</h1>
          </CardTitle>
          <CardDescription>{text.description}</CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              mutate();
            }}
          >
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor={emailId}>Email</FieldLabel>
                <Input
                  id={emailId}
                  type="email"
                  autoComplete="email"
                  pattern="[^@\s]+@[^@\s]+\.[^@\s]+"
                  title="Enter a full email address, such as name@example.com"
                  required
                  maxLength={254}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor={passwordId}>Password</FieldLabel>
                <Input
                  id={passwordId}
                  type="password"
                  autoComplete={
                    isRegister ? "new-password" : "current-password"
                  }
                  required
                  minLength={isRegister ? 8 : undefined}
                  maxLength={128}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
                {isRegister && (
                  <FieldDescription>
                    Use at least 8 characters.
                  </FieldDescription>
                )}
              </Field>
              {error && <FieldError>{error.message}</FieldError>}
              <Button type="submit" disabled={isPending}>
                {isPending && <Spinner data-icon="inline-start" />}
                {text.submit}
              </Button>
              <p className="text-center text-sm text-muted-foreground">
                {text.otherPrompt}{" "}
                <Link
                  to={withNext(text.otherPath, next)}
                  className="text-foreground underline underline-offset-4"
                >
                  {text.otherLabel}
                </Link>
              </p>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
