'use client'

import * as React from 'react'
import { ArrowLeft, MailCheck, RotateCw, ShieldCheck } from 'lucide-react'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card/card'
import { Button } from '@/components/ui/button'
import { PinInput, PinInputGroup, PinInputSlot } from '@/components/ui/pin-input/pin-input'

export interface AuthMfaProps {
  title?: string
  description?: string
  email?: string
  verifyLabel?: string
  resendLabel?: string
  backLabel?: string
  errorMessage?: string
  onVerify: (code: string) => void | Promise<void>
  onResend?: () => void | Promise<void>
  onBack?: () => void
  onContinue?: () => void
}

export function AuthMfa({
  title = 'Verify your email',
  description = 'Enter the six-digit code we sent to your email.',
  email,
  verifyLabel = 'Verify email',
  resendLabel = 'Resend code',
  backLabel = 'Back',
  errorMessage,
  onVerify,
  onResend,
  onBack,
  onContinue,
}: AuthMfaProps) {
  const [code, setCode] = React.useState('')
  const [verifying, setVerifying] = React.useState(false)
  const [verified, setVerified] = React.useState(false)
  const [error, setError] = React.useState('')
  const [resendIn, setResendIn] = React.useState(0)

  React.useEffect(() => {
    if (!resendIn) return
    const timer = window.setTimeout(() => setResendIn((value) => Math.max(0, value - 1)), 1000)
    return () => window.clearTimeout(timer)
  }, [resendIn])

  async function verify(event: React.FormEvent) {
    event.preventDefault()
    if (code.length !== 6 || verifying) return
    setVerifying(true)
    setError('')
    try {
      await onVerify(code)
      setVerified(true)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'That code could not be verified. Try again.')
      setCode('')
    } finally {
      setVerifying(false)
    }
  }

  async function resend() {
    if (resendIn > 0 || verifying) return
    setError('')
    try {
      await onResend?.()
      setCode('')
      setResendIn(30)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not send a new code. Try again.')
    }
  }

  return (
    <div data-slot="auth-mfa" className="bg-background flex w-full items-center justify-center p-6">
      <Card className="w-full max-w-sm">
        {!verified ? (
          <>
            <CardHeader className="text-center">
              <div className="bg-primary/10 text-primary mx-auto mb-2 flex size-12 items-center justify-center rounded-full">
                <ShieldCheck className="size-6" />
              </div>
              <CardTitle className="text-2xl">{title}</CardTitle>
              <CardDescription>{description}</CardDescription>
              {email && <p className="text-foreground mt-1 break-all text-sm font-medium">{email}</p>}
            </CardHeader>
            <CardContent className="space-y-4">
              <form className="space-y-4" onSubmit={verify}>
                <div className="flex justify-center">
                  <PinInput value={code} onChange={setCode} disabled={verifying}>
                    <PinInputGroup>
                      {Array.from({ length: 6 }).map((_, index) => <PinInputSlot key={index} index={index} />)}
                    </PinInputGroup>
                  </PinInput>
                </div>
                {(error || errorMessage) && <p className="text-destructive text-center text-sm" role="alert">{error || errorMessage}</p>}
                <Button type="submit" className="w-full" disabled={code.length !== 6 || verifying}>
                  {verifying ? 'Verifying…' : verifyLabel}
                </Button>
              </form>
              <div className="text-center">
                {resendIn === 0 ? (
                  <button type="button" className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-xs underline-offset-4 hover:underline disabled:opacity-50" onClick={() => void resend()} disabled={verifying}>
                    <RotateCw className="size-3" />{resendLabel}
                  </button>
                ) : (
                  <p className="text-muted-foreground text-xs">Resend available in {resendIn}s</p>
                )}
              </div>
            </CardContent>
            {onBack && <CardFooter className="justify-center">
              <button type="button" onClick={onBack} className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-sm">
                <ArrowLeft className="size-3" />{backLabel}
              </button>
            </CardFooter>}
          </>
        ) : (
          <CardContent className="space-y-4 pt-6 text-center">
            <div className="bg-success/10 text-success mx-auto flex size-12 items-center justify-center rounded-full">
              <MailCheck className="size-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-semibold">Email verified</h3>
              <p className="text-muted-foreground text-sm">Your account is ready. Continue to Code Book.</p>
            </div>
            <Button className="w-full" onClick={onContinue}>Continue</Button>
          </CardContent>
        )}
      </Card>
    </div>
  )
}
