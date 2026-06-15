import { Resend } from "resend";

export interface LeadNotificationData {
  adminEmail: string;
  leadName: string;
  leadEmail: string;
  leadPhone?: string;
  materialName?: string;
  renderedImageUrl?: string;
}

export async function sendLeadNotification(data: LeadNotificationData) {
  if (!process.env.RESEND_API_KEY) {
    console.log("[email] RESEND_API_KEY not set — skipping notification for", data.leadEmail);
    return;
  }

  // Lazy init — avoids module-load crash when key is missing
  const resend = new Resend(process.env.RESEND_API_KEY);

  return resend.emails.send({
    from: process.env.EMAIL_FROM!,
    to: data.adminEmail,
    subject: `New StoneVision Lead: ${data.leadName}`,
    html: `
      <h2>New Lead Submitted</h2>
      <p><strong>Name:</strong> ${data.leadName}</p>
      <p><strong>Email:</strong> ${data.leadEmail}</p>
      ${data.leadPhone ? `<p><strong>Phone:</strong> ${data.leadPhone}</p>` : ""}
      ${data.materialName ? `<p><strong>Material:</strong> ${data.materialName}</p>` : ""}
      ${data.renderedImageUrl ? `<p><img src="${data.renderedImageUrl}" alt="Rendering" style="max-width:600px" /></p>` : ""}
    `,
  });
}
