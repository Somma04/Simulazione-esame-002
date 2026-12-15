import Paper from "@mui/material/Paper";
import Divider from "@mui/material/Divider";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import Button from "@mui/material/Button";
import NavigationButton from "./NavigationButton";

import HomeOutlinedIcon from "@mui/icons-material/HomeOutlined";
import SchoolOutlinedIcon from "@mui/icons-material/SchoolOutlined";
import EventOutlinedIcon from "@mui/icons-material/EventOutlined";
import AssignmentOutlinedIcon from "@mui/icons-material/AssignmentOutlined";
import PeopleOutlinedIcon from "@mui/icons-material/PeopleOutlined";
import BarChartOutlinedIcon from "@mui/icons-material/BarChartOutlined";
import SettingsOutlinedIcon from "@mui/icons-material/SettingsOutlined";
import LogoutIcon from "@mui/icons-material/Logout";

import { useNavigate } from "react-router-dom";
import { getDatiToken } from "../../utils/token";

function Sidebar() {
  const navigate = useNavigate();

  const utenteToken = getDatiToken();
  const ruolo = utenteToken?.ruolo;

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("utente");
    navigate("/login", { replace: true });
  };

  return (
    <div className="h-full">
      <Paper className="w-72 h-full rounded-2xl p-6 flex flex-col bg-white dark:bg-[#1B201E] text-[#121615] dark:text-[#F6F4F3] border border-black/10 dark:border-white/10">
        <div className="mb-4">
          <h2 className="text-2xl font-serif text-[#23967F] font-bold tracking-wide">
            ACADEMY AZIENDALE
          </h2>
          <p className="text-xs text-[#121615]/60 dark:text-[#F6F4F3]/60 mt-0.5 uppercase tracking-widest">
            {ruolo}
          </p>
        </div>

        <Divider />

        <List className="flex flex-col gap-1 mt-2">
          <ListItem disablePadding>
            <NavigationButton
              text="Home"
              click="/home"
              icon={<HomeOutlinedIcon fontSize="small" />}
            />
          </ListItem>

          {ruolo === "Dipendente" && (
            <>
              <ListItem disablePadding>
                <NavigationButton
                  text="I miei corsi"
                  click="/miei-corsi"
                  icon={<SchoolOutlinedIcon fontSize="small" />}
                />
              </ListItem>
              <ListItem disablePadding>
                <NavigationButton
                  text="Scadenze"
                  click="/scadenze"
                  icon={<EventOutlinedIcon fontSize="small" />}
                />
              </ListItem>
            </>
          )}

          {ruolo === "Referente" && (
            <>
              <ListItem disablePadding>
                <NavigationButton
                  text="Catalogo corsi"
                  click="/corsi"
                  icon={<SchoolOutlinedIcon fontSize="small" />}
                />
              </ListItem>
              <ListItem disablePadding>
                <NavigationButton
                  text="Assegnazioni"
                  click="/assegnazioni"
                  icon={<AssignmentOutlinedIcon fontSize="small" />}
                />
              </ListItem>
              <ListItem disablePadding>
                <NavigationButton
                  text="Dipendenti"
                  click="/dipendenti"
                  icon={<PeopleOutlinedIcon fontSize="small" />}
                />
              </ListItem>
              <ListItem disablePadding>
                <NavigationButton
                  text="Statistiche"
                  click="/statistiche"
                  icon={<BarChartOutlinedIcon fontSize="small" />}
                />
              </ListItem>
            </>
          )}
          <ListItem disablePadding>
            <NavigationButton
              text="Impostazioni"
              click="/impostazioni"
              icon={<SettingsOutlinedIcon fontSize="small" />}
            />
          </ListItem>
        </List>

        <Button
          variant="outlined"
          color="error"
          startIcon={<LogoutIcon />}
          onClick={handleLogout}
          className="mt-auto rounded-xl border-red-500/60 dark:border-red-400/50 text-red-600 dark:text-red-400 hover:bg-red-500/10"
        >
          LOGOUT
        </Button>
      </Paper>
    </div>
  );
}

export default Sidebar;
