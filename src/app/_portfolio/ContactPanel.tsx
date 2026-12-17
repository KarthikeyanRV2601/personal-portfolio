"use client";

import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { contactDraft, contactLimits, submitContact, validateContactForm } from "../../lib/contact";
import contact from "../data/contactPage.json";
import { ContactFormFieldType as Field, type ContactPageData } from "../types/contactPage";
import styles from "./ContactPanel.module.css";

const interests = contact.interestsDropDownData.data;
const timelines = contact.projectTimeData.data;
const timelineLabels: Record<string, string> = {
  SHORT: "Under a week",
  MID: "Under a month",
  LARGE: "4–6 months",
  OTHER: "Other",
};

const initialData: ContactPageData = {
  name: { id: Field.NAME, value: "" },
  email: { id: Field.EMAIL, value: "" },
  interest: { id: Field.INTEREST, value: interests[0].value },
  projectTime: { id: Field.TIME, value: timelines[0].value },
  message: { id: Field.MESSAGE, value: "" },
};

export default function ContactPanel() {
  const checked = useRef(false);
  const [draftOnly, setDraftOnly] = useState(false);
  const [data, setData] = useState(initialData);
  const [status, setStatus] = useState<"idle" | "invalid" | "sending" | "failed" | "sent">("idle");
  const { values, errors } = validateContactForm(data);
  const sending = status === "sending";

  async function checkDelivery() {
    if (checked.current) return;
    checked.current = true;
    try {
      const response = await fetch("/api/sendEmail", { cache: "no-store", signal: AbortSignal.timeout(5000) });
      if (response.ok && (await response.json())?.configured === false) setDraftOnly(true);
    } catch {
      // A failed settings check shouldn't prevent a visitor from attempting delivery.
    }
  }

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    const invalid = Object.keys(errors)[0];
    if (invalid) {
      setStatus("invalid");
      const control = event.currentTarget.elements.namedItem(invalid);
      if (control instanceof HTMLElement) control.focus();
      return;
    }
    if (draftOnly) {
      window.location.href = contactDraft(values);
      return;
    }

    setStatus("sending");
    try {
      await submitContact(data);
      setData(initialData);
      setStatus("sent");
    } catch {
      setStatus("failed");
    }
  }

  function control(key: keyof ContactPageData) {
    const invalid = status === "invalid" && Boolean(errors[key]);
    return {
      name: key,
      required: true,
      disabled: sending,
      "aria-invalid": invalid,
      "aria-describedby": invalid ? `contact-error-${key}` : undefined,
      value: data[key].value,
      onChange(event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) {
        setData({ ...data, [key]: { ...data[key], value: event.target.value } });
        if (status !== "invalid") setStatus("idle");
      },
    };
  }

  function error(key: keyof ContactPageData) {
    if (status === "invalid" && errors[key]) return <small id={`contact-error-${key}`}>{errors[key]}</small>;
  }

  return (
    <form className={styles.form} aria-label="Send a message" method="post" action="/api/sendEmail" onFocus={checkDelivery} onSubmit={send} noValidate>
      <div className={styles.fields}>
        <label>
          <span>Name</span>
          <input {...control("name")} autoComplete="name" maxLength={contactLimits.name} placeholder="Your name" />
          {error("name")}
        </label>
        <label>
          <span>Email</span>
          <input {...control("email")} type="email" autoComplete="email" maxLength={contactLimits.email} placeholder="you@example.com" />
          {error("email")}
        </label>
        <label>
          <span>Interest</span>
          <select {...control("interest")}>
            {interests.map(item => <option key={item.id} value={item.value}>{item.value}</option>)}
          </select>
          {error("interest")}
        </label>
        <label>
          <span>Project timeline</span>
          <select {...control("projectTime")}>
            {timelines.map(item => <option key={item.id} value={item.value}>{timelineLabels[item.id] ?? item.value}</option>)}
          </select>
          {error("projectTime")}
        </label>
        <label className={styles.message}>
          <span>Message</span>
          <textarea {...control("message")} rows={4} maxLength={contactLimits.message} placeholder="What are you working on?" />
          {error("message")}
        </label>
      </div>
      <div className={styles.actions}>
        <button type="submit" disabled={sending}>
          {sending ? "Sending…" : "Send"}
        </button>
        <div role="status">
          {status === "sent" && "Message sent. Thanks for reaching out!"}
          {status === "failed" && <>Delivery unconfirmed. Try again or <a href={contactDraft(values)}>open your draft in your email app</a>.</>}
          {draftOnly && (status === "idle" || status === "invalid") && "Send the draft from your email app."}
        </div>
      </div>
    </form>
  );
}
