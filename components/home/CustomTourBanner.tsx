"use client";

import React, { useState } from "react";
import Image from "next/image";
import TourRequestForm from "@/components/forms/TourRequestForm";
import TourRequestModalShell from "@/components/forms/TourRequestModalShell";
import TourRequestSuccessToast from "@/components/forms/TourRequestSuccessToast";
import { Card } from "../ui/card";
import { SectionHeading } from "../shared/SectionHeading";
import { TextLink } from "../shared/TextLink";

export default function CustomTourBanner() {
  const [open, setOpen] = useState(false);
  const [showSuccessToast, setShowSuccessToast] = useState(false);

  const handleClose = () => {
    setOpen(false);
  };

  const handleSuccess = () => {
    setOpen(false);
    setShowSuccessToast(true);
  };

  const handleDismissSuccessToast = () => {
    setShowSuccessToast(false);
    setOpen(false);
  };

  return (
    <Card className="flex-col-reverse items-stretch gap-8 overflow-hidden pb-0 md:flex-row md:pb-0">
      <div className="flex shrink-0 items-end">
        <Image
          src="/operator.svg"
          alt="Illustration of Elena our operator"
          width={892}
          height={905}
          className="block h-40 w-auto md:h-48"
        />
      </div>
      <div className="flex flex-1 flex-col justify-center md:pb-8">
        <SectionHeading
          titleId="custom-tour-banner-heading"
          title="Planning something special?"
          lead="Family celebrations, team outings, school groups: tell us what you have in mind and we'll shape a tour around it."
          leadTone="dark"
        />

        <TextLink
          href="#"
          onClick={() => setOpen(true)}
          className="mt-4 self-start"
        >
          Request a custom walking tour
        </TextLink>
      </div>

      <TourRequestModalShell open={open} onClose={handleClose}>
        <TourRequestForm
          lockCity={false}
          initialCity=""
          onClose={handleClose}
          onSuccess={handleSuccess}
          presentation="modal"
          elevatedLayer
        />
      </TourRequestModalShell>

      {showSuccessToast ? (
        <TourRequestSuccessToast onDismiss={handleDismissSuccessToast} />
      ) : null}
    </Card>
  );
}
