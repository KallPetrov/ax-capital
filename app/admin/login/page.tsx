import LoginForm from '@/components/admin/LoginForm';

export const metadata = {
  title: 'Админ вход',
  robots: { index: false, follow: false },
};

export default function AdminLoginPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <LoginForm />
    </div>
  );
}
