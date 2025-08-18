import Navbar from '@/app/ui/navbar';
import Footer from '@/app/ui/footer';

export default function CookiePolicyPage() {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar />
      
      <main className="flex-1 py-12">
        <div className="container mx-auto px-4 max-w-4xl">
          <div className="bg-white rounded-lg shadow-md p-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-6">
              About us
            </h1>
            
            <div className="prose prose-gray max-w-none">
              <p className="text-gray-600 mb-6">
                Last updated: {new Date().toLocaleDateString()}
              </p>
              
              <section className="mb-8">
                <h2 className="text-2xl font-semibold text-gray-900 mb-4">
                  Who are we ?
                </h2>
                <p className="text-gray-700 mb-4">
                  We are a team of meme enthusiasts dedicated to creating a platform where users can
                  create, share, and discover memes. Our mission is to bring laughter and joy to people
                  around the world through the power of humor.
                </p>
              </section>
            
              <section className="mb-8">
                <h2 className="text-2xl font-semibold text-gray-900 mb-4">
                  Contact Us
                </h2>
                <p className="text-gray-700">
                  If you have any questions about our Cookie Policy, please contact us at{' '}
                  <a href="mailto:privacy@memeswebapp.com" className="text-blue-600 hover:text-blue-800">
                    privacy@laughitoutapp.com
                  </a>
                </p>
              </section>
            </div>
          </div>
        </div>
      </main>
      
      <Footer />
    </div>
  );
}
