import { useNavigate } from 'react-router-dom';

import { useFeedback } from '@/components/app/feedbackContext';
import { useContent } from '@/content';

import { useAuth } from './authContext';

export function useConfirmSignOut() {
  const { nav } = useContent();
  const { confirm } = useFeedback();
  const { logout } = useAuth();
  const navigate = useNavigate();

  return async () => {
    const confirmed = await confirm({
      title: nav.confirmLogout,
      confirmLabel: nav.logout,
      cancelLabel: nav.cancelLogout,
      tone: 'danger',
    });
    if (confirmed) {
      logout();
      void navigate('/login', { replace: true });
    }
  };
}
