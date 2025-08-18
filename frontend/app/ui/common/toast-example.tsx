'use client';

import { useToastHelpers } from './toast';

export default function ToastExample() {
  const { success, error, warning, info } = useToastHelpers();

  return (
    <div className="p-6 space-y-4">
      <h2 className="text-2xl font-bold">Toast Notification Examples</h2>
      <div className="flex flex-wrap gap-4">
        <button
          onClick={() => success('Success!', 'Your action was completed successfully.')}
          className="btn btn-primary"
        >
          Show Success Toast
        </button>
        
        <button
          onClick={() => error('Error!', 'Something went wrong. Please try again.')}
          className="btn btn-destructive"
        >
          Show Error Toast
        </button>
        
        <button
          onClick={() => warning('Warning!', 'Please review your input before proceeding.')}
          className="btn btn-secondary"
        >
          Show Warning Toast
        </button>
        
        <button
          onClick={() => info('Info', 'Here is some helpful information.')}
          className="btn btn-outline"
        >
          Show Info Toast
        </button>
      </div>
    </div>
  );
}
