import { useState } from "react";
import { MessageSquare } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { legalQuerySchema, sendLegalQuery, LEGAL_QUERY_EMAIL, type LegalQueryValues as FormState } from "@/lib/legal-query";
import { useNavigate } from "react-router-dom";

const initial: FormState = {
  name: "",
  email: "",
  phone: "",
  country: "",
  subject: "",
  message: "",
};

const LegalQueryForm = () => {
  const [values, setValues] = useState<FormState>(initial);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const update = (k: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setValues((v) => ({ ...v, [k]: e.target.value }));

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (pending) return;
    setError("");
    const parsed = legalQuerySchema.safeParse(values);
    if (!parsed.success) {
      toast({
        title: "Please review the form",
        description: parsed.error.issues[0].message,
        variant: "destructive",
      });
      return;
    }
    setPending(true);
    try {
      await sendLegalQuery(parsed.data, window.location.href);
      // Analytics must never turn an accepted submission into an apparent failure.
      void import("@/lib/analytics/events").then(({ trackContactSubmit }) => {
        trackContactSubmit("legal-query-form");
      }).catch(() => {});
      navigate("/query-success", { state: { accepted: true } });
    } catch (err) {
      const description = err instanceof Error && err.name === "TimeoutError"
        ? "The email service did not respond in time. Delivery is unconfirmed; your entries remain below. Please contact us directly."
        : err instanceof Error ? err.message : "Delivery could not be confirmed. Please contact us directly.";
      setError(description);
      toast({
        title: "Could not send your query",
        description,
        variant: "destructive",
      });
      setPending(false);
    } finally { setPending(false); }
  };

  return (
    <section className="py-20 bg-secondary/30 border-t border-border">
      <div className="container mx-auto px-6 max-w-3xl">
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-gradient-gold shadow-gold mb-4">
            <MessageSquare className="w-5 h-5 text-primary" />
          </div>
          <h2 className="font-playfair text-3xl md:text-4xl font-bold text-primary mb-2">
            Have a Legal Question? Ask Our Legal Team
          </h2>
          <div className="h-1 w-20 bg-gradient-gold mx-auto mb-4" />
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Have a question about surrogacy, IVF, ART Act, or legal compliance? Send us your query and our team will get back to you as soon as possible.
          </p>
        </div>

        <form
          onSubmit={onSubmit}
          className="bg-card border border-border rounded-lg shadow-sm p-6 md:p-8 space-y-5"
        >
          <div className="grid md:grid-cols-2 gap-5">
            <Field label="Full Name" required htmlFor="lq-name">
              <input
                id="lq-name"
                name="name"
                required
                maxLength={100}
                value={values.name}
                onChange={update("name")}
                className={inputCls}
              />
            </Field>
            <Field label="Email Address" required htmlFor="lq-email">
              <input
                id="lq-email"
                name="email"
                type="email"
                required
                maxLength={255}
                value={values.email}
                onChange={update("email")}
                className={inputCls}
              />
            </Field>
            <Field label="Phone Number" required htmlFor="lq-phone">
              <input
                id="lq-phone"
                name="phone"
                type="tel"
                required
                minLength={7}
                maxLength={30}
                value={values.phone}
                onChange={update("phone")}
                className={inputCls}
              />
            </Field>
            <Field label="Country" required htmlFor="lq-country">
              <input
                id="lq-country"
                name="country"
                required
                maxLength={80}
                value={values.country}
                onChange={update("country")}
                className={inputCls}
              />
            </Field>
          </div>

          <Field label="Subject" required htmlFor="lq-subject">
            <input
              id="lq-subject"
              name="subject"
              required
              maxLength={150}
              value={values.subject}
              onChange={update("subject")}
              className={inputCls}
            />
          </Field>

          <Field label="Message" required htmlFor="lq-message">
            <textarea
              id="lq-message"
              name="message"
              required
              rows={6}
              minLength={20}
              maxLength={2000}
              value={values.message}
              onChange={update("message")}
              className="w-full px-4 py-3 rounded-md border border-border bg-background text-foreground outline-none focus:border-gold transition-colors resize-y"
            />
          </Field>

          <div className="pt-2">
            {error && <p role="alert" className="text-destructive mb-4">{error}</p>}
            <Button
              type="submit"
              disabled={pending}
              className="w-full sm:w-auto h-12 px-8 rounded-md bg-gradient-gold text-primary font-semibold shadow-gold hover:opacity-90 hover:scale-[1.02] transition-all disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {pending ? "Sending…" : "Send Query"}
            </Button>
            <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm">
              <a className="text-primary underline break-all" href={`mailto:${LEGAL_QUERY_EMAIL}`}>Email us directly</a>
              <a className="text-primary underline" href="https://wa.me/918392931025?text=Hello%2C%20I%20would%20like%20a%20legal%20consultation." target="_blank" rel="noopener noreferrer">WhatsApp</a>
              <a className="text-primary underline" href="tel:+918392931025">Call +91 8392931025</a>
            </div>
          </div>
        </form>
      </div>
    </section>
  );
};

const inputCls =
  "w-full h-11 px-4 rounded-md border border-border bg-background text-foreground outline-none focus:border-gold transition-colors";

const Field = ({
  label,
  required,
  htmlFor,
  children,
}: {
  label: string;
  required?: boolean;
  htmlFor: string;
  children: React.ReactNode;
}) => (
  <div>
    <label htmlFor={htmlFor} className="block text-sm font-medium text-primary mb-1.5">
      {label} {required && <span className="text-gold">*</span>}
    </label>
    {children}
  </div>
);

export default LegalQueryForm;