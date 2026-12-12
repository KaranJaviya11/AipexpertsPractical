import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useLocation } from 'react-router';
import { toast } from 'sonner';
import { Button, FormField, Input } from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { applyFieldErrors, getErrorMessage } from '../../utils/apiError';
import { paths } from '../../utils/paths';
import { AuthLayout } from './AuthLayout';
import { FormAlert } from './FormAlert';
import { PasswordInput } from './PasswordInput';
import { registerSchema } from './authSchemas';

/** Creates a MEMBER account and logs in straight away. */
export default function RegisterPage() {
  const { register: registerAccount } = useAuth();
  const location = useLocation();
  const [formError, setFormError] = useState('');

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', email: '', password: '', confirmPassword: '' },
  });

  const onSubmit = async ({ name, email, password }) => {
    setFormError('');
    try {
      const user = await registerAccount({ name, email, password });
      toast.success(`Welcome, ${user.name}!`);
    } catch (error) {
      if (error?.response?.status === 409) {
        setError('email', { type: 'server', message: getErrorMessage(error) });
      } else if (!applyFieldErrors(error, setError, ['name', 'email', 'password'])) {
        setFormError(getErrorMessage(error));
      }
    }
  };

  const field = (name) => ({
    id: name,
    invalid: Boolean(errors[name]),
    'aria-describedby': errors[name] ? `${name}-error` : undefined,
    ...register(name),
  });

  return (
    <AuthLayout
      title="Create your account"
      subtitle="New accounts start as members. An admin can change your role."
      footer={
        <>
          Already have an account?{' '}
          <Link
            to={paths.login()}
            state={location.state}
            className="font-medium text-blue-600 hover:text-blue-700"
          >
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <FormAlert message={formError} />

        <FormField label="Full name" htmlFor="name" error={errors.name?.message} required>
          <Input autoComplete="name" autoFocus {...field('name')} />
        </FormField>

        <FormField label="Email" htmlFor="email" error={errors.email?.message} required>
          <Input type="email" autoComplete="email" inputMode="email" {...field('email')} />
        </FormField>

        <FormField
          label="Password"
          htmlFor="password"
          error={errors.password?.message}
          hint="8–64 characters, at least one letter and one number."
          required
        >
          <PasswordInput autoComplete="new-password" {...field('password')} />
        </FormField>

        <FormField
          label="Confirm password"
          htmlFor="confirmPassword"
          error={errors.confirmPassword?.message}
          required
        >
          <PasswordInput autoComplete="new-password" {...field('confirmPassword')} />
        </FormField>

        <Button type="submit" fullWidth loading={isSubmitting}>
          {isSubmitting ? 'Creating account…' : 'Create account'}
        </Button>
      </form>
    </AuthLayout>
  );
}
