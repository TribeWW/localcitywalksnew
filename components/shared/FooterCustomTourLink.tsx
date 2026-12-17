"use client";

import { useState } from "react";
import TourRequestForm from "@/components/forms/TourRequestForm";
import TourRequestModalShell from "@/components/forms/TourRequestModalShell";
import TourRequestSuccessToast from "@/components/forms/TourRequestSuccessToast";

const FOOTER_LINK_CLASS =
  "cursor-pointer border-0 bg-transparent p-0 text-left no-underline transition-colors duration-150 hover:underline hover:underline-offset-link hover:text-brand-dark text-base text-brand-dark";

/**
 * Footer "Custom requests" control: opens the shared tour request modal.
 * Lives outside NavSearchProvider (Footer is a sibling of MarketingBrowseChrome).
 */
export default function FooterCustomTourLink() {
  const [open, setOpen] = useState(false);
  const [showSuccessToast, setShowSuccessToast] = useState(false);

  const handleClose = () => {
    setOpen(false);
  };

  const handleSuccess = () => {
    setOpen(false);
    setShowSuccessToast(true);
  };

  return (
    <>
      <button
        type="button"
        className={FOOTER_LINK_CLASS}
        onClick={() => setOpen(true)}
      >
        Custom requests
      </button>

      <TourRequestModalShell
        open={open}
        onClose={handleClose}
        titleId="footer-custom-tour-title"
      >
        <TourRequestForm
          lockCity={false}
          initialCity=""
          titleId="footer-custom-tour-title"
          onClose={handleClose}
          onSuccess={handleSuccess}
          presentation="modal"
          elevatedLayer
        />
      </TourRequestModalShell>

      {showSuccessToast ? (
        <TourRequestSuccessToast onDismiss={() => setShowSuccessToast(false)} />
      ) : null}
    </>
  );
}
