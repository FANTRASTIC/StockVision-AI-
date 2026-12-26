import { Suspense } from 'react';
import { Practice } from '@/components/practice';

export default function PracticePage() {
  return (
    <Suspense>
      <Practice />
    </Suspense>
  );
}
