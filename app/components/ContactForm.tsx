import { useState } from "react";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import emailjs from "@emailjs/browser";
import { FiAlertCircle, FiCheckCircle, FiSend } from "react-icons/fi";
import { site } from "../data/site";

// EmailJS IDs are public by design (they're sent from the browser anyway).
// The template expects the fields `name`, `email` and `message`.
const EMAILJS_SERVICE_ID = "service_zsqgw2g";
const EMAILJS_TEMPLATE_ID = "template_g0xt34x";
const EMAILJS_PUBLIC_KEY = "Cb7TlWZhgmJLSmBly";

const schema = yup.object({
  name: yup.string().trim().required("Please enter your name"),
  email: yup
    .string()
    .trim()
    .email("Please enter a valid email")
    .required("Please enter your email"),
  message: yup
    .string()
    .trim()
    .min(10, "Message should be at least 10 characters")
    .required("Please write a message"),
});

type FormValues = yup.InferType<typeof schema>;
type SendStatus = "idle" | "sent" | "failed";

const fieldClass =
  "w-full rounded-xl border bg-bg px-4 py-3 text-fg placeholder:text-muted/70 outline-none transition focus:border-accent focus:ring-4 focus:ring-accent/15";

export function ContactForm() {
  const [status, setStatus] = useState<SendStatus>("idle");
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: yupResolver(schema) });

  // The result message stays until the next attempt, so it can't be missed.
  const onSubmit = async (values: FormValues) => {
    setStatus("idle");
    try {
      await emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, values, {
        publicKey: EMAILJS_PUBLIC_KEY,
      });
      reset();
      setStatus("sent");
    } catch (error) {
      console.error("Failed to send message", error);
      setStatus("failed");
    }
  };

  const border = (hasError: boolean) =>
    hasError ? "border-red-500/70" : "border-line";

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-5">
      <p className="text-sm text-muted">
        Fields marked <RequiredMark /> are required.
      </p>
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="grid gap-2 text-sm font-medium">
          <span>
            Name <RequiredMark />
          </span>
          <input
            {...register("name")}
            autoComplete="name"
            placeholder="Your full name"
            aria-required="true"
            aria-invalid={!!errors.name}
            className={`${fieldClass} ${border(!!errors.name)}`}
          />
          {errors.name && (
            <span className="text-xs text-red-500">{errors.name.message}</span>
          )}
        </label>
        <label className="grid gap-2 text-sm font-medium">
          <span>
            Email <RequiredMark />
          </span>
          <input
            {...register("email")}
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            aria-required="true"
            aria-invalid={!!errors.email}
            className={`${fieldClass} ${border(!!errors.email)}`}
          />
          {errors.email && (
            <span className="text-xs text-red-500">{errors.email.message}</span>
          )}
        </label>
      </div>
      <label className="grid gap-2 text-sm font-medium">
        <span>
          Message <RequiredMark />
        </span>
        <textarea
          {...register("message")}
          rows={6}
          placeholder="Tell me about the role or project…"
          aria-required="true"
          aria-invalid={!!errors.message}
          className={`${fieldClass} resize-y ${border(!!errors.message)}`}
        />
        {errors.message && (
          <span className="text-xs text-red-500">{errors.message.message}</span>
        )}
      </label>

      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 text-sm font-semibold text-white shadow-[0_8px_30px_-8px_var(--accent)] transition hover:-translate-y-0.5 hover:brightness-110 disabled:translate-y-0 disabled:opacity-60"
        >
          {isSubmitting ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              Sending…
            </>
          ) : (
            <>
              Send message <FiSend aria-hidden />
            </>
          )}
        </button>
      </div>

      <div aria-live="polite" role="status">
        {status === "sent" && (
          <p className="flex items-start gap-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm font-medium text-fg">
            <FiCheckCircle className="mt-0.5 shrink-0 text-lg text-emerald-500" aria-hidden />
            <span>Thanks, your message was sent. I’ll get back to you soon.</span>
          </p>
        )}
        {status === "failed" && (
          <p className="flex items-start gap-3 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm font-medium text-fg">
            <FiAlertCircle className="mt-0.5 shrink-0 text-lg text-red-500" aria-hidden />
            <span>
              Your message couldn’t be sent. Please try again, or email me at{" "}
              <a href={`mailto:${site.email}`} className="break-all text-accent underline">
                {site.email}
              </a>
              .
            </span>
          </p>
        )}
      </div>
    </form>
  );
}

function RequiredMark() {
  return (
    <span className="text-red-500" aria-hidden="true">
      *
    </span>
  );
}
