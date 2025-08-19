'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/app/lib/auth-provider';
import MemeUpload from '@/app/ui/memes/meme-upload';
import Navbar from '@/app/ui/navbar';
import Footer from '@/app/ui/footer';
import LoadingSpinner from '@/app/ui/common/loading-spinner';

export default function CreatePage() {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/');
    }
  }, [isAuthenticated, isLoading, router]);

  const handleSuccess = (memeId: string) => {
    console.log('Success handler called with memeId:', memeId);
    if (memeId && memeId !== 'undefined') {
      router.push(`/memes/${memeId}`);
    } else {
      console.error('Invalid meme ID received:', memeId);
      // Redirect to memes page instead
      router.push('/memes');
    }
  };

  const handleCancel = () => {
    router.back();
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col">
        <Navbar />
        <main className="flex-1 flex items-center justify-center">
          <LoadingSpinner size="large" />
        </main>
        <Footer />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col">
        <Navbar />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Authentication Required</h1>
            <p className="text-gray-600">Please log in to create memes.</p>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar />

      <main className="flex-1 container mx-auto px-4 py-8">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Create Your Meme</h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Upload an image or choose from our templates to create the next viral meme!
          </p>
        </div>

        <MemeUpload
          onSuccess={handleSuccess}
          onCancel={handleCancel}
        />
      </main>

      <Footer />
    </div>
  );
}