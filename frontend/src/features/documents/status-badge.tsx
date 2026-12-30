import {
  CircleAlertIcon,
  CircleCheckIcon,
  TriangleAlertIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import type { DocumentReview } from "@/types/api";
import { getStatus } from "./status";

const APPEARANCE = {
  errors: { variant: "destructive", Icon: CircleAlertIcon },
  warnings: { variant: "secondary", Icon: TriangleAlertIcon },
  passed: { variant: "outline", Icon: CircleCheckIcon },
} as const;

export function StatusBadge({ document }: { document: DocumentReview }) {
  const { status, label } = getStatus(document);
  const { variant, Icon } = APPEARANCE[status];
  return (
    <Badge variant={variant}>
      <Icon data-icon="inline-start" />
      {label}
    </Badge>
  );
}
