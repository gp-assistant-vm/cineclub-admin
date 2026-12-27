import { useState } from 'react';
import { AdminDashboard } from '~/pages/AdminDashboard';
import { LoginPage } from '~/pages/LoginPage';
import { getStoredAdmin, setStoredAdmin } from '~/services/adminApi';

export function App() {
  const [adminEmail, setAdminEmail] = useState<string | null>(() => getStoredAdmin());

  if (!adminEmail) {
    return <LoginPage onLogin={(email) => setAdminEmail(email)} />;
  }

  return (
    <AdminDashboard
      adminEmail={adminEmail}
      onLogout={() => {
        setStoredAdmin(null);
        setAdminEmail(null);
      }}
    />
  );
}

export default App;
