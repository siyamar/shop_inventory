import Sidebar from './Sidebar';
import { Outlet } from 'react-router-dom';

export default function Layout() {
  return (
    <div className="flex">
      <Sidebar />
      <div className="main-content flex-1">
        <Outlet />
      </div>
    </div>
  );
}
