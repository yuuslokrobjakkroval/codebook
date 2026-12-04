"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { useProgress } from "./progress-provider";
import { AuthSignIn } from "./blocks/AuthSignIn";
import { AuthSignUp } from "./blocks/AuthSignUp";
import { AuthPasswordReset } from "./blocks/AuthPasswordReset";
import { AuthMfa } from "./blocks/AuthMfa";
import { AccountProfile } from "./account-profile";

type Course = {
  id: string;
  name: string;
  url: string;
  lessons: { id: string; title: string; url: string }[];
};

const copy = {
  en: {
    title: "My account",
    signIn: "Log in",
    signUp: "Create account",
    name: "Name",
    email: "Email",
    password: "Password",
    newPassword: "Use at least 12 characters.",
    prompt:
      "Log in to save your progress across devices. You can also study without an account.",
    loading: "Loading…",
    working: "Please wait…",
    authError:
      "Could not complete that request. Check your details and try again.",
    codeSent: "Check your email for a six-digit verification code.",
    verificationCode: "Verification code",
    verificationTitle: "Check your email",
    verify: "Verify email",
    resendCode: "Send a new code",
    back: "Back",
    verifyError: "That code could not be verified. Check it and try again.",
    unavailable:
      "Accounts are not available right now. You can still study as a guest.",
  },
  km: {
    back: "ត្រឡប់ក្រោយ",
    codeSent: "សូមពិនិត្យអ៊ីមែលរបស់អ្នក ដើម្បីរកលេខកូដផ្ទៀងផ្ទាត់ ៦ ខ្ទង់។",
    verificationCode: "លេខកូដផ្ទៀងផ្ទាត់",
    verify: "ផ្ទៀងផ្ទាត់អ៊ីមែល",
    resendCode: "ផ្ញើលេខកូដថ្មី",
    verificationTitle: "សូមពិនិត្យអ៊ីមែលរបស់អ្នក",
    verifyError:
      "មិនអាចផ្ទៀងផ្ទាត់លេខកូដនេះបានទេ។ សូមពិនិត្យ ហើយសាកល្បងម្ដងទៀត។",
    title: "គណនីរបស់ខ្ញុំ",
    signIn: "ចូលគណនី",
    signUp: "បង្កើតគណនី",
    name: "ឈ្មោះ",
    email: "អ៊ីមែល",
    password: "ពាក្យសម្ងាត់",
    newPassword: "ប្រើយ៉ាងតិច ១២ តួអក្សរ។",
    prompt:
      "ចូលគណនីដើម្បីរក្សាទុកវឌ្ឍនភាពនៅលើឧបករណ៍ផ្សេងៗ។ អ្នកក៏អាចរៀនដោយមិនចាំបាច់មានគណនីដែរ។",
    loading: "កំពុងផ្ទុក…",
    working: "សូមរង់ចាំ…",
    authError: "មិនអាចបំពេញសំណើបានទេ។ សូមពិនិត្យព័ត៌មាន ហើយសាកល្បងម្តងទៀត។",
    unavailable: "មិនអាចប្រើគណនីបាននៅពេលនេះទេ។ អ្នកនៅតែអាចរៀនជាភ្ញៀវ។",
  },
};


export function Account({
  lang,
  courses,
}: {
  lang: keyof typeof copy;
  courses: Course[];
}) {
  const text = copy[lang];
  const session = authClient.useSession();
  const progress = useProgress();
  const user = session.data?.user;
  const [register, setRegister] = useState(false);
  const [forgotPassword, setForgotPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [imported, setImported] = useState(false);
  const [verification, setVerification] = useState(false);
  const [pendingEmail, setPendingEmail] = useState("");
  const [signupError, setSignupError] = useState("");
  async function submitCredentials({ email, password }: { email: string; password: string }) {
    setBusy(true);
    setMessage("");
    try {
      const result = await authClient.signIn.email({ email, password });
      if (result.error?.status === 403) {
        setPendingEmail(email);
        setVerification(true);
        setMessage(text.codeSent);
      } else if (result.error) {
        setMessage(
          result.error.status === 503 ? text.unavailable : text.authError,
        );
      }
    } catch {
      setMessage(text.authError);
    } finally {
      setBusy(false);
    }
  }

  async function createAccount(details: {
    name: string;
    email: string;
    password: string;
  }) {
    setSignupError("");
    try {
      const result = await authClient.signUp.email({
        name: details.name,
        email: details.email,
        password: details.password,
      });
      if (result.error) {
        const error =
          result.error.status === 503 ? text.unavailable : text.authError;
        throw new Error(error);
      }
      setPendingEmail(details.email);
      setMessage(text.codeSent);
      setVerification(true);
    } catch (error) {
      const fallback = error instanceof Error ? error.message : text.authError;
      setSignupError(fallback);
      throw new Error(fallback);
    }
  }

  async function verifyEmailCode(otp: string) {
    try {
      const verified = await authClient.emailOtp.verifyEmail({
        email: pendingEmail,
        otp,
      });
      if (verified.error) {
        throw new Error(text.verifyError);
      }
      setMessage("");
    } catch {
      throw new Error(text.verifyError);
    }
  }

  async function resendVerificationCode() {
    try {
      const result = await authClient.emailOtp.sendVerificationOtp({
        email: pendingEmail,
        type: "email-verification",
      });
      if (result.error) throw new Error(text.authError);
    } catch {
      throw new Error(text.authError);
    }
  }

  async function requestPasswordReset(email: string) {
    const result = await authClient.emailOtp.requestPasswordReset({ email });
    if (result.error) throw new Error(text.authError);
  }

  async function resetPassword(details: { email: string; otp: string; password: string }) {
    const result = await authClient.emailOtp.resetPassword(details);
    if (result.error) throw new Error(text.verifyError);
  }

  async function signOut() {
    setBusy(true);
    setMessage("");
    setImported(false);
    try {
      const result = await authClient.signOut();
      if (result.error) setMessage(text.authError);
      else setRegister(false);
    } catch {
      setMessage(text.authError);
    } finally {
      setBusy(false);
    }
  }

  const completed = new Set(progress.lessonIds);
  const catalogIds = new Set(
    courses.flatMap(({ lessons }) => lessons.map(({ id }) => id)),
  );
  const hasGuestProgress = progress.guestIds.some((id) => catalogIds.has(id));

  return (
    <main
      className={`mx-auto w-full flex-1 px-5 py-10 sm:px-8 ${user ? "max-w-6xl" : "max-w-5xl"}`}
    >

      {session.isPending ? (
        <p className="mt-4" role="status">
          {text.loading}
        </p>
      ) : user ? (
        <AccountProfile
          lang={lang}
          user={user}
          courses={courses}
          completed={completed}
          progress={progress}
          busy={busy}
          onSignOut={() => void signOut()}
          importState={{
            available: hasGuestProgress,
            disabled: !progress.ready || progress.saving,
            imported,
            onImport: async () => setImported(await progress.importGuest()),
          }}
          message={
            (message || session.error) &&
            !(verification && message === text.codeSent) && (
              <p className="mt-4 text-sm text-fd-error" role="alert">
                {message || text.unavailable}
              </p>
            )
          }
        />
      ) : verification ? (
        <AuthMfa
          title={text.verificationTitle}
          description={text.codeSent}
          email={pendingEmail}
          verifyLabel={text.verify}
          resendLabel={text.resendCode}
          backLabel={text.back}
          onVerify={verifyEmailCode}
          onResend={resendVerificationCode}
          onBack={() => { setVerification(false); setMessage(''); }}
          onContinue={() => {
            setVerification(false);
            setRegister(false);
          }}
        />
      ) : forgotPassword ? (
        <AuthPasswordReset
          onRequest={requestPasswordReset}
          onReset={resetPassword}
          onSignIn={() => { setForgotPassword(false); setMessage(''); }}
        />
      ) : register ? (
        <AuthSignUp
          title={text.signUp}
          description={lang === 'en' ? 'Create an account to save and sync your lesson progress.' : 'បង្កើតគណនីដើម្បីរក្សាទុក និងធ្វើសមកាលកម្មវឌ្ឍនភាពមេរៀនរបស់អ្នក។'}
          oauthProviders={[]}
          requireTerms={false}
          error={signupError}
          onSubmit={createAccount}
          onSignIn={() => { setRegister(false); setSignupError(''); setMessage(''); }}
        />
      ) : (
        <AuthSignIn
          title={text.signIn}
          description={text.prompt}
          oauthProviders={[]}
          error={message || (session.error ? text.unavailable : '')}
          loading={busy}
          onSubmit={submitCredentials}
          onSignUp={() => { setRegister(true); setMessage(''); }}
          onForgotPassword={() => { setForgotPassword(true); setMessage(''); }}
        />
      )}
    </main>
  );
}
