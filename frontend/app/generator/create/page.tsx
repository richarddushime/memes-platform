'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/app/lib/auth-provider';
import { apiClient } from '@/app/lib/api';
import MemeUpload from '@/app/ui/memes/meme-upload';
import Navbar from '@/app/ui/navbar';
import Footer from '@/app/ui/footer';
import LoadingSpinner from '@/app/ui/common/loading-spinner';
import { 
  CodeBracketIcon, 
  CloudArrowUpIcon, 
  ArrowLeftIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline';

type ContributionType = 'github' | 'upload' | null;

interface GitHubSubmission {
  repository_url: string;
  description: string;
  contact_email?: string;
}

export default function CreatePage() {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const [contributionType, setContributionType] = useState<ContributionType>(null);
  const [githubSubmission, setGitHubSubmission] = useState<GitHubSubmission>({
    repository_url: '',
    description: '',
    contact_email: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [error, setError] = useState('');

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

  const handleGitHubSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError('');

    try {
      await apiClient.submitGitHubRepository(githubSubmission);
      setSubmitSuccess(true);
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to submit repository. Please try again.';
      setError(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setGitHubSubmission(prev => ({ ...prev, [name]: value }));
    if (error) setError('');
  };

  const handleContributionTypeSelect = (type: 'github' | 'upload') => {
    setContributionType(type);
  };

  const resetForm = () => {
    setContributionType(null);
    setGitHubSubmission({
      repository_url: '',
      description: '',
      contact_email: '',
    });
    setError('');
    setSubmitSuccess(false);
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

  // Success state for GitHub submission
  if (submitSuccess) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col">
        <Navbar />
        <main className="flex-1 container mx-auto px-4 py-8">
          <div className="max-w-2xl mx-auto text-center">
            <div className="bg-white rounded-lg shadow-sm p-8">
              <CheckCircleIcon className="w-16 h-16 text-green-500 mx-auto mb-4" />
              <h1 className="text-2xl font-bold text-gray-900 mb-4">
                Submission Received!
              </h1>
              <p className="text-gray-600 mb-6">
                Thank you for your contribution! Your GitHub repository has been submitted for review. 
                Our admin team will review it and get back to you soon.
              </p>
              <div className="space-y-3">
                <button
                  onClick={resetForm}
                  className="w-full bg-indigo-600 text-white px-6 py-3 rounded-md font-medium hover:bg-indigo-700 transition-colors"
                >
                  Submit Another Repository
                </button>
                <button
                  onClick={() => router.push('/memes')}
                  className="w-full bg-gray-100 text-gray-700 px-6 py-3 rounded-md font-medium hover:bg-gray-200 transition-colors"
                >
                  Back to Browse Memes
                </button>
              </div>
            </div>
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
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <button
              onClick={() => router.back()}
              className="inline-flex items-center space-x-2 text-gray-600 hover:text-gray-900 transition-colors mb-4"
            >
              <ArrowLeftIcon className="w-4 h-4" />
              <span>Back</span>
            </button>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Create Your Meme</h1>
            <p className="text-gray-600">
              Choose how you'd like to contribute to our meme collection
            </p>
          </div>

          {/* Contribution Type Selection */}
          {!contributionType && (
            <div className="grid md:grid-cols-2 gap-6 mb-8">
              <button
                onClick={() => handleContributionTypeSelect('github')}
                className="bg-white rounded-lg shadow-sm p-6 border-2 border-gray-200 hover:border-indigo-300 hover:shadow-md transition-all duration-200 text-left group"
              >
                <div className="flex items-center space-x-3 mb-4">
                  <div className="w-12 h-12 bg-indigo-100 rounded-lg flex items-center justify-center group-hover:bg-indigo-200 transition-colors">
                    <CodeBracketIcon className="w-6 h-6 text-indigo-600" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900">GitHub Repository</h3>
                </div>
                <p className="text-gray-600 mb-4">
                  Suggest a GitHub repository containing memes. Our team will review and integrate it into our collection.
                </p>
                <div className="text-sm text-gray-500">
                  <p>• Repository will be reviewed by admin</p>
                  <p>• Must contain meme images</p>
                  <p>• Public repositories only</p>
                </div>
              </button>

              <button
                onClick={() => handleContributionTypeSelect('upload')}
                className="bg-white rounded-lg shadow-sm p-6 border-2 border-gray-200 hover:border-green-300 hover:shadow-md transition-all duration-200 text-left group"
              >
                <div className="flex items-center space-x-3 mb-4">
                  <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center group-hover:bg-green-200 transition-colors">
                    <CloudArrowUpIcon className="w-6 h-6 text-green-600" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900">Upload Memes</h3>
                </div>
                <p className="text-gray-600 mb-4">
                  Upload your own memes directly to our platform. Create and share your memes with the community.
                </p>
                <div className="text-sm text-gray-500">
                  <p>• Upload individual memes</p>
                  <p>• Add text overlays</p>
                  <p>• Share with community</p>
                </div>
              </button>
            </div>
          )}

          {/* GitHub Repository Form */}
          {contributionType === 'github' && (
            <div className="bg-white rounded-lg shadow-sm p-6 max-w-2xl mx-auto">
              <div className="flex items-center space-x-3 mb-6">
                <CodeBracketIcon className="w-6 h-6 text-indigo-600" />
                <h2 className="text-xl font-semibold text-gray-900">Submit GitHub Repository</h2>
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md mb-6 flex items-center space-x-2">
                  <ExclamationTriangleIcon className="w-5 h-5" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleGitHubSubmit} className="space-y-6">
                <div>
                  <label htmlFor="repository_url" className="block text-sm font-medium text-gray-700 mb-2">
                    GitHub Repository URL *
                  </label>
                  <input
                    type="url"
                    id="repository_url"
                    name="repository_url"
                    required
                    value={githubSubmission.repository_url}
                    onChange={handleInputChange}
                    placeholder="https://github.com/username/repository-name"
                    className="w-full px-4 py-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 placeholder-gray-500"
                  />
                  <div className="text-sm text-gray-500 mt-1 space-y-1">
                    <p>Must be a public repository containing meme images</p>
                    <p><strong>Supported formats:</strong></p>
                    <ul className="list-disc list-inside ml-2 space-y-1">
                      <li>Repository root: <code className="bg-gray-100 px-1 rounded">https://github.com/username/repo</code></li>
                      <li>Subdirectory: <code className="bg-gray-100 px-1 rounded">https://github.com/username/repo/tree/main/images</code></li>
                      <li>File path: <code className="bg-gray-100 px-1 rounded">https://github.com/username/repo/blob/main/images/file.jpg</code></li>
                    </ul>
                    <p className="text-indigo-600 font-medium">💡 Tip: For best results, link directly to the folder containing your meme images!</p>
                  </div>
                </div>

                <div>
                  <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-2">
                    Description *
                  </label>
                  <textarea
                    id="description"
                    name="description"
                    required
                    value={githubSubmission.description}
                    onChange={handleInputChange}
                    placeholder="Describe the memes in this repository..."
                    rows={4}
                    className="w-full px-4 py-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 placeholder-gray-500"
                  />
                </div>

                <div>
                  <label htmlFor="contact_email" className="block text-sm font-medium text-gray-700 mb-2">
                    Contact Email (Optional)
                  </label>
                  <input
                    type="email"
                    id="contact_email"
                    name="contact_email"
                    value={githubSubmission.contact_email}
                    onChange={handleInputChange}
                    placeholder="your-email@example.com"
                    className="w-full px-4 py-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 placeholder-gray-500"
                  />
                  <p className="text-sm text-gray-500 mt-1">
                    We'll notify you when your repository is reviewed
                  </p>
                </div>

                <div className="flex space-x-4">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex-1 bg-indigo-600 text-white px-6 py-3 rounded-md font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    {isSubmitting ? 'Submitting...' : 'Submit Repository'}
                  </button>
                  <button
                    type="button"
                    onClick={resetForm}
                    className="px-6 py-3 border border-gray-300 text-gray-700 rounded-md font-medium hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Upload Memes */}
          {contributionType === 'upload' && (
            <div>
              <div className="text-center mb-8">
                <h2 className="text-2xl font-bold text-gray-900 mb-4">Upload Your Meme</h2>
                <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                  Upload an image or choose from our templates to create the next viral meme!
                </p>
              </div>

              <MemeUpload
                onSuccess={handleSuccess}
                onCancel={handleCancel}
              />
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}