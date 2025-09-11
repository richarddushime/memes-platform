'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { apiClient } from '@/app/lib/api';
import { useAuth } from '@/app/lib/auth-provider';
import Navbar from '@/app/ui/navbar';
import Footer from '@/app/ui/footer';
import { 
  CodeBracketIcon, 
  CloudArrowUpIcon, 
  ArrowLeftIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  LockClosedIcon
} from '@heroicons/react/24/outline';

type ContributionType = 'github' | 'upload' | null;

interface GitHubSubmission {
  repository_url: string;
  description: string;
  contact_email?: string;
}

export default function ContributePage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [contributionType, setContributionType] = useState<ContributionType>(null);
  const [githubSubmission, setGitHubSubmission] = useState<GitHubSubmission>({
    repository_url: '',
    description: '',
    contact_email: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [error, setError] = useState('');
  const [pendingAction, setPendingAction] = useState<'github' | 'upload' | null>(null);

  const handleGitHubSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError('');

    try {
      // Submit to your API endpoint for GitHub repository submissions
      await apiClient.submitGitHubRepository(githubSubmission);
      setSubmitSuccess(true);
    } catch (error: unknown) {
      let errorMessage = 'Failed to submit repository. Please try again.';
      
      // Handle specific error cases
      if (error && typeof error === 'object' && 'status' in error && error.status === 409) {
        errorMessage = (error as any).message || 'This repository has already been submitted for review.';
      } else if (error && typeof error === 'object' && 'message' in error) {
        errorMessage = (error as any).message;
      }
      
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

  const handleUploadRedirect = () => {
    router.push('/generator/create');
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
    setPendingAction(null);
  };

  // Handle contribution type selection with authentication check
  const handleContributionTypeSelect = (type: 'github' | 'upload') => {
    if (!isAuthenticated) {
      setPendingAction(type);
      // Store the intended action in sessionStorage
      sessionStorage.setItem('pendingContributionAction', type);
      router.push('/users/login?redirect=/contribute');
      return;
    }
    
    setContributionType(type);
    if (type === 'upload') {
      handleUploadRedirect();
    }
  };

  // Check for pending action after authentication
  useEffect(() => {
    if (isAuthenticated && !authLoading && pendingAction) {
      setContributionType(pendingAction);
      setPendingAction(null);
      sessionStorage.removeItem('pendingContributionAction');
    }
  }, [isAuthenticated, authLoading, pendingAction]);

  // Check for pending action from sessionStorage on page load
  useEffect(() => {
    if (isAuthenticated && !authLoading) {
      const storedAction = sessionStorage.getItem('pendingContributionAction');
      if (storedAction && (storedAction === 'github' || storedAction === 'upload')) {
        setContributionType(storedAction as 'github' | 'upload');
        sessionStorage.removeItem('pendingContributionAction');
      }
    }
  }, [isAuthenticated, authLoading]);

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
                <Link
                  href="/memes"
                  className="block w-full bg-gray-100 text-gray-700 px-6 py-3 rounded-md font-medium hover:bg-gray-200 transition-colors"
                >
                  Back to Browse Memes
                </Link>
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
            <Link
              href="/memes"
              className="inline-flex items-center space-x-2 text-gray-600 hover:text-gray-900 transition-colors mb-4"
            >
              <ArrowLeftIcon className="w-4 h-4" />
              <span>Back to Browse Memes</span>
            </Link>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Contribute to Our Meme Collection</h1>
            <p className="text-gray-600">
              Help us grow our meme collection by contributing your own memes or suggesting GitHub repositories
            </p>
          </div>

          {/* Loading State */}
          {authLoading && (
            <div className="flex justify-center items-center py-12">
              <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
            </div>
          )}

          {/* Authentication Required Message */}
          {!authLoading && !isAuthenticated && (
            <div className="bg-white rounded-lg shadow-sm p-8 max-w-2xl mx-auto text-center">
              <div className="flex items-center justify-center space-x-3 mb-6">
                <LockClosedIcon className="w-12 h-12 text-gray-400" />
                <h2 className="text-2xl font-semibold text-gray-900">Authentication Required</h2>
              </div>
              <p className="text-gray-600 mb-8">
                You need to be logged in to contribute to our meme collection. Please sign in or create an account to continue.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link
                  href="/users/login?redirect=/contribute"
                  className="bg-indigo-600 text-white px-6 py-3 rounded-md font-medium hover:bg-indigo-700 transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  href="/users/signup?redirect=/contribute"
                  className="bg-green-600 text-white px-6 py-3 rounded-md font-medium hover:bg-green-700 transition-colors"
                >
                  Create Account
                </Link>
              </div>
            </div>
          )}

          {/* Contribution Type Selection */}
          {!authLoading && isAuthenticated && !contributionType && (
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
                    rows={4}
                    value={githubSubmission.description}
                    onChange={handleInputChange}
                    placeholder="Describe the repository and what kind of memes it contains..."
                    className="w-full px-4 py-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 resize-none text-gray-900 placeholder-gray-500"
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
                    We&apos;ll notify you when your repository is reviewed
                  </p>
                </div>

                <div className="flex space-x-4">
                  <button
                    type="button"
                    onClick={() => setContributionType(null)}
                    className="flex-1 bg-gray-100 text-gray-700 px-6 py-3 rounded-md font-medium hover:bg-gray-200 transition-colors"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex-1 bg-indigo-600 text-white px-6 py-3 rounded-md font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    {isSubmitting ? (
                      <div className="flex items-center justify-center space-x-2">
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        <span>Submitting...</span>
                      </div>
                    ) : (
                      'Submit Repository'
                    )}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Upload Redirect */}
          {contributionType === 'upload' && (
            <div className="bg-white rounded-lg shadow-sm p-6 max-w-2xl mx-auto text-center">
              <div className="flex items-center justify-center space-x-3 mb-6">
                <CloudArrowUpIcon className="w-6 h-6 text-green-600" />
                <h2 className="text-xl font-semibold text-gray-900">Upload Your Memes</h2>
              </div>
              
              <p className="text-gray-600 mb-6">
                Ready to create and upload your memes? You&apos;ll be redirected to our meme creation tool where you can upload images and add text overlays.
              </p>

              <div className="flex space-x-4">
                <button
                  onClick={() => setContributionType(null)}
                  className="flex-1 bg-gray-100 text-gray-700 px-6 py-3 rounded-md font-medium hover:bg-gray-200 transition-colors"
                >
                  Back
                </button>
                <button
                  onClick={handleUploadRedirect}
                  className="flex-1 bg-green-600 text-white px-6 py-3 rounded-md font-medium hover:bg-green-700 transition-colors"
                >
                  Go to Upload
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
