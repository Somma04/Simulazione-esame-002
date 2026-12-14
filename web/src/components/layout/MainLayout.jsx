import Paper from "@mui/material/Paper";
import Sidebar from "../sidebar/Sidebar";
import { Outlet } from "react-router-dom";

function MainLayout() {
  return (
    <div className="w-screen h-screen flex gap-4 p-5 bg-[#121514]">
      <Sidebar />
      <Paper className="flex-1 h-full rounded-2xl p-6 overflow-y-auto bg-[#1B201E] text-[#F6F4F3] border border-white/10">
        <Outlet />
      </Paper>
    </div>
  );
}

export default MainLayout;
