import Paper from "@mui/material/Paper";
import Sidebar from "../sidebar/Sidebar";
import { Outlet } from "react-router-dom";

function MainLayout() {
  return (
    <div className="w-screen h-screen flex gap-4 p-5 bg-[#F3F5F4] dark:bg-[#121514]">
      <Sidebar />
      <Paper className="flex-1 h-full rounded-2xl p-6 overflow-y-auto bg-white dark:bg-[#1B201E] text-[#121615] dark:text-[#F6F4F3] border-black/10 dark:border-white/10">
        <Outlet />
      </Paper>
    </div>
  );
}

export default MainLayout;
