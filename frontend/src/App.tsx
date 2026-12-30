import { Route, Routes } from "react-router";

import { AppLayout } from "@/components/layout/app-layout";
import { Page } from "@/components/layout/page";
import { NotFound } from "@/components/not-found";
import { AccountsPage } from "@/features/accounts/accounts-page";
import { DocumentPage } from "@/features/documents/document-page";
import { DocumentsPage } from "@/features/documents/documents-page";

function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<DocumentsPage />} />
        <Route path="documents/:id" element={<DocumentPage />} />
        <Route path="accounts" element={<AccountsPage />} />
        <Route
          path="*"
          element={
            <Page title="Not found">
              <NotFound
                title="Page not found"
                description="This address does not exist."
              />
            </Page>
          }
        />
      </Route>
    </Routes>
  );
}

export default App;
