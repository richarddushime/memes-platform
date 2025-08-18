export default function TermsPage() {
  return (
    <div className="py-12">
      <div className="container mx-auto px-4 max-w-4xl">
        <div className="bg-white rounded-lg shadow-md p-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-6">
            Terms of Service
          </h1>
          
          <div className="prose prose-gray max-w-none">
            <p className="text-gray-600 mb-6">
              Last updated: {new Date().toLocaleDateString()}
            </p>
            
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">
                1. Acceptance of Terms
              </h2>
              <p className="text-gray-700 mb-4">
                By accessing and using this website, you accept and agree to be bound by the terms and 
                provision of this agreement. If you do not agree to abide by the above, please do not 
                use this service.
              </p>
            </section>
            
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">
                2. Description of Service
              </h2>
              <p className="text-gray-700 mb-4">
                We provide a platform for users to create, share, and discover memes. Our service 
                includes content hosting, user interaction features, and community tools.
              </p>
            </section>
            
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">
                3. User Accounts
              </h2>
              <p className="text-gray-700 mb-4">
                To access certain features of our service, you must create an account. You are 
                responsible for maintaining the confidentiality of your account information and for 
                all activities that occur under your account.
              </p>
            </section>
            
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">
                4. User Content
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
                5. Prohibited Activities
              </h2>
              <p className="text-gray-700 mb-4">
                You agree not to:
              </p>
              <ul className="list-disc list-inside text-gray-700 space-y-2 ml-4">
                <li>Upload content that is illegal, harmful, threatening, abusive, or defamatory</li>
                <li>Impersonate any person or entity</li>
                <li>Interfere with or disrupt the service</li>
                <li>Attempt to gain unauthorized access to our systems</li>
                <li>Use the service for commercial purposes without permission</li>
              </ul>
            </section>
            
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">
                6. Intellectual Property
              </h2>
              <p className="text-gray-700 mb-4">
                The service and its original content, features, and functionality are owned by us and 
                are protected by international copyright, trademark, patent, trade secret, and other 
                intellectual property laws.
              </p>
            </section>
            
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">
                7. Termination
              </h2>
              <p className="text-gray-700 mb-4">
                We may terminate or suspend your account and access to the service immediately, without 
                prior notice, for any reason, including breach of these Terms of Service.
              </p>
            </section>
            
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">
                8. Limitation of Liability
              </h2>
              <p className="text-gray-700 mb-4">
                In no event shall we be liable for any indirect, incidental, special, consequential, 
                or punitive damages, including without limitation, loss of profits, data, use, goodwill, 
                or other intangible losses.
              </p>
            </section>
            
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">
                9. Changes to Terms
              </h2>
              <p className="text-gray-700 mb-4">
                We reserve the right to modify or replace these Terms of Service at any time. If a 
                revision is material, we will provide at least 30 days notice prior to any new terms 
                taking effect.
              </p>
            </section>
            
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">
                10. Contact Information
              </h2>
              <p className="text-gray-700">
                If you have any questions about these Terms of Service, please contact us at{' '}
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
