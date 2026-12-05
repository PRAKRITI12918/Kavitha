import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import StudioLayout from './components/StudioLayout.jsx';
import Dashboard from './components/Dashboard.jsx';
import BlogLibrary from './components/BlogLibrary.jsx';
import BlogEditorPage from './components/BlogEditorPage.jsx';
import ThoughtCapture from './components/ThoughtCapture.jsx';

const router = createBrowserRouter([
  {
    path: '/',
    element: <StudioLayout />,
    children: [
      { index: true, element: <Dashboard /> },
      { path: 'blogs', element: <BlogLibrary /> },
      { path: 'blogs/:id', element: <BlogEditorPage /> },
      { path: 'thoughts', element: <ThoughtCapture /> },
    ],
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
