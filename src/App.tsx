import { RouterProvider } from 'react-router-dom';
import { QueryProvider } from '@/app/providers/QueryProvider';
import { router } from '@/app/router';
import { Toaster } from 'react-hot-toast';

function App() {
  return (
    <QueryProvider>
      <RouterProvider router={router} />
      <Toaster 
        position="top-right"
        toastOptions={{
          style: {
            background: '#111827',
            color: '#f8fafc',
            border: '1px solid #1e293b',
            borderRadius: '16px',
            fontSize: '12px',
            fontWeight: '600',
          },
        }}
      />
    </QueryProvider>
  );
}

export default App;
