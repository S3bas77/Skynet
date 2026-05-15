import { BrowserRouter } from 'react-router-dom';
import { AppRoutes } from './routes/AppRoutes';


console.log('VITE_API_URL:', import.meta.env.VITE_API_URL);

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}