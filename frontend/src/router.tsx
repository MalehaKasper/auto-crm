import { createBrowserRouter, Outlet, Navigate } from "react-router-dom";
import { isAuthenticated } from "./store/auth";
import { Layout } from "./components/Layout";
import { Login } from "./pages/Login";
import { ChangePassword } from "./pages/ChangePassword";
import { WorkOrderList } from "./pages/WorkOrders/List";
import { WorkOrderDetail } from "./pages/WorkOrders/Detail";
import { WorkOrderCreate } from "./pages/WorkOrders/Create";
import { InvoiceList } from "./pages/Invoices/List";
import { InvoiceDetail } from "./pages/Invoices/Detail";
import { ClientList } from "./pages/Clients/List";
import { ClientDetail } from "./pages/Clients/Detail";
import { CashRegister } from "./pages/CashRegister";
import { CompanySettings } from "./pages/Settings/Company";
import { RolesSettings } from "./pages/Settings/Roles";
import { StaffUsersSettings } from "./pages/Settings/StaffUsers";
import { EmployeesSettings } from "./pages/Settings/Employees";
import { WarehouseList } from "./pages/Warehouses";
import { PartList } from "./pages/Parts";
import { PartDetail } from "./pages/Parts/PartDetail";
import { PartForm } from "./pages/Parts/PartForm";
import { InventoryPage } from "./pages/Inventory";
import { AdjustmentForm } from "./pages/Inventory/AdjustmentForm";
import { CounterpartyList } from "./pages/Counterparties";
import { PurchaseOrderList } from "./pages/PurchaseOrders";
import { PurchaseOrderDetail } from "./pages/PurchaseOrders/PurchaseOrderDetail";
import { PurchaseOrderForm } from "./pages/PurchaseOrders/PurchaseOrderForm";
import { TimesheetPage } from "./pages/Timesheet";
import { ExpensesPage } from "./pages/Expenses";
import { BudgetPage } from "./pages/Budget";
// Catalog
import { ListingsIndex } from "./pages/Catalog/ListingsIndex";
import { ListingDetail } from "./pages/Catalog/ListingDetail";
import { ListingForm } from "./pages/Catalog/ListingForm";
import { InquiriesIndex } from "./pages/Catalog/InquiriesIndex";
import { InquiryDetail } from "./pages/Catalog/InquiryDetail";
// Incoming bookings
import { IncomingBookingsList } from "./pages/IncomingBookings";
// Home
import { HomeScreen } from "./pages/HomeScreen";
// Reports
import { ReportsIndex } from "./pages/Reports";
import { RevenueReport } from "./pages/Reports/RevenueReport";
import { PLReport } from "./pages/Reports/PLReport";
import { ExpensesByCategoryReport } from "./pages/Reports/ExpensesByCategoryReport";
import { MechanicsReport } from "./pages/Reports/MechanicsReport";
import { PopularServicesReport } from "./pages/Reports/PopularServicesReport";
import { InventoryValueReport } from "./pages/Reports/InventoryValueReport";

function ProtectedLayout() {
  if (!isAuthenticated()) return <Navigate to="/login" replace />;
  return (
    <Layout>
      <Outlet />
    </Layout>
  );
}

export const router = createBrowserRouter([
  { path: "/login", element: <Login /> },
  { path: "/change-password", element: <ChangePassword /> },
  {
    element: <ProtectedLayout />,
    children: [
      { path: "/", element: <HomeScreen /> },
      { path: "/incoming-bookings", element: <IncomingBookingsList /> },
      { path: "/work-orders", element: <WorkOrderList /> },
      { path: "/work-orders/new", element: <WorkOrderCreate /> },
      { path: "/work-orders/:id", element: <WorkOrderDetail /> },
      { path: "/invoices", element: <InvoiceList /> },
      { path: "/invoices/:id", element: <InvoiceDetail /> },
      { path: "/clients", element: <ClientList /> },
      { path: "/clients/:id", element: <ClientDetail /> },
      { path: "/cash", element: <CashRegister /> },
      // Inventory & Parts
      { path: "/warehouses", element: <WarehouseList /> },
      { path: "/parts", element: <PartList /> },
      { path: "/parts/new", element: <PartForm /> },
      { path: "/parts/:id", element: <PartDetail /> },
      { path: "/parts/:id/edit", element: <PartForm /> },
      { path: "/inventory", element: <InventoryPage /> },
      { path: "/inventory/adjust", element: <AdjustmentForm /> },
      // Procurement
      { path: "/counterparties", element: <CounterpartyList /> },
      { path: "/purchase-orders", element: <PurchaseOrderList /> },
      { path: "/purchase-orders/new", element: <PurchaseOrderForm /> },
      { path: "/purchase-orders/:id", element: <PurchaseOrderDetail /> },
      // HR & Finance
      { path: "/timesheet", element: <TimesheetPage /> },
      { path: "/expenses", element: <ExpensesPage /> },
      { path: "/budget", element: <BudgetPage /> },
      // Catalog
      { path: "/catalog", element: <ListingsIndex /> },
      { path: "/catalog/new", element: <ListingForm /> },
      { path: "/catalog/:id", element: <ListingDetail /> },
      { path: "/catalog/:id/edit", element: <ListingForm /> },
      { path: "/catalog/inquiries", element: <InquiriesIndex /> },
      { path: "/catalog/inquiries/:id", element: <InquiryDetail /> },
      // Reports
      { path: "/reports", element: <ReportsIndex /> },
      { path: "/reports/revenue", element: <RevenueReport /> },
      { path: "/reports/pl", element: <PLReport /> },
      { path: "/reports/expenses-by-category", element: <ExpensesByCategoryReport /> },
      { path: "/reports/mechanics", element: <MechanicsReport /> },
      { path: "/reports/popular-services", element: <PopularServicesReport /> },
      { path: "/reports/inventory-value", element: <InventoryValueReport /> },
      // Settings
      { path: "/settings/company", element: <CompanySettings /> },
      { path: "/settings/roles", element: <RolesSettings /> },
      { path: "/settings/staff", element: <StaffUsersSettings /> },
      { path: "/settings/employees", element: <EmployeesSettings /> },
    ],
  },
]);
