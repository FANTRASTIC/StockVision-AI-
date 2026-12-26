import { Suspense } from 'react';
import { Skeleton } from '@/components/motion';
import { Practice } from '@/components/practice';

export default function PracticePage() {
  return (
    <Suspense fallback={<Skeleton className="mt-6 h-[70svh] w-full" />}>
      <Practice />
    </Suspense>
  );
}
