import { Resend } from 'resend';

/** @type {Resend | undefined} */
let resend;

export function emailDeliveryConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

/** @param {{ email: string; otp: string; type: string }} data */
export async function sendVerificationCode({ email, otp, type }) {
  if (!emailDeliveryConfigured()) throw new Error('Resend email delivery is not configured.');
  const client = resend ??= new Resend(process.env.RESEND_API_KEY);
  const purpose = type === 'sign-in' ? 'sign in' : type === 'forget-password' ? 'reset your password' : 'verify your email';
  const { error } = await client.emails.send({
    from: process.env.EMAIL_FROM,
    to: [email],
    subject: `Your Code Book verification code`,
    text: `Your code to ${purpose} is ${otp}. It expires in 5 minutes. If you did not request this code, you can ignore this email.`,
  });
  if (error) {
    const domainError = /domain .* is not verified/i.test(error.message);
    const guidance = domainError
      ? 'Verify the sender domain at https://resend.com/domains, then set EMAIL_FROM to an address on that domain.'
      : error.message;
    throw new Error(`Resend could not send the verification code: ${guidance}`);
  }
}
