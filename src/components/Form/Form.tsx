import { useState, useEffect, useRef } from "react";
import "./Form.scss";

import { MdEmail, MdMessage, MdSend } from "react-icons/md";
import { FaUserAlt } from "react-icons/fa";
import { IoCheckmarkDoneSharp } from "react-icons/io5";

import { Submit } from "../index";

import emailjs from "@emailjs/browser";

import { useFormik } from "formik";
import * as Yup from "yup";

// EmailJS IDs are public by design (they're sent from the browser anyway).
const EMAILJS_SERVICE_ID = "service_zsqgw2g";
const EMAILJS_TEMPLATE_ID = "template_g0xt34x";
const EMAILJS_PUBLIC_KEY = "Cb7TlWZhgmJLSmBly";

type SendStatus = "idle" | "sent" | "failed";

const validationSchema = Yup.object({
  name: Yup.string().required("Required*"),
  email: Yup.string().email("Please Enter A Valid Email").required("Required*"),
  message: Yup.string().min(10).required("Required*"),
});

const Form = () => {
  const [status, setStatus] = useState<SendStatus>("idle");
  const form = useRef<HTMLFormElement>(null);

  const {
    values,
    handleChange,
    handleBlur,
    errors,
    touched,
    handleSubmit,
    isSubmitting,
  } = useFormik({
    initialValues: { name: "", email: "", message: "" },
    validationSchema,
    onSubmit: async (_values, actions) => {
      if (!form.current) return;
      try {
        await emailjs.sendForm(
          EMAILJS_SERVICE_ID,
          EMAILJS_TEMPLATE_ID,
          form.current,
          {
            publicKey: EMAILJS_PUBLIC_KEY,
          },
        );
        actions.resetForm();
        setStatus("sent");
      } catch (error) {
        console.error("Failed to send message", error);
        setStatus("failed");
      }
    },
  });

  // Show the result message for four seconds.
  useEffect(() => {
    if (status === "idle") return;
    const timer = setTimeout(() => setStatus("idle"), 4000);
    return () => clearTimeout(timer);
  }, [status]);

  const hasError = (field: keyof typeof values) =>
    Boolean(errors[field] && touched[field]);

  return (
    <form className="form" ref={form} onSubmit={handleSubmit} noValidate>
      <div className="form-group mb-3">
        <FaUserAlt className={`form-icon ${hasError("name") ? "error" : ""}`} />
        <input
          type="text"
          className="form-control"
          name="name"
          placeholder="Your Full Name"
          aria-label="Your full name"
          value={values.name}
          onChange={handleChange}
          onBlur={handleBlur}
        />
        {hasError("name") && <div className="error">{errors.name}</div>}
      </div>
      <div className="form-group mb-3">
        <MdEmail className={`form-icon ${hasError("email") ? "error" : ""}`} />
        <input
          type="email"
          className="form-control"
          name="email"
          placeholder="Your Email"
          aria-label="Your email"
          value={values.email}
          onChange={handleChange}
          onBlur={handleBlur}
        />
        {hasError("email") && <div className="error">{errors.email}</div>}
      </div>
      <div className="form-group mb-3">
        <MdMessage
          className={`form-icon ${hasError("message") ? "error" : ""}`}
        />
        <textarea
          name="message"
          className="form-control"
          rows={7}
          placeholder="Your Message"
          aria-label="Your message"
          value={values.message}
          onChange={handleChange}
          onBlur={handleBlur}
        ></textarea>
        {hasError("message") && <div className="error">{errors.message}</div>}
      </div>
      <div className="submit-group">
        <Submit disabled={isSubmitting}>
          {!isSubmitting ? (
            <span>
              send <MdSend />
            </span>
          ) : (
            <div className="spinner-border" role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
          )}
        </Submit>
        {status === "sent" && (
          <span className="submitted" role="status">
            sent{" "}
            <span className="submit-icon">
              <IoCheckmarkDoneSharp />
            </span>
          </span>
        )}
        {status === "failed" && (
          <span className="submitted send-failed" role="alert">
            couldn't send, please try again
          </span>
        )}
      </div>
    </form>
  );
};

export default Form;
