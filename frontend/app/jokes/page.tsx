'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function JokesRedirect() {
  const router = useRouter();

  useEffect(() => {
    // Redirect to trending memes page
    router.replace('/memes/trending');
  }, [router]);

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
        <p className="text-gray-600">Redirecting to trending memes...</p>
      </div>
    </div>
  );
}
