import contactPageData from "../app/data/contactPage.json";
import type { ContactPageData } from "../app/types/contactPage";

type ContactValues = Record<keyof ContactPageData, string>;
const { contactEmail, interestsDropDownData, projectTimeData } = contactPageData;
export const contactLimits = { name: 100, email: 254, message: 5000 };

// Only accept a single mailbox, never a display name, address list or extra headers.
export function isMailbox(address: string) {
  return address.length <= contactLimits.email &&
    /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(address);
}

export function validateContactForm(data: unknown) {
  function field(key: keyof ContactPageData) {
    const entry = data && typeof data === "object" ? (data as Record<string, unknown>)[key] : null;
    return entry && typeof entry === "object" && "value" in entry && typeof entry.value === "string"
      ? entry.value.trim() : "";
  }

  const values = {
    name: field("name"), email: field("email"), message: field("message"),
    interest: field("interest"), projectTime: field("projectTime"),
  };
  const errors: Partial<ContactValues> = {};
  if (!values.name) errors.name = "Name is required.";
  else if (values.name.length < 2 || values.name.length > contactLimits.name || /[\r\n]/.test(values.name)) {
    errors.name = "Enter a name between 2 and 100 characters on one line.";
  }
  if (!isMailbox(values.email)) errors.email = "Enter a valid email address.";
  if (!interestsDropDownData.data.some(item => item.value === values.interest)) errors.interest = "Choose an interest.";
  if (!projectTimeData.data.some(item => item.value === values.projectTime)) errors.projectTime = "Choose a timeline.";
  if (!values.message) errors.message = "Message is required.";
  else if (values.message.length > contactLimits.message) errors.message = "Use up to 5,000 characters.";
  return { values, errors };
}

export function contactMessage(values: ContactValues) {
  const { name, email, interest, projectTime, message } = values;
  return {
    subject: `Portfolio message from ${name}`,
    text: [`Name: ${name}`, `Email: ${email}`, `Interest: ${interest}`, `Timeline: ${projectTime}`, "", message].join("\r\n"),
  };
}

export function contactDraft(values: ContactValues) {
  const { subject, text } = contactMessage(values);
  return `mailto:${contactEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
}

export async function submitContact(data: ContactPageData) {
  const response = await fetch("/api/sendEmail", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(25000),
  });
  if (!response.ok || (await response.json())?.success !== true) {
    throw new Error("Delivery unconfirmed.");
  }
}
