import { BrowserRouter, Route, Routes } from 'react-router-dom';

import { AuthProvider } from './contexts/AuthContext';
import { CartProvider } from './contexts/CartContext';
import { ToastProvider } from './contexts/ToastContext';
import { AdminLayout } from './layouts/AdminLayout';
import { PublicLayout } from './layouts/PublicLayout';
import { LoginPage } from './pages/admin/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { CartPage } from './pages/public/CartPage';
import { CheckoutPage } from './pages/public/CheckoutPage';
import { PrivacyPage } from './pages/public/PrivacyPage';
import { ProductPage } from './pages/public/ProductPage';
import { ReceiptPage } from './pages/public/ReceiptPage';
import { StorePage } from './pages/public/StorePage';
import { ProtectedRoute } from './routes/ProtectedRoute';

export function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <CartProvider>
            <Routes>
              <Route element={<PublicLayout />}>
                <Route index element={<StorePage />} />
                <Route path="produto/:slug" element={<ProductPage />} />
                <Route path="sacola" element={<CartPage />} />
                <Route path="pedido" element={<CheckoutPage />} />
                <Route path="pedido/:code" element={<ReceiptPage />} />
                <Route path="privacidade" element={<PrivacyPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Route>

              <Route path="/entrar" element={<LoginPage />} />

              <Route
                path="/painel"
                element={
                  <ProtectedRoute>
                    <AdminLayout />
                  </ProtectedRoute>
                }
              >
                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Routes>
          </CartProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
