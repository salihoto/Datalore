import { Navigate, Route, Routes } from 'react-router-dom';

import { Shell } from '@/components/shell/shell';
import { AgentsPage } from '@/pages/agents';
import { ExplorePage } from '@/pages/explore';
import { HomePage } from '@/pages/home';
import { PlaceholderPage } from '@/pages/placeholder';

function App() {
  return (
    <Routes>
      <Route element={<Shell />}>
        <Route element={<HomePage />} index />
        <Route element={<ExplorePage />} path="explore" />
        <Route element={<PlaceholderPage label="Lineage" />} path="lineage" />
        <Route
          element={<PlaceholderPage label="Data Quality" />}
          path="quality"
        />
        <Route
          element={<PlaceholderPage label="Insights" />}
          path="insights"
        />
        <Route element={<AgentsPage />} path="agents" />
        <Route
          element={<PlaceholderPage label="Settings" />}
          path="settings"
        />
      </Route>
      <Route element={<Navigate replace to="/" />} path="*" />
    </Routes>
  );
}

export default App;
