/* Its is important to make a password in Freshdesk to trigger the email flow! This password has to be the same as the one in the .env file */

"use server";

import nodemailer from "nodemailer";
import { config } from "@/lib/config";
import {
  buildBookingWidgetCustomerHtml,
  buildBookingWidgetCustomerSubject,
  buildBookingWidgetTeamHtml,
  buildBookingWidgetTeamSubject,
  escapeHtml,
  type BookingWidgetEmailContent,
} from "@/lib/nodemailer/booking-widget-email";
import {
  buildBookingWidgetEmailDeliveryKey,
  getBookingWidgetEmailDeliveryState,
  markBookingWidgetEmailDelivered,
  runWithBookingWidgetEmailDeliveryLock,
} from "@/lib/nodemailer/booking-widget-email-delivery-ledger";

interface EmailContent {
  subject: string;
  email: string;
  name: string;
  phoneNumber?: string;
  message: string;
  consent: boolean;
}

interface TourRequestEmailContent {
  fullName: string;
  email: string;
  city: string;
  message: string;
  phoneNumber?: string;
  adults: number;
  youth: number;
  children: number;
  infants: number;
  preferredDate: Date;
  preferredTime: string;
  tourDuration: string;
  language: string;
  otherLanguage?: string;
  consent: boolean;
}

/** Resolves the language label for tour request emails. */
function formatTourRequestLanguage(
  language: string,
  otherLanguage?: string,
): string {
  if (language === "Other" && otherLanguage?.trim()) {
    return otherLanguage.trim();
  }
  return language;
}

interface EmailError {
  name?: string;
  message?: string;
  stack?: string;
  code?: string;
  command?: string;
}

// Verify transporter configuration
async function verifyTransporter(transporter: nodemailer.Transporter) {
  try {
    const verification = await transporter.verify();
    return verification;
  } catch (error) {
    console.error("Transporter verification failed:", error);
    return false;
  }
}

const transporter = nodemailer.createTransport({
  host: "ams39.siteground.eu",
  port: 465,
  secure: true,
  auth: {
    user: config.email.supportEmail,
    pass: config.email.supportPassword,
  },
});

export async function sendEmail(data: EmailContent) {
  if (data.consent !== true) {
    throw new Error("Consent is required to submit the contact form");
  }

  try {
    // Verify transporter before sending
    const isVerified = await verifyTransporter(transporter);
    if (!isVerified) {
      throw new Error("Email transporter verification failed");
    }

    // Email to support team
    const supportMailOptions = {
      from: config.email.supportEmail,
      replyTo: data.email,
      to: config.email.supportEmail,
      subject: data.subject,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">New Contact Form Submission</h2>
          <p><strong>From:</strong> ${escapeHtml(data.name)} (${escapeHtml(
            data.email,
          )})</p>
          <p><strong>Phone:</strong> ${escapeHtml(
            data.phoneNumber?.trim() || "Not provided",
          )}</p>
          <p><strong>Subject:</strong> ${escapeHtml(data.subject)}</p>
          <p><strong>Message:</strong></p>
          <p style="background: #f5f5f5; padding: 15px; border-radius: 5px;">${escapeHtml(
            data.message,
          )}</p>
          <p><strong>Consent:</strong> ${data.consent}</p>
        </div>
      `,
    };

    await transporter.sendMail(supportMailOptions);

    return { success: true };
  } catch (error) {
    const emailError = error as EmailError;
    const errorMessage = emailError.message || "Unknown email delivery error";
    console.error("Failed to send contact email:", {
      message: errorMessage,
      code: emailError.code,
      command: emailError.command,
    });
    throw new Error(`Failed to send email: ${errorMessage}`);
  }
}

export async function sendTourRequestEmail(data: TourRequestEmailContent) {
  try {
    // Verify transporter before sending
    const isVerified = await verifyTransporter(transporter);
    if (!isVerified) {
      throw new Error("Email transporter verification failed");
    }

    const city = escapeHtml(data.city);
    const fullName = escapeHtml(data.fullName);
    const email = escapeHtml(data.email);
    const phoneNumber = escapeHtml(data.phoneNumber?.trim() || "Not provided");
    const preferredTime = escapeHtml(data.preferredTime);
    const tourDuration = escapeHtml(data.tourDuration);
    const language = escapeHtml(
      formatTourRequestLanguage(data.language, data.otherLanguage),
    );
    const message = escapeHtml(data.message);

    // Email to support team for tour request
    const tourRequestMailOptions = {
      from: config.email.supportEmail,
      replyTo: data.email,
      to: config.email.supportEmail,
      subject: `Tour Request: ${data.city}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #ff5500; border-bottom: 2px solid #ff5500; padding-bottom: 10px;">
            🚶‍♂️ New Tour Request
          </h2>
          
          <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="color: #333; margin-top: 0;">Tour Details</h3>
            <p><strong>🏙️ City:</strong> ${city}</p>
            <p><strong>👤 Requested by:</strong> ${fullName}</p>
            <p><strong>📧 Email:</strong> ${email}</p>
            <p><strong>📞 Phone:</strong> ${phoneNumber}</p>
          </div>
          
          <div style="background: #e3f2fd; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #2196f3;">
            <h3 style="color: #333; margin-top: 0;">📅 Tour Schedule</h3>
            <p><strong>📅 Date:</strong> ${data.preferredDate.toLocaleDateString(
              "en-US",
              {
                weekday: "long",
                year: "numeric",
                month: "long",
                day: "numeric",
              },
            )}</p>
            <p><strong>🕐 Time:</strong> ${preferredTime}</p>
            <p><strong>⏱️ Duration:</strong> ${tourDuration}</p>
            <p><strong>🌐 Language:</strong> ${language}</p>
          </div>
          
          <div style="background: #e8f5e8; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #28a745;">
            <h3 style="color: #333; margin-top: 0;">👥 Participants</h3>
            <p><strong>👨‍💼 Adults (18+):</strong> ${data.adults}</p>
            <p><strong>🧑‍🎓 Youth (13-17):</strong> ${data.youth}</p>
            <p><strong>👶 Children (4-12):</strong> ${data.children}</p>
            <p><strong>🍼 Infants (0-3):</strong> ${data.infants}</p>
            <p style="margin-top: 10px; padding-top: 10px; border-top: 1px solid #ccc;">
              <strong>📊 Total:</strong> ${
                data.adults + data.youth + data.children + data.infants
              } participants
            </p>
          </div>
          
          <div style="background: #fff3cd; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #ffc107;">
            <h4 style="color: #856404; margin-top: 0;">Tour Preferences</h4>
            <p style="background: #fff; padding: 15px; border-radius: 5px; margin: 0;">${message}</p>
          </div>
          
          <div style="background: #d1ecf1; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #17a2b8;">
            <p style="margin: 0; color: #0c5460;">
              <strong>✅ Consent given:</strong> ${data.consent ? "Yes" : "No"}
            </p>
          </div>
          
          <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #dee2e6;">
            <p style="color: #6c757d; font-size: 14px;">
              This is an automated notification from LocalCityWalks tour request form.
            </p>
          </div>
        </div>
      `,
    };

    await transporter.sendMail(tourRequestMailOptions);

    return { success: true };
  } catch (error) {
    const emailError = error as EmailError;
    const errorMessage = emailError.message || "Unknown email delivery error";
    console.error("Failed to send tour request email:", {
      message: errorMessage,
      code: emailError.code,
      command: emailError.command,
    });
    throw new Error(`Failed to send tour request email: ${errorMessage}`);
  }
}

/**
 * Sends the support-team notification for a booking-widget request (LOC-1055).
 *
 * @param data - Server-verified booking payload; totals must not come from `clientQuote`
 */
export async function sendBookingWidgetTeamEmail(
  data: BookingWidgetEmailContent,
) {
  try {
    const isVerified = await verifyTransporter(transporter);
    if (!isVerified) {
      throw new Error("Email transporter verification failed");
    }

    await transporter.sendMail({
      from: config.email.supportEmail,
      replyTo: data.email,
      to: config.email.supportEmail,
      subject: buildBookingWidgetTeamSubject(data),
      html: buildBookingWidgetTeamHtml(data),
    });

    return { success: true };
  } catch (error) {
    const emailError = error as EmailError;
    const errorMessage = emailError.message || "Unknown email delivery error";
    console.error("Failed to send booking widget team email:", {
      message: errorMessage,
      code: emailError.code,
      command: emailError.command,
    });
    throw new Error(
      `Failed to send booking widget team email: ${errorMessage}`,
    );
  }
}

/**
 * Sends the customer confirmation for a booking-widget request (LOC-1055).
 *
 * @param data - Same verified payload as the team email
 */
export async function sendTourRequestConfirmationEmail(
  data: BookingWidgetEmailContent,
) {
  try {
    const isVerified = await verifyTransporter(transporter);
    if (!isVerified) {
      throw new Error("Email transporter verification failed");
    }

    await transporter.sendMail({
      from: config.email.supportEmail,
      to: data.email,
      subject: buildBookingWidgetCustomerSubject(data),
      html: buildBookingWidgetCustomerHtml(data),
    });

    return { success: true };
  } catch (error) {
    const emailError = error as EmailError;
    const errorMessage = emailError.message || "Unknown email delivery error";
    console.error("Failed to send booking widget confirmation email:", {
      message: errorMessage,
      code: emailError.code,
      command: emailError.command,
    });
    throw new Error(
      `Failed to send booking widget confirmation email: ${errorMessage}`,
    );
  }
}

/**
 * Sends team notification then customer confirmation for a widget booking (LOC-1055).
 *
 * Called by `submitTourBookingRequest` (LOC-1056) after server quote verification.
 * Uses an in-process delivery ledger keyed by booking fingerprint so a retry after
 * partial failure skips legs that already succeeded (e.g. team sent, customer failed).
 *
 * @param data - Server-verified booking payload
 */
export async function sendBookingWidgetRequestEmails(
  data: BookingWidgetEmailContent,
) {
  const deliveryKey = buildBookingWidgetEmailDeliveryKey(data);

  return runWithBookingWidgetEmailDeliveryLock(deliveryKey, async () => {
    const deliveryState = getBookingWidgetEmailDeliveryState(deliveryKey);

    if (!deliveryState.team) {
      await sendBookingWidgetTeamEmail(data);
      markBookingWidgetEmailDelivered(deliveryKey, "team");
    }

    if (!deliveryState.customer) {
      await sendTourRequestConfirmationEmail(data);
      markBookingWidgetEmailDelivered(deliveryKey, "customer");
    }

    return { success: true as const };
  });
}
