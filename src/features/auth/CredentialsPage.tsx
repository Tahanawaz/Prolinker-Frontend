import { useState } from 'react';
import { useLocation, useMatch } from 'react-router-dom';

import { AuthShell } from '@/components/auth/AuthShell';
import { useContent } from '@/content';
import LoginPage from '@/pages/LoginPage';
import SignupPage from '@/pages/SignupPage';

import { GuestOnly } from './RouteGuards';

export default function CredentialsPage() {
  const { auth } = useContent();
  const signup = useMatch('/signup') !== null;
  const { key } = useLocation();
  const [verification, setVerification] = useState<{ routeKey: string; email: string } | null>(
    null,
  );
  const sentTo = signup && verification?.routeKey === key ? verification.email : null;
  const copy = signup ? auth.signup : auth.login;

  return (
    <GuestOnly>
      <AuthShell
        mode={sentTo ? undefined : signup ? 'signup' : 'login'}
        title={sentTo ? auth.signup.checkEmailTitle : copy.title}
        subtitle={sentTo ? undefined : copy.subtitle}
      >
        {signup ? (
          <SignupPage
            key={key}
            sentTo={sentTo}
            onVerificationRequired={(email) => {
              setVerification({ routeKey: key, email });
            }}
          />
        ) : (
          <LoginPage />
        )}
      </AuthShell>
    </GuestOnly>
  );
}
