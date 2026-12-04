import { BrowserRouter, Route, Routes } from 'react-router-dom';

import { AuthProvider } from './contexts/AuthContext';
import { CartProvider } from './contexts/CartContext';
import { ToastProvider } from './contexts/ToastContext';
import { AdminLayout } from './layouts/AdminLayout';
import { PublicLayout } from './layouts/PublicLayout';
import { CustomersPage } from './pages/admin/CustomersPage';
import { DashboardPage } from './pages/admin/DashboardPage';
import { InventoryPage } from './pages/admin/InventoryPage';
import { LoginPage } from './pages/admin/LoginPage';
import { OrderDetailPage } from './pages/admin/OrderDetailPage';
import { OrderFormPage } from './pages/admin/OrderFormPage';
import { OrdersPage } from './pages/admin/OrdersPage';
import { ProductFormPage } from './pages/admin/ProductFormPage';
import { ProductsPage } from './pages/admin/ProductsPage';
import { TaxonomiesPage } from './pages/admin/TaxonomiesPage';
import { UsersPage } from './pages/admin/UsersPage';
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
                <Route index element={<DashboardPage />} />
                <Route path="pedidos" element={<OrdersPage />} />
                <Route path="pedidos/novo" element={<OrderFormPage />} />
                <Route path="pedidos/:id" element={<OrderDetailPage />} />
                <Route path="produtos" element={<ProductsPage />} />
                <Route path="estoque" element={<InventoryPage />} />
                <Route path="clientes" element={<CustomersPage />} />
                {/* Rotas só de ADMIN: protegidas também na API */}
                <Route
                  path="produtos/novo"
                  element={
                    <ProtectedRoute roles={['ADMIN']}>
                      <ProductFormPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="produtos/:id"
                  element={
                    <ProtectedRoute roles={['ADMIN']}>
                      <ProductFormPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="catalogo"
                  element={
                    <ProtectedRoute roles={['ADMIN']}>
                      <TaxonomiesPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="usuarios"
                  element={
                    <ProtectedRoute roles={['ADMIN']}>
                      <UsersPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Routes>
          </CartProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
