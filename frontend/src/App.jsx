import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import StudioLayout from './components/StudioLayout.jsx';
import Dashboard from './components/Dashboard.jsx';
import LazyRoute from './components/LazyRoute.jsx';

export const loadBlogLibrary = () => import('./components/BlogLibrary.jsx');
export const loadBlogEditorPage = () => import('./components/BlogEditorPage.jsx');
export const loadThoughtPage = () => import('./components/ThoughtPage.jsx');
export const loadSettingsPage = () => import('./components/SettingsPage.jsx');

export const nonEditorRouteLoaders = [
  loadBlogLibrary,
  loadThoughtPage,
  loadSettingsPage,
];

export const appRoutes = [
  {
    path: '/',
    element: <StudioLayout />,
    children: [
      { index: true, element: <Dashboard /> },
      { path: 'blogs', element: <LazyRoute load={loadBlogLibrary} /> },
      { path: 'blogs/:id', element: <LazyRoute load={loadBlogEditorPage} /> },
      { path: 'thoughts', element: <LazyRoute load={loadThoughtPage} /> },
      { path: 'settings', element: <LazyRoute load={loadSettingsPage} /> },
    ],
  },
];

const router = createBrowserRouter(appRoutes);

export default function App() {
  return <RouterProvider router={router} />;
}
