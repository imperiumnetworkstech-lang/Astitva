// Sends the "set your password" email through any SMTP account (Gmail works).
import nodemailer from "nodemailer";

const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, MAIL_FROM } = process.env;
export const mailReady = () => !!(SMTP_HOST && SMTP_USER && SMTP_PASSWORD);
let transport = null;

export async function sendPasswordLink({ email, name }, url, lasts) {
  const port = Number(SMTP_PORT) || 465;
  transport ||= nodemailer.createTransport({ host: SMTP_HOST, port, secure: port === 465, auth: { user: SMTP_USER, pass: SMTP_PASSWORD } });
  await transport.sendMail({
    from: MAIL_FROM || `ASTITVA <${SMTP_USER}>`, to: email, subject: "Set your ASTITVA password",
    text: `Hi${name ? ` ${name.split(" ")[0]}` : ""},\n\nOpen this link to set your password. It works once and lasts ${lasts}:\n\n${url}\n\nIf you didn't ask for this, you can ignore this email.\n\nThe ASTITVA Team`
  });
}
