export const sendPasswordResetEmail = async (to: string, link: string) => {
  if (process.env.NODE_ENV === "production") {
    // Never log reset links in production. Plug in Nodemailer/Resend/SES here.
    console.warn(
      `[mailer] No mail provider configured; reset email to ${to} not sent`,
    );
    return;
  }
  console.log(`\n[DEV] Password reset link for ${to}:\n${link}\n`);
};
