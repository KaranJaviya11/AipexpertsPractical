import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useLocation } from 'react-router';
import { Button, FormField, Input } from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { applyFieldErrors, getErrorMessage } from '../../utils/apiError';
import { paths } from '../../utils/paths';
import { AuthLayout } from './AuthLayout';
import { FormAlert } from './FormAlert';
import { PasswordInput } from './PasswordInput';
import { loginSchema } from './authSchemas';

/**
 * Email + password login. After success the PublicOnlyRoute guard sends the user to
 * the page they originally asked for (or the dashboard).
 */
export default function LoginPage() {
  const { login } = useAuth();
  const location = useLocation();
  const [formError, setFormError] = useState('');

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values) => {
    setFormError('');
    try {
      await login(values);
    } catch (error) {
      if (!applyFieldErrors(error, setError, ['email', 'password'])) {
        setFormError(getErrorMessage(error));
      }
    }
  };

  return (
    <AuthLayout
      title="Sign in to Mini JIRA"
      subtitle="Manage projects and track issues with your team."
      footer={
        <>
          New here?{' '}
          <Link
            to={paths.register()}
            state={location.state}
            className="font-medium text-blue-600 hover:text-blue-700"
          >
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <FormAlert message={formError} />

        <FormField label="Email" htmlFor="email" error={errors.email?.message} required>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? 'email-error' : undefined}
            autoFocus
            {...register('email')}
          />
        </FormField>

        <FormField label="Password" htmlFor="password" error={errors.password?.message} required>
          <PasswordInput
            id="password"
            autoComplete="current-password"
            invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? 'password-error' : undefined}
            {...register('password')}
          />
        </FormField>

        <Button type="submit" fullWidth loading={isSubmitting}>
          {isSubmitting ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>
    </AuthLayout>
  );
}
