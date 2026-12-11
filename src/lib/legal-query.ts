import { z } from "zod";

export const LEGAL_QUERY_EMAIL = "infertilitylegalsolutions@gmail.com";
export const LEGAL_QUERY_ENDPOINT = `https://formsubmit.co/ajax/${LEGAL_QUERY_EMAIL}`;

export const legalQuerySchema = z.object({
  name: z.string().trim().min(2, "Please enter your full name").max(100),
  email: z.string().trim().email("Enter a valid email address").max(255),
  phone: z.string().trim().min(7, "Phone number is required").max(30).regex(/^[+\d\s().-]+$/, "Enter a valid phone number"),
  country: z.string().trim().min(2, "Country is required").max(80),
  subject: z.string().trim().min(3, "Subject is required").max(150),
  message: z.string().trim().min(20, "Message should be at least 20 characters").max(2000),
});

export type LegalQueryValues = z.infer<typeof legalQuerySchema>;

const responseSchema = z.object({
  success: z.union([z.boolean(), z.enum(["true", "false"])]),
  message: z.string().optional(),
});

export function requireAcceptedQuery(body: unknown): void {
  const parsed = responseSchema.safeParse(body);
  if (!parsed.success) {
    throw new Error("The email service did not accept your query. Please try again, or use email or WhatsApp below.");
  }
  if (/activat|confirm.{0,30}email|verify.{0,30}email/i.test(parsed.data.message ?? "")) {
    throw new Error("Email delivery is awaiting activation. Please contact us by email or WhatsApp below.");
  }
  if (parsed.data.success !== true && parsed.data.success !== "true") {
    throw new Error("The email service did not accept your query. Please try again, or use email or WhatsApp below.");
  }
}

export async function sendLegalQuery(values: LegalQueryValues, sourceUrl: string): Promise<void> {
  const validated = legalQuerySchema.parse(values);
  const source = z.string().url().parse(sourceUrl);
  const response = await fetch(LEGAL_QUERY_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      ...validated,
      _subject: `Website Legal Query: ${validated.subject}`,
      _replyto: validated.email,
      _template: "table",
      _captcha: "false",
      _url: source,
    }),
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw new Error("The email service is unavailable. Please try again, or use email or WhatsApp below.");
  requireAcceptedQuery(await response.json());
}