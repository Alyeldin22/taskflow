import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'react-router';
import { registerSchema } from '@taskflow/shared';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/form-field';
import { getErrorMessage } from '@/lib/api/errors';
import { AuthLayout } from '../components/auth-layout';
import { useRegister } from '../hooks';

export default function RegisterPage() {
  const registerUser = useRegister();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', email: '', password: '' },
  });

  const onSubmit = handleSubmit((values) => registerUser.mutate(values));

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Start organizing your team's work in minutes"
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="text-brand-600 font-medium hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        {registerUser.isError && (
          <div role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {getErrorMessage(registerUser.error)}
          </div>
        )}
        <Field label="Full name" error={errors.name?.message}>
          {(p) => <Input {...p} autoComplete="name" autoFocus {...register('name')} />}
        </Field>
        <Field label="Email" error={errors.email?.message}>
          {(p) => <Input {...p} type="email" autoComplete="email" {...register('email')} />}
        </Field>
        <Field
          label="Password"
          error={errors.password?.message}
          hint="At least 8 characters with upper and lower case letters and a number."
        >
          {(p) => (
            <Input {...p} type="password" autoComplete="new-password" {...register('password')} />
          )}
        </Field>
        <Button type="submit" className="w-full justify-center" loading={registerUser.isPending}>
          Create account
        </Button>
      </form>
    </AuthLayout>
  );
}
