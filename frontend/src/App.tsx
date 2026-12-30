import { Route, Routes } from "react-router";

import { AppLayout } from "@/components/layout/app-layout";
import { Page } from "@/components/layout/page";
import { NotFound } from "@/components/not-found";
import { AccountsPage } from "@/features/accounts/accounts-page";
import { AuthPage } from "@/features/auth/auth-page";
import { RequireAuth, RequireGuest } from "@/features/auth/require-auth";
import { DocumentPage } from "@/features/documents/document-page";
import { DocumentsPage } from "@/features/documents/documents-page";

function App() {
  return (
    <Routes>
      <Route element={<RequireGuest />}>
        <Route path="login" element={<AuthPage key="login" mode="login" />} />
        <Route
          path="register"
          element={<AuthPage key="register" mode="register" />}
        />
      </Route>
      <Route element={<RequireAuth />}>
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
      </Route>
    </Routes>
  );
}

export default App;
