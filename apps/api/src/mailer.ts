// Mailer seam. v1 is email-only (architecture §2); Resend is the provider. In
// dev there's no API key, so we log the message to the server console — the OTP
// is visible in the API logs and onboarding works end-to-end without Resend.
//
// Swapping in real delivery is a config change (set RESEND_API_KEY), not a code
// change — the same seam later carries alert/digest emails (notifications phase).

export interface Mailer {
  sendOtp(to: string, code: string): Promise<void>;
  sendPasswordReset(to: string, code: string): Promise<void>;
}

const RESEND_ENDPOINT = 'https://api.resend.com/emails';

class ConsoleMailer implements Mailer {
  async sendOtp(to: string, code: string): Promise<void> {
    console.info(`[mailer:dev] OTP for ${to} → ${code}`);
  }
  async sendPasswordReset(to: string, code: string): Promise<void> {
    console.info(`[mailer:dev] password-reset code for ${to} → ${code}`);
  }
}

class ResendMailer implements Mailer {
  constructor(
    private readonly apiKey: string,
    private readonly from: string,
  ) {}

  private async send(to: string, subject: string, text: string): Promise<void> {
    const res = await fetch(RESEND_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from: this.from, to, subject, text }),
    });
    if (!res.ok) {
      throw new Error(`Resend ${res.status}: ${await res.text()}`);
    }
  }

  async sendOtp(to: string, code: string): Promise<void> {
    await this.send(to, 'Votre code Liaison', `Votre code de connexion : ${code}`);
  }
  async sendPasswordReset(to: string, code: string): Promise<void> {
    await this.send(to, 'Réinitialisation Liaison', `Votre code de réinitialisation : ${code}`);
  }
}

let instance: Mailer | undefined;

export function getMailer(): Mailer {
  if (!instance) {
    const key = process.env.RESEND_API_KEY;
    const from = process.env.RESEND_FROM ?? 'Liaison <no-reply@liaison.app>';
    instance = key ? new ResendMailer(key, from) : new ConsoleMailer();
  }
  return instance;
}
