import { CircleAlertIcon, TriangleAlertIcon } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import type { Issue } from "@/types/api";
import { ISSUE_TITLES } from "./status";

export function IssueAlerts({ issues }: { issues: Issue[] }) {
  if (issues.length === 0) return null;
  const errorsFirst = issues.toSorted((a, b) =>
    a.severity.localeCompare(b.severity),
  );

  return (
    <div className="flex flex-col gap-2">
      {errorsFirst.map(({ code, severity, field, message }) => (
        <Alert
          key={`${code}-${field}`}
          variant={severity === "error" ? "destructive" : "default"}
        >
          {severity === "error" ? <CircleAlertIcon /> : <TriangleAlertIcon />}
          <AlertTitle>{ISSUE_TITLES[code]}</AlertTitle>
          <AlertDescription>{message}</AlertDescription>
        </Alert>
      ))}
    </div>
  );
}
