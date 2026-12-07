import { RouterProvider, createHashRouter } from "react-router-dom";
import Layout from "./components/Layout";
import { Dashboard } from "./pages/Dashboard";
import { Chaos } from "./pages/Chaos";
import { Beneficiarios } from "./pages/Beneficiarios";
import { Convenios } from "./pages/Convenios";
import { Parcelas } from "./pages/Parcelas";
import { Autorizacoes } from "./pages/Autorizacoes";
import { Log } from "./pages/Log";

export const router = createHashRouter([
  {
    path: "/",
    element: <Layout />,
    children: [
      { index: true, element: <Dashboard /> },
      { path: "caos", element: <Chaos /> },
      { path: "cadastros/beneficiarios", element: <Beneficiarios /> },
      { path: "cadastros/convenios", element: <Convenios /> },
      { path: "cadastros/parcelas", element: <Parcelas /> },
      { path: "cadastros/autorizacoes", element: <Autorizacoes /> },
      { path: "log", element: <Log /> },
    ],
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
