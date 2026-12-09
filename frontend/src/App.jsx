import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import StudioLayout from './components/StudioLayout.jsx';
import Dashboard from './components/Dashboard.jsx';
import BlogLibrary from './components/BlogLibrary.jsx';
import BlogEditorPage from './components/BlogEditorPage.jsx';
import ThoughtPage from './components/ThoughtPage.jsx';
import SettingsPage from './components/SettingsPage.jsx';

export const appRoutes = [
  {
    path: '/',
    element: <StudioLayout />,
    children: [
      { index: true, element: <Dashboard /> },
      { path: 'blogs', element: <BlogLibrary /> },
      { path: 'blogs/:id', element: <BlogEditorPage /> },
      { path: 'thoughts', element: <ThoughtPage /> },
      { path: 'settings', element: <SettingsPage /> },
    ],
  },
];

const router = createBrowserRouter(appRoutes);

export default function App() {
  return <RouterProvider router={router} />;
}
