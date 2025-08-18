import Link from 'next/link';

export default function TermsAndConditionsPage() {
  return (
    <div className="py-12">
      <div className="container mx-auto px-4 max-w-4xl">
        <div className="bg-white rounded-lg shadow-md p-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-6">
            Terms and Conditions
          </h1>
          
          <div className="prose prose-gray max-w-none">
            <p className="text-gray-600 mb-6">
              Last updated: {new Date().toLocaleDateString()}
            </p>
            
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">
                Acceptance of Terms
              </h2>
              <p className="text-gray-700 mb-4">
                By accessing and using this website, you accept and agree to be bound by the terms and 
                provision of this agreement. If you do not agree to abide by the above, please do not 
                use this service.
              </p>
            </section>
            
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">
                Use License
              </h2>
              <p className="text-gray-700 mb-4">
                Permission is granted to temporarily download one copy of the materials (information or 
                software) on our website for personal, non-commercial transitory viewing only.
              </p>
              <p className="text-gray-700 mb-4">
                This is the grant of a license, not a transfer of title, and under this license you may not:
              </p>
              <ul className="list-disc list-inside text-gray-700 space-y-2 ml-4">
                <li>Modify or copy the materials</li>
                <li>Use the materials for any commercial purpose or for any public display</li>
                <li>Attempt to reverse engineer any software contained on the website</li>
                <li>Remove any copyright or other proprietary notations from the materials</li>
              </ul>
            </section>
            
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">
                User Content
              </h2>
              <p className="text-gray-700 mb-4">
                Users may upload, post, and share content on our platform. By uploading content, you 
                grant us a worldwide, non-exclusive, royalty-free license to use, reproduce, modify, 
                and distribute your content.
              </p>
              <p className="text-gray-700 mb-4">
                You are responsible for ensuring that your content does not violate any laws or rights 
                of others, including copyright, trademark, and privacy rights.
              </p>
            </section>
            
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">
                Privacy Policy
              </h2>
              <p className="text-gray-700 mb-4">
                Your privacy is important to us. Please review our{' '}
                <Link href="/terms_and_condtions/privacy" className="text-blue-600 hover:text-blue-800">
                  Privacy Policy
                </Link>
                , which also governs your use of the website, to understand our practices.
              </p>
            </section>
            
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">
                Disclaimer
              </h2>
              <p className="text-gray-700 mb-4">
                The materials on our website are provided on an &apos;as is&apos; basis. We make no 
                warranties, expressed or implied, and hereby disclaim and negate all other warranties 
                including without limitation, implied warranties or conditions of merchantability, 
                fitness for a particular purpose, or non-infringement of intellectual property or 
                other violation of rights.
              </p>
            </section>
            
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">
                Limitations
              </h2>
              <p className="text-gray-700 mb-4">
                In no event shall we or our suppliers be liable for any damages (including, without 
                limitation, damages for loss of data or profit, or due to business interruption) 
                arising out of the use or inability to use the materials on our website.
              </p>
            </section>
            
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">
                Contact Information
              </h2>
              <p className="text-gray-700">
                If you have any questions about these Terms and Conditions, please contact us at{' '}
                <a href="mailto:legal@memeswebapp.com" className="text-blue-600 hover:text-blue-800">
                  legal@memeswebapp.com
                </a>
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
