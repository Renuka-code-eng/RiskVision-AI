import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import { Button, Card, EmptyState } from '@/components/common';

export function NotFoundPage() {
  return (
    <div className="py-12">
      <Card className="max-w-lg mx-auto">
        <EmptyState
          icon={<Compass className="h-6 w-6 text-[#2563EB]" />}
          title="Page not found"
          description="The requested RiskVision AI route does not exist. Return to the Financial Intelligence Dashboard or choose a module from the sidebar."
          action={
            <Button asChild size="sm" leftIcon={<ArrowLeft className="h-3.5 w-3.5" />}>
              <Link to="/">Back to Dashboard</Link>
            </Button>
          }
        />
      </Card>
    </div>
  );
}
