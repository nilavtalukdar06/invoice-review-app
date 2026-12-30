import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@/components/ui/item";
import type { GLSuggestion } from "@/types/api";

export function GLSuggestionCard({ suggestion }: { suggestion: GLSuggestion }) {
  const { account, reason } = suggestion;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Suggested GL account</CardTitle>
        <CardDescription>
          A proposal. The reviewer makes the final choice.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <Item variant="outline">
          <ItemContent>
            <ItemTitle>
              {account ? `${account.code} ${account.name}` : "No suggestion"}
            </ItemTitle>
            {account && (
              <ItemDescription>{account.description}</ItemDescription>
            )}
          </ItemContent>
        </Item>
        <p className="text-muted-foreground">{reason}</p>
      </CardContent>
    </Card>
  );
}
