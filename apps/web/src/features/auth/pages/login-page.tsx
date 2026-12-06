import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'react-router';
import { loginSchema } from '@taskflow/shared';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/form-field';
import { getErrorMessage } from '@/lib/api/errors';
import { AuthLayout } from '../components/auth-layout';
import { useLogin } from '../hooks';

export default function LoginPage() {
  const login = useLogin();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(loginSchema), defaultValues: { email: '', password: '' } });

  // Navigation happens in <GuestOnly/> as soon as the store becomes authenticated.
  const onSubmit = handleSubmit((values) => login.mutate(values));

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to continue to TaskFlow"
      footer={
        <>
          No account yet?{' '}
          <Link to="/register" className="text-brand-600 font-medium hover:underline">
            Create one
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        {login.isError && (
          <div role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {getErrorMessage(login.error)}
          </div>
        )}
        <Field label="Email" error={errors.email?.message}>
          {(p) => (
            <Input {...p} type="email" autoComplete="email" autoFocus {...register('email')} />
          )}
        </Field>
        <Field label="Password" error={errors.password?.message}>
          {(p) => (
            <Input
              {...p}
              type="password"
              autoComplete="current-password"
              {...register('password')}
            />
          )}
        </Field>
        <Button type="submit" className="w-full justify-center" loading={login.isPending}>
          Sign in
        </Button>
      </form>
    </AuthLayout>
  );
}
