import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { z } from 'zod';
import { Mail } from 'lucide-react';
import { Badge, Button } from '@/components/common';
import { useAppContext } from '@/contexts/AppContext';
import { useAuth } from '@/contexts/AuthContext';

const forgotSchema = z.object({
  email: z.string().email('Enter a valid email address'),
});

type ForgotValues = z.infer<typeof forgotSchema>;

export function ForgotPasswordPage() {
  const { addToast } = useAppContext();
  const { requestPasswordReset } = useAuth();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ForgotValues>({
    resolver: zodResolver(forgotSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = async (values: ForgotValues) => {
    try {
      await requestPasswordReset(values.email);
      addToast({
        title: 'Reset email sent',
        description: `If an account exists for ${values.email}, recovery instructions were sent.`,
        variant: 'success',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to send reset link';
      setError('root', { message: msg });
      addToast({ title: 'Reset failed', description: msg, variant: 'error' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <Badge variant="primary">Supabase Auth Connected</Badge>
        <h1 className="text-2xl font-bold tracking-tight text-[#172033]">Reset Password</h1>
        <p className="text-sm text-[#64748B]">
          Enter your registered email address and we will send recovery instructions.
        </p>
      </div>

      {errors.root && (
        <div className="rounded-[10px] border border-[#DC2626]/25 bg-[#DC2626]/5 px-3.5 py-2.5 text-xs text-[#DC2626]">
          {errors.root.message}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div className="space-y-1.5">
          <label htmlFor="forgot-email" className="block text-xs font-semibold text-[#172033]">
            Email Address
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#94A3B8]" />
            <input
              id="forgot-email"
              type="email"
              placeholder="analyst@firm.com"
              {...register('email')}
              className="h-10 w-full rounded-[10px] border border-[#E5EAF1] bg-[#F7F9FC] pl-9 pr-3 text-sm text-[#172033] focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
            />
          </div>
          {errors.email && <p className="text-xs text-[#DC2626]">{errors.email.message}</p>}
        </div>

        <Button type="submit" className="w-full" isLoading={isSubmitting}>
          Send Reset Link
        </Button>
      </form>

      <p className="text-center text-xs text-[#64748B]">
        Remembered your credentials?{' '}
        <Link to="/login" className="font-semibold text-[#2563EB] hover:underline">
          Back to Sign In
        </Link>
      </p>
    </div>
  );
}
