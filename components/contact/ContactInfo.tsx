import { Clock, MapPin, Phone } from "lucide-react";
import { SectionHeading } from "@/components/shared/SectionHeading";

interface ContactDetailProps {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
}

function ContactDetail({ icon, label, value }: ContactDetailProps) {
  return (
    <div className="flex items-start gap-3">
      <span className="flex-shrink-0 text-brand-dark">{icon}</span>
      <div>
        <p className="m-0 text-sm font-medium text-foreground">{label}</p>
        <p className="m-0 text-sm text-muted-foreground">{value}</p>
      </div>
    </div>
  );
}

/**
 * Shared contact details block (phone, hours, office).
 */
export function ContactInfo() {
  return (
    <div className="px-2 md:px-4">
      <div className="mb-4">
        <SectionHeading title="Contact info" />
      </div>
      <div className="flex flex-col gap-3">
        <ContactDetail
          icon={<Phone size={16} aria-hidden="true" />}
          label="Phone"
          value={
            <a
              href="tel:+34871242085"
              className="text-sm text-muted-foreground transition-colors duration-150 hover:text-nightsky hover:underline hover:underline-offset-[3px]"
            >
              +34 871 242 085
            </a>
          }
        />
        <ContactDetail
          icon={<Clock size={16} aria-hidden="true" />}
          label="Business hours"
          value="Mon–Sun, 9:00 AM – 6:00 PM (CET)"
        />
        <ContactDetail
          icon={<MapPin size={16} aria-hidden="true" />}
          label="Office"
          value="Mallorca, Spain"
        />
      </div>
    </div>
  );
}
