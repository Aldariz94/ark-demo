import { useEffect } from 'react';
import { Layout, visibleNav } from './components/Layout';
import { navigate, useRoute, useStore } from './lib/store';
import { Dashboard } from './pages/Dashboard';
import { Tickets } from './pages/Tickets';
import { TicketDetail } from './pages/TicketDetail';
import { NewTicket } from './pages/NewTicket';
import { Students } from './pages/Students';
import { Users } from './pages/Users';
import { NoAccess } from './components/ui';
import { Login } from './pages/Login';
import { Import } from './pages/Import';

export default function App() {
  const [section, param] = useRoute();
  const { can, authed } = useStore();
  const nav = visibleNav(can);
  const home = nav[0]?.path ?? 'tickets';

  useEffect(() => {
    if (authed && !section) navigate(`/${home}`);
  }, [section, home, authed]);

  if (!authed) return <Login />;

  let page: React.ReactNode;
  switch (section) {
    case 'dashboard':
      page = <Dashboard />;
      break;
    case 'tickets':
      page = param ? <TicketDetail id={param} /> : <Tickets />;
      break;
    case 'nuevo':
      page = <NewTicket />;
      break;
    case 'estudiantes':
      page = <Students id={param} />;
      break;
    case 'usuarios':
      page = <Users />;
      break;
    case 'carga':
      page = <Import />;
      break;
    default:
      page = section ? <NoAccess text="La página solicitada no existe." /> : null;
  }

  return <Layout current={section ?? home}>{page}</Layout>;
}
