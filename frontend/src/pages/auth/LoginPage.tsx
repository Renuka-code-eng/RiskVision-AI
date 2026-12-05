import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { Lock, Mail } from 'lucide-react';
import { Badge, Button } from '@/components/common';
import { useAppContext } from '@/contexts/AppContext';
import { useAuth } from '@/contexts/AuthContext';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export function LoginPage() {
  const { addToast } = useAppContext();
  const { signIn } = useAuth();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values: LoginFormValues) => {
    try {
      await signIn(values.email, values.password);
      addToast({
        title: 'Signed in successfully',
        description: `Welcome back, ${values.email}`,
        variant: 'success',
      });
      navigate('/');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in';
      setError('root', { message: msg });
      addToast({ title: 'Sign in failed', description: msg, variant: 'error' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <Badge variant="primary">Supabase Auth Connected</Badge>
        <h1 className="text-2xl font-bold tracking-tight text-[#172033]">Welcome Back</h1>
        <p className="text-sm text-[#64748B]">
          Sign in to access your RiskVision AI research workspace and portfolios.
        </p>
      </div>

      {errors.root && (
        <div className="rounded-[10px] border border-[#DC2626]/25 bg-[#DC2626]/5 px-3.5 py-2.5 text-xs text-[#DC2626]">
          {errors.root.message}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div className="space-y-1.5">
          <label htmlFor="login-email" className="block text-xs font-semibold text-[#172033]">
            Email Address
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#94A3B8]" />
            <input
              id="login-email"
              type="email"
              placeholder="analyst@firm.com"
              {...register('email')}
              className="h-10 w-full rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] pl-9 pr-3 text-sm text-[#172033] focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
            />
          </div>
          {errors.email && <p className="text-xs text-[#DC2626]">{errors.email.message}</p>}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="login-password" className="block text-xs font-semibold text-[#172033]">
              Password
            </label>
            <Link to="/forgot-password" className="text-xs font-medium text-[#2563EB] hover:underline">
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#94A3B8]" />
            <input
              id="login-password"
              type="password"
              placeholder="••••••••"
              {...register('password')}
              className="h-10 w-full rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] pl-9 pr-3 text-sm text-[#172033] focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
            />
          </div>
          {errors.password && <p className="text-xs text-[#DC2626]">{errors.password.message}</p>}
        </div>

        <Button type="submit" className="w-full" isLoading={isSubmitting}>
          Sign In
        </Button>
      </form>

      <p className="text-center text-xs text-[#64748B]">
        New to RiskVision AI?{' '}
        <Link to="/register" className="font-semibold text-[#2563EB] hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}
