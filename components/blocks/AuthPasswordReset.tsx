"use client";

import * as React from "react";
import { ArrowLeft, MailCheck } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  PinInput,
  PinInputGroup,
  PinInputSlot,
} from "@/components/ui/pin-input/pin-input";

type Stage = "request" | "sent" | "done";

export interface AuthPasswordResetProps {
  signInHref?: string;
  onRequest: (email: string) => void | Promise<void>;
  onReset: (payload: {
    email: string;
    otp: string;
    password: string;
  }) => void | Promise<void>;
  onSignIn?: () => void;
}

export function AuthPasswordReset({
  signInHref = "/login",
  onRequest,
  onReset,
  onSignIn,
}: AuthPasswordResetProps) {
  const [stage, setStage] = React.useState<Stage>("request");
  const [email, setEmail] = React.useState("");
  const [otp, setOtp] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [resendIn, setResendIn] = React.useState(0);
  const [error, setError] = React.useState("");
  const passwordsMatch = !confirm || password === confirm;

  React.useEffect(() => {
    if (!resendIn) return;
    const timer = window.setTimeout(
      () => setResendIn((value) => Math.max(0, value - 1)),
      1000,
    );
    return () => window.clearTimeout(timer);
  }, [resendIn]);

  async function submitRequest(event: React.FormEvent) {
    event.preventDefault();
    if (!email || busy) return;
    setBusy(true);
    setError("");
    try {
      await onRequest(email.trim());
      setResendIn(30);
      setStage("sent");
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not send a reset code. Try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function resendCode() {
    if (busy || resendIn > 0) return;
    setBusy(true);
    setError("");
    try {
      await onRequest(email);
      setOtp("");
      setResendIn(30);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not send a new code. Try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function submitReset(event: React.FormEvent) {
    event.preventDefault();
    if (otp.length !== 6 || password.length < 12 || !confirm || !passwordsMatch || busy)
      return;
    setBusy(true);
    setError("");
    try {
      await onReset({ email, otp, password });
      setStage("done");
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not reset your password. Check the code and try again.",
      );
      setOtp("");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      data-slot="auth-password-reset"
      className="bg-background flex w-full items-center justify-center p-6"
    >
      <Card className="w-full max-w-sm">
        {stage === "request" && (
          <>
            <CardHeader className="text-center">
              <CardTitle className="text-2xl">Forgot password?</CardTitle>
              <CardDescription>
                Enter your email and we&apos;ll send you a six-digit reset code.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form className="space-y-4" onSubmit={submitRequest}>
                <div className="grid gap-2">
                  <Label htmlFor="reset-email">Email</Label>
                  <Input
                    id="reset-email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    type="email"
                    autoComplete="email"
                    required
                    disabled={busy}
                  />
                </div>
                {error && (
                  <p className="text-destructive text-sm" role="alert">
                    {error}
                  </p>
                )}
                <Button type="submit" className="w-full" disabled={busy}>
                  {busy ? "Sending code…" : "Send reset code"}
                </Button>
              </form>
            </CardContent>
            <CardFooter className="justify-center">
              {onSignIn ? (
                <button
                  type="button"
                  onClick={onSignIn}
                  className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-sm"
                >
                  Back to sign in
                </button>
              ) : (
                <a
                  href={signInHref}
                  className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-sm"
                >
                  Back to sign in
                </a>
              )}
            </CardFooter>
          </>
        )}

        {stage === "sent" && (
          <>
            <CardHeader className="text-center">
              <CardTitle className="text-2xl">Check your inbox</CardTitle>
              <CardDescription>
                Enter the code sent to{" "}
                <span className="text-foreground font-medium">{email}</span> and
                choose a new password.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form className="space-y-4" onSubmit={submitReset}>
                <div className="grid gap-2">
                  <Label>Reset code</Label>
                  <div className="flex justify-center">
                    <PinInput value={otp} onChange={setOtp} disabled={busy}>
                      <PinInputGroup>
                        {Array.from({ length: 6 }).map((_, index) => (
                          <PinInputSlot key={index} index={index} />
                        ))}
                      </PinInputGroup>
                    </PinInput>
                  </div>
                </div>
                <div className="text-center">
                  <button
                    type="button"
                    className="text-muted-foreground hover:text-foreground text-xs underline-offset-4 hover:underline disabled:opacity-50"
                    onClick={() => void resendCode()}
                    disabled={busy || resendIn > 0}
                  >
                    {resendIn > 0 ? `Resend code in ${resendIn}s` : "Resend code"}
                  </button>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="reset-password">New password</Label>
                  <Input
                    id="reset-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    type="password"
                    autoComplete="new-password"
                    minLength={12}
                    maxLength={128}
                    required
                    disabled={busy}
                  />
                  <p className="text-muted-foreground text-xs">
                    Use at least 12 characters.
                  </p>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="reset-confirm">Confirm new password</Label>
                  <Input
                    id="reset-confirm"
                    value={confirm}
                    onChange={(event) => setConfirm(event.target.value)}
                    type="password"
                    autoComplete="new-password"
                    minLength={12}
                    maxLength={128}
                    aria-invalid={!passwordsMatch}
                    required
                    disabled={busy}
                  />
                  {!passwordsMatch && (
                    <p className="text-destructive text-xs">
                      Passwords don&apos;t match.
                    </p>
                  )}
                </div>
                {error && (
                  <p className="text-destructive text-sm" role="alert">
                    {error}
                  </p>
                )}
                <Button
                  type="submit"
                  className="w-full"
                  disabled={
                    busy ||
                    otp.length !== 6 ||
                    password.length < 12 ||
                    !confirm ||
                    !passwordsMatch
                  }
                >
                  {busy ? "Saving password…" : "Reset password"}
                </Button>
              </form>
              <button
                type="button"
                className="text-muted-foreground hover:text-foreground mt-4 w-full text-center text-xs underline-offset-4 hover:underline"
                onClick={() => {
                  setStage("request");
                  setOtp("");
                  setError("");
                }}
                disabled={busy}
              >
                Use a different email
              </button>
            </CardContent>
          </>
        )}

        {stage === "done" && (
          <CardContent className="space-y-4 pt-6 text-center">
            <div className="bg-primary/10 text-primary mx-auto flex size-12 items-center justify-center rounded-full">
              <MailCheck className="size-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-semibold">Password updated</h3>
              <p className="text-muted-foreground text-sm">
                You can now sign in with your new password.
              </p>
            </div>
            {onSignIn ? (
              <Button className="w-full" onClick={onSignIn}>
                Continue to sign in
              </Button>
            ) : (
              <a href={signInHref}>
                <Button className="w-full">Continue to sign in</Button>
              </a>
            )}
          </CardContent>
        )}
      </Card>
    </div>
  );
}
