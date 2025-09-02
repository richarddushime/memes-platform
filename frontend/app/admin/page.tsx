import { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Admin Dashboard - Laugh-It-Out',
  description: 'Admin dashboard for managing the Laugh-It-Out platform',
};

export default function AdminPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-600 via-pink-600 to-orange-500">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-white mb-4">
              Admin Dashboard
            </h1>
            <p className="text-white/80 text-lg">
              Manage your Laugh-It-Out platform
            </p>
          </div>

          {/* Admin Actions */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* User Management */}
            <div className="bg-white rounded-lg shadow-lg p-6">
              <h3 className="text-xl font-semibold text-gray-800 mb-4">
                User Management
              </h3>
              <p className="text-gray-600 mb-4">
                Manage users, view profiles, and handle user-related issues.
              </p>
              <Link
                href="/users"
                className="inline-block bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition-colors"
              >
                Manage Users
              </Link>
            </div>

            {/* Content Management */}
            <div className="bg-white rounded-lg shadow-lg p-6">
              <h3 className="text-xl font-semibold text-gray-800 mb-4">
                Content Management
              </h3>
              <p className="text-gray-600 mb-4">
                Review and manage memes, moderate content, and handle reports.
              </p>
              <Link
                href="/memes"
                className="inline-block bg-pink-600 text-white px-4 py-2 rounded-lg hover:bg-pink-700 transition-colors"
              >
                Manage Content
              </Link>
            </div>

            {/* GitHub Submissions */}
            <div className="bg-white rounded-lg shadow-lg p-6">
              <h3 className="text-xl font-semibold text-gray-800 mb-4">
                GitHub Submissions
              </h3>
              <p className="text-gray-600 mb-4">
                Review and manage GitHub repository submissions for integration.
              </p>
              <Link
                href="/admin/github-submissions"
                className="inline-block bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
              >
                Review Submissions
              </Link>
            </div>

            {/* Django Admin */}
            <div className="bg-white rounded-lg shadow-lg p-6">
              <h3 className="text-xl font-semibold text-gray-800 mb-4">
                Django Admin
              </h3>
              <p className="text-gray-600 mb-4">
                Access the full Django admin panel for advanced database management.
              </p>
              <a
                href="https://laugh-it-out-memes.up.railway.app/admin/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors"
              >
                Django Admin
              </a>
            </div>

            {/* Platform Settings */}
            <div className="bg-white rounded-lg shadow-lg p-6">
              <h3 className="text-xl font-semibold text-gray-800 mb-4">
                Platform Settings
              </h3>
              <p className="text-gray-600 mb-4">
                Configure platform settings, manage features, and update configurations.
              </p>
              <button className="bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition-colors">
                Manage Settings
              </button>
            </div>

            {/* Back to Home */}
            <div className="bg-white rounded-lg shadow-lg p-6">
              <h3 className="text-xl font-semibold text-gray-800 mb-4">
                Back to Platform
              </h3>
              <p className="text-gray-600 mb-4">
                Return to the main platform to view content and user experience.
              </p>
              <Link
                href="/"
                className="inline-block bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors"
              >
                Go to Platform
              </Link>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="mt-8 bg-white rounded-lg shadow-lg p-6">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">
              Platform Overview
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600">✓</div>
                <div className="text-gray-600">Backend Running</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-pink-600">✓</div>
                <div className="text-gray-600">Frontend Deployed</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-600">✓</div>
                <div className="text-gray-600">Database Active</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">✓</div>
                <div className="text-gray-600">System Healthy</div>
              </div>
            </div>
          </div>

          {/* System Status */}
          <div className="mt-8 bg-white rounded-lg shadow-lg p-6">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">
              System Status
            </h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Backend API:</span>
                <span className="text-green-600 font-medium">Online</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Database:</span>
                <span className="text-green-600 font-medium">Connected</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Frontend:</span>
                <span className="text-green-600 font-medium">Deployed</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Last Updated:</span>
                <span className="text-gray-800 font-medium">
                  {new Date().toLocaleDateString()}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
