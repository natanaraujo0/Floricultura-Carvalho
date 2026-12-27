import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { StoreProfileProvider } from './data/storeProfile';

createRoot(document.getElementById('root')!).render(<StoreProfileProvider><App /></StoreProfileProvider>);
