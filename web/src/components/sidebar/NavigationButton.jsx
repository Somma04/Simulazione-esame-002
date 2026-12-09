import ListItemButton from "@mui/material/ListItemButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import { useLocation, useNavigate } from "react-router-dom";

function NavigationButton({ text, click, icon }) {
  const navigate = useNavigate();
  const location = useLocation();
  const selezionato = location.pathname === click;

  return (
    <ListItemButton
      selected={selezionato}
      className={`rounded-xl px-3 py-2.5 transition-colors ${selezionato ? "bg-[#23967F] text-white hover-bg[#1c7c69]" : "text-[#F6F4F3]/85 hover:bg-white/10 hover:text-white"}`}
      onClick={() => navigate(click)}
    >
      {icon && (
        <ListItemIcon className="min-w-9 text-inherit">{icon}</ListItemIcon>
      )}
      <ListItemText
        primary={text}
        slotProps={{
          primary: { className: "text-sm font-medium tracking-wide" },
        }}
      />
    </ListItemButton>
  );
}

export default NavigationButton;
