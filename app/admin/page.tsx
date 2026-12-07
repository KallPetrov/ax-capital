import AdminClient from '@/components/admin/AdminClient';

export const metadata = {
  title: 'Админ панел',
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <AdminClient />;
}
