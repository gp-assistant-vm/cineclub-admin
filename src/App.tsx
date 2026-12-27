import { useState } from 'react';
import { I18nProvider } from '~/i18n';
import { AdminDashboard } from '~/pages/AdminDashboard';
import { LoginPage } from '~/pages/LoginPage';
import { getStoredAdmin, setStoredAdmin } from '~/services/adminApi';

export function App() {
  const [adminEmail, setAdminEmail] = useState<string | null>(() => getStoredAdmin());

  return (
    <I18nProvider>
      {!adminEmail ? (
        <LoginPage onLogin={(email) => setAdminEmail(email)} />
      ) : (
        <AdminDashboard
          adminEmail={adminEmail}
          onLogout={() => {
            setStoredAdmin(null);
            setAdminEmail(null);
          }}
        />
      )}
    </I18nProvider>
  );
}

export default App;
