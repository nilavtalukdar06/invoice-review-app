import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { Page, PageHeading } from "@/components/layout/page";
import { QueryError } from "@/components/query-error";
import { SearchInput } from "@/components/search-input";
import { TableSkeleton } from "@/components/table-skeleton";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from "@/components/ui/item";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useIsMobile } from "@/hooks/use-mobile";
import type { GLAccount } from "@/types/api";
import { accountsQuery } from "./queries";

export function AccountsPage() {
  const { data, error, refetch } = useQuery(accountsQuery);
  const [search, setSearch] = useState("");
  const term = search.trim().toLowerCase();
  const accounts = data?.filter(({ code, name }) =>
    `${code} ${name}`.toLowerCase().includes(term),
  );

  return (
    <Page title="GL accounts">
      <PageHeading
        title="GL accounts"
        description="The accounts a document can be assigned to. This list is read-only."
      />
      {accounts ? (
        <>
          <SearchInput
            label="Search code or name"
            value={search}
            onChange={setSearch}
          />
          {accounts.length > 0 ? (
            <AccountList accounts={accounts} />
          ) : (
            <Empty>
              <EmptyHeader>
                <EmptyTitle>No matching accounts</EmptyTitle>
                <EmptyDescription>Try another code or name.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          )}
        </>
      ) : error ? (
        <QueryError
          title="GL accounts could not be loaded"
          error={error}
          onRetry={() => void refetch()}
        />
      ) : (
        <TableSkeleton label="Loading GL accounts" />
      )}
    </Page>
  );
}

function AccountList({ accounts }: { accounts: GLAccount[] }) {
  const isMobile = useIsMobile();

  if (isMobile) {
    return (
      <ItemGroup>
        {accounts.map(({ code, name, description }) => (
          <Item key={code} variant="outline">
            <ItemContent>
              <ItemTitle>
                <Badge variant="outline">{code}</Badge>
                {name}
              </ItemTitle>
              <ItemDescription>{description}</ItemDescription>
            </ItemContent>
          </Item>
        ))}
      </ItemGroup>
    );
  }

  return (
    <Card className="py-0">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="pl-4">Code</TableHead>
            <TableHead>Name</TableHead>
            <TableHead className="pr-4">Used for</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {accounts.map(({ code, name, description }) => (
            <TableRow key={code}>
              <TableCell className="pl-4">
                <Badge variant="outline">{code}</Badge>
              </TableCell>
              <TableCell className="font-medium">{name}</TableCell>
              <TableCell className="pr-4 whitespace-normal text-muted-foreground">
                {description}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}
