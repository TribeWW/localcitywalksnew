"use client";
import React, { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import posthog from "posthog-js";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { ContactSchema } from "@/lib/validation/forms";
import { FIELD_NAMES, FIELD_TYPES } from "@/constants";
import { Textarea } from "../ui/textarea";
import { toast } from "sonner";
import { sendEmail } from "@/lib/nodemailer";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { ContactSectionHeading } from "@/components/contact/ContactSectionHeading";
import {
  CHECKOUT_CHECKBOX_CLASS,
  CHECKOUT_FIELD_CLASS,
  SELECT_CONTROL_CLASS,
} from "@/components/checkout/checkout-field-styles";
import { cn } from "@/lib/utils";
import { SectionHeading } from "../shared/SectionHeading";

const OPTIONS = ["General Inquiry", "Booking Questions", "Collaborations"];

const FIELD_ITEM_IDS = {
  fullName: "contact-full-name",
  email: "contact-email",
  phoneNumber: "contact-phone",
  subject: "contact-subject",
  description: "contact-description",
  consent: "contact-consent",
} as const;

const PLACEHOLDERS = {
  fullName: "Alex Walker",
  email: "alex.walker@example.com",
  phoneNumber: "+1 234 567 8900",
  description: "How can we help?",
} as const;

const formShellClassName =
  "w-full rounded-2xl border-[1.5px] border-border bg-white p-6 md:p-8";

const formLabelClassName = "text-sm data-[error=true]:text-nightsky";

const consentLabelClassName =
  "text-sm font-normal leading-relaxed text-nightsky data-[error=true]:text-nightsky";

export interface ContactFormProps {
  /** When true, shows "Send us a message" heading above the fields. */
  showHeading?: boolean;
  /** Optional class names for the outer form shell. */
  className?: string;
}

const ContactForm = ({ showHeading = false, className }: ContactFormProps) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Radix Select/Checkbox use React.useId(); with Next 15.5 streaming those IDs
  // can diverge on hydrate. Mount the interactive form only on the client.
  const [hasMounted, setHasMounted] = useState(false);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  const form = useForm<z.infer<typeof ContactSchema>>({
    resolver: zodResolver(ContactSchema),
    defaultValues: {
      fullName: "",
      email: "",
      phoneNumber: "",
      subject: "",
      description: "",
      consent: false,
    },
  });

  async function onSubmit(values: z.infer<typeof ContactSchema>) {
    try {
      setIsSubmitting(true);
      await sendEmail({
        name: values.fullName,
        email: values.email,
        phoneNumber: values.phoneNumber,
        subject: values.subject,
        message: values.description,
        consent: values.consent,
      });

      toast.success("Message sent!", {
        description:
          "We'll get back to you within one business day. Please also check your spam folder, just in case.",
      });
      posthog.capture("contact_form_submitted", {
        subject_category: values.subject,
      });

      form.reset();
    } catch (error) {
      posthog.captureException(error);
      toast("Failed to send message. Please try again later. " + error, {
        className: "bg-destructive text-white",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  if (!hasMounted) {
    return (
      <div
        className={cn(formShellClassName, "min-h-[480px]", className)}
        aria-busy="true"
        aria-label="Loading contact form"
      />
    );
  }

  return (
    <div className={cn(formShellClassName, className)}>
      {showHeading && (
        <div className="mb-6">
          <SectionHeading
            title="Send us a message"
            lead="Fill in the form and we'll get back to you as soon as we can."
          />
        </div>
      )}

      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="flex flex-col gap-4"
          noValidate
          aria-busy={isSubmitting}
        >
          <FormField
            control={form.control}
            name="fullName"
            render={({ field }) => (
              <FormItem id={FIELD_ITEM_IDS.fullName} className="gap-2">
                <FormLabel className={formLabelClassName}>
                  {FIELD_NAMES.fullName}
                </FormLabel>
                <FormControl>
                  <Input
                    placeholder={PLACEHOLDERS.fullName}
                    className={CHECKOUT_FIELD_CLASS}
                    type={FIELD_TYPES.fullName}
                    autoComplete="name"
                    aria-required="true"
                    {...field}
                  />
                </FormControl>
                <FormMessage role="alert" />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem id={FIELD_ITEM_IDS.email} className="gap-2">
                <FormLabel className={formLabelClassName}>
                  Email address
                </FormLabel>
                <FormControl>
                  <Input
                    placeholder={PLACEHOLDERS.email}
                    className={CHECKOUT_FIELD_CLASS}
                    type={FIELD_TYPES.email}
                    autoComplete="email"
                    aria-required="true"
                    {...field}
                  />
                </FormControl>
                <FormMessage role="alert" />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="phoneNumber"
            render={({ field }) => (
              <FormItem id={FIELD_ITEM_IDS.phoneNumber} className="gap-2">
                <FormLabel className={formLabelClassName}>
                  Phone number (optional)
                </FormLabel>
                <FormControl>
                  <Input
                    placeholder={PLACEHOLDERS.phoneNumber}
                    className={CHECKOUT_FIELD_CLASS}
                    type="tel"
                    autoComplete="tel"
                    {...field}
                  />
                </FormControl>
                <FormMessage role="alert" />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="subject"
            render={({ field }) => (
              <FormItem id={FIELD_ITEM_IDS.subject} className="gap-2">
                <FormLabel className={formLabelClassName}>Subject</FormLabel>
                <Select
                  onValueChange={field.onChange}
                  value={field.value || undefined}
                >
                  <FormControl className="w-full">
                    <SelectTrigger
                      className={SELECT_CONTROL_CLASS}
                      aria-required="true"
                      onBlur={field.onBlur}
                      ref={field.ref}
                    >
                      <SelectValue placeholder="Select a topic" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {OPTIONS.map((option) => (
                      <SelectItem key={option} value={option}>
                        {option}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage role="alert" />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem id={FIELD_ITEM_IDS.description} className="gap-2">
                <FormLabel className={formLabelClassName}>Message</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder={PLACEHOLDERS.description}
                    className={cn(
                      CHECKOUT_FIELD_CLASS,
                      "field-sizing-fixed resize-y",
                    )}
                    rows={6}
                    aria-required="true"
                    {...field}
                  />
                </FormControl>
                <FormMessage role="alert" />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="consent"
            render={({ field }) => (
              <FormItem
                id={FIELD_ITEM_IDS.consent}
                className="flex flex-row items-start space-x-3 space-y-0 gap-2"
              >
                <FormControl>
                  <Checkbox
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    onBlur={field.onBlur}
                    ref={field.ref}
                    className={CHECKOUT_CHECKBOX_CLASS}
                  />
                </FormControl>
                <div className="space-y-1 leading-none">
                  <FormLabel className={consentLabelClassName}>
                    I agree that LocalCityWalks may use my details to respond to
                    my message.
                  </FormLabel>
                  <FormMessage role="alert" />
                </div>
              </FormItem>
            )}
          />

          <div className="mt-4">
            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Sending..." : "Send message"}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
};

export default ContactForm;
