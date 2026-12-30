import {
  BookOpenIcon,
  CircleCheckIcon,
  CircleXIcon,
  FilesIcon,
  InboxIcon,
  MailIcon,
  type LucideIcon,
} from "lucide-react";

interface NavItem {
  label: string;
  Icon: LucideIcon;
  to: string;
  review?: string;
}

export const NAV_SECTIONS: { title: string; items: NavItem[] }[] = [
  {
    title: "Documents",
    items: [
      { label: "To review", Icon: InboxIcon, to: "/", review: "pending" },
      {
        label: "Awaiting correction",
        Icon: MailIcon,
        to: "/?review=correction_requested",
        review: "correction_requested",
      },
      {
        label: "Approved",
        Icon: CircleCheckIcon,
        to: "/?review=approved",
        review: "approved",
      },
      {
        label: "Rejected",
        Icon: CircleXIcon,
        to: "/?review=rejected",
        review: "rejected",
      },
      {
        label: "All documents",
        Icon: FilesIcon,
        to: "/?review=all",
        review: "all",
      },
    ],
  },
  {
    title: "Accounting",
    items: [{ label: "GL accounts", Icon: BookOpenIcon, to: "/accounts" }],
  },
];
