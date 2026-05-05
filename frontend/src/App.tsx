import { BrowserRouter } from 'react-router-dom';
import { AppRoutes } from './routes/AppRoutes';
// En algún lugar de tu código, por ejemplo en App.tsx
console.log('VITE_API_URL:', import.meta.env.VITE_API_URL);
export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
