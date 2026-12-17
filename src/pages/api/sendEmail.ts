import type { NextApiRequest, NextApiResponse } from "next";
import nodemailer from "nodemailer";
import contactPageData from "../../app/data/contactPage.json";
import { contactMessage, isMailbox, validateContactForm } from "../../lib/contact";

export const config = { api: { bodyParser: { sizeLimit: "48kb" } }, maxDuration: 30 };

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader("Cache-Control", "no-store");
  const user = process.env.EMAIL_USER?.trim() ?? "";
  // Google displays app passwords in space-separated groups.
  const pass = process.env.EMAIL_PASS?.replace(/\s/g, "") ?? "";
  const configured = isMailbox(user) && Boolean(pass);

  if (req.method === "GET") return res.status(200).json({ configured });
  if (req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ error: "Method not allowed." });
  }
  if (req.headers["sec-fetch-site"] === "cross-site") {
    return res.status(403).json({ error: "Use the portfolio contact form." });
  }
  if (req.headers["content-type"]?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return res.status(415).json({ error: "Expected JSON." });
  }
  const { values, errors } = validateContactForm(req.body);
  if (Object.keys(errors).length) return res.status(400).json({ errors });
  if (!configured) return res.status(503).json({ error: "Email delivery is unavailable." });

  try {
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: { user, pass },
      connectionTimeout: 6000,
      greetingTimeout: 5000,
      socketTimeout: 8000,
    });
    const delivery = await transporter.sendMail({
      from: user,
      to: contactPageData.contactEmail,
      replyTo: values.email,
      ...contactMessage(values),
    });
    if (!delivery.accepted.length) throw new Error("Recipient rejected");
    return res.status(200).json({ success: true });
  } catch (error) {
    // SMTP responses can include addresses and authentication details.
    const code = error && typeof error === "object" && "code" in error ? error.code : null;
    const category = code === "EAUTH" ? "authentication" : code === "ETIMEDOUT" ? "timeout" : "delivery";
    console.error("Contact email failed", category);
    return res.status(502).json({ error: "Email delivery could not be confirmed." });
  }
}
