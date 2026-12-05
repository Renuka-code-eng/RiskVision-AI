import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { Lock, Mail, User } from 'lucide-react';
import { Badge, Button } from '@/components/common';
import { useAppContext } from '@/contexts/AppContext';
import { useAuth } from '@/contexts/AuthContext';

const registerSchema = z
  .object({
    fullName: z.string().min(2, 'Full name is required'),
    email: z.string().email('Enter a valid email address'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

export function RegisterPage() {
  const { addToast } = useAppContext();
  const { signUp } = useAuth();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { fullName: '', email: '', password: '', confirmPassword: '' },
  });

  const onSubmit = async (values: RegisterFormValues) => {
    try {
      const { emailConfirmationRequired } = await signUp(
        values.email,
        values.password,
        values.fullName
      );
      addToast({
        title: emailConfirmationRequired ? 'Confirm your email' : 'Account created',
        description: emailConfirmationRequired
          ? `Verification link sent to ${values.email}.`
          : `Welcome to RiskVision AI, ${values.fullName}!`,
        variant: 'success',
      });
      navigate(emailConfirmationRequired ? '/login' : '/');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to create account';
      setError('root', { message: msg });
      addToast({ title: 'Registration failed', description: msg, variant: 'error' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <Badge variant="primary">Supabase Auth Connected</Badge>
        <h1 className="text-2xl font-bold tracking-tight text-[#172033]">
          Create Analyst Account
        </h1>
        <p className="text-sm text-[#64748B]">
          Set up your RiskVision AI credentials for multi-market and portfolio risk analysis.
        </p>
      </div>

      {errors.root && (
        <div className="rounded-[10px] border border-[#DC2626]/25 bg-[#DC2626]/5 px-3.5 py-2.5 text-xs text-[#DC2626]">
          {errors.root.message}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div className="space-y-1.5">
          <label htmlFor="reg-name" className="block text-xs font-semibold text-[#172033]">
            Full Name
          </label>
          <div className="relative">
            <User className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#94A3B8]" />
            <input
              id="reg-name"
              type="text"
              placeholder="Aarav Sharma"
              {...register('fullName')}
              className="h-10 w-full rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] pl-9 pr-3 text-sm text-[#172033] focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
            />
          </div>
          {errors.fullName && <p className="text-xs text-[#DC2626]">{errors.fullName.message}</p>}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="reg-email" className="block text-xs font-semibold text-[#172033]">
            Email Address
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#94A3B8]" />
            <input
              id="reg-email"
              type="email"
              placeholder="analyst@firm.com"
              {...register('email')}
              className="h-10 w-full rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] pl-9 pr-3 text-sm text-[#172033] focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
            />
          </div>
          {errors.email && <p className="text-xs text-[#DC2626]">{errors.email.message}</p>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label htmlFor="reg-password" className="block text-xs font-semibold text-[#172033]">
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#94A3B8]" />
              <input
                id="reg-password"
                type="password"
                placeholder="Min 8 chars"
                {...register('password')}
                className="h-10 w-full rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] pl-9 pr-3 text-sm text-[#172033] focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
              />
            </div>
            {errors.password && <p className="text-xs text-[#DC2626]">{errors.password.message}</p>}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reg-confirm" className="block text-xs font-semibold text-[#172033]">
              Confirm Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#94A3B8]" />
              <input
                id="reg-confirm"
                type="password"
                placeholder="Repeat password"
                {...register('confirmPassword')}
                className="h-10 w-full rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] pl-9 pr-3 text-sm text-[#172033] focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
              />
            </div>
            {errors.confirmPassword && (
              <p className="text-xs text-[#DC2626]">{errors.confirmPassword.message}</p>
            )}
          </div>
        </div>

        <Button type="submit" className="w-full" isLoading={isSubmitting}>
          Create Account
        </Button>
      </form>

      <p className="text-center text-xs text-[#64748B]">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-[#2563EB] hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
